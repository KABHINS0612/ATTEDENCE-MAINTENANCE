// ESP32 firmware for MentorIQ using local HTTP endpoints.
// Fingerprint sensor: AS608 (UART)
// Required libraries:
//  - WiFi (built-in with ESP32 core)
//  - WebServer (built-in with ESP32 core)
//  - Adafruit Fingerprint Sensor Library

#include <WiFi.h>
#include <WebServer.h>
#include <Adafruit_Fingerprint.h>

// --------- UPDATE WIFI ----------
const char* WIFI_SSID = "hello";
const char* WIFI_PASS = "12345678";
// ----------------------------------------

const char* DEVICE_ID = "ESP32-MentorIQ-001";
// AS608 wiring:
//  AS608 VCC -> ESP32 VIN/5V
//  AS608 GND -> ESP32 GND
//  AS608 TX  -> ESP32 GPIO16 (RX2)
//  AS608 RX  -> ESP32 GPIO17 (TX2)
//  AS608 T-OUT -> ESP32 GPIO4 (optional but recommended)
//  AS608 T-3V3 -> ESP32 3V3
const int FINGER_RX_PIN = 16;
const int FINGER_TX_PIN = 17;
const int FINGER_TOUCH_PIN = 4;
const bool USE_TOUCH_PIN = false;

unsigned long lastFingerPublish = 0;
int lastFingerId = 0;
int lastDetectedFingerId = 0;
String lastDetectedStatus = "idle";
unsigned long lastDetectedAt = 0;

HardwareSerial FingerSerial(2);
Adafruit_Fingerprint finger(&FingerSerial);
WebServer server(80);

const unsigned long FINGER_DEBOUNCE_MS = 5000;
const unsigned long WIFI_RETRY_INTERVAL_MS = 15000;
const int MIN_CONFIDENCE = 40;
const int REQUIRED_CONSECUTIVE_MATCHES = 1;
unsigned long lastWifiRetry = 0;
int pendingFingerId = 0;
int pendingMatchCount = 0;

void connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting WiFi");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 30000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi connected, IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi connection failed. Check SSID/password.");
  }
}

void ensureWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  if (millis() - lastWifiRetry >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiRetry = millis();
    Serial.println("WiFi disconnected. Reconnecting...");
    connectWifi();
  }
}

// Return 0 when no fingerprint is detected.
int readFingerprintId() {
  // Hard gate with touch output to avoid auto/ghost detection.
  if (USE_TOUCH_PIN && digitalRead(FINGER_TOUCH_PIN) == LOW) {
    pendingFingerId = 0;
    pendingMatchCount = 0;
    return 0;
  }

  // No finger on sensor
  uint8_t p = finger.getImage();
  if (p == FINGERPRINT_NOFINGER) {
    pendingFingerId = 0;
    pendingMatchCount = 0;
    return 0;
  }
  if (p != FINGERPRINT_OK) return 0;

  p = finger.image2Tz();
  if (p != FINGERPRINT_OK) return 0;

  p = finger.fingerFastSearch();
  if (p != FINGERPRINT_OK) return 0;

  // Reject weak/uncertain matches.
  if ((int)finger.confidence < MIN_CONFIDENCE) return 0;

  const int currentId = (int)finger.fingerID;
  if (currentId == pendingFingerId) {
    pendingMatchCount++;
  } else {
    pendingFingerId = currentId;
    pendingMatchCount = 1;
  }

  // Require configurable same-ID confirmations before accepting match.
  if (pendingMatchCount < REQUIRED_CONSECUTIVE_MATCHES) return 0;

  pendingFingerId = 0;
  pendingMatchCount = 0;
  return currentId;
}

void setCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

void handleOptions() {
  setCorsHeaders();
  server.send(204, "text/plain", "");
}

void handlePing() {
  setCorsHeaders();
  server.send(200, "application/json", "{\"pong\":true}");
}

void handleData() {
  setCorsHeaders();
  String body = "{";
  body += "\"device_id\":\"" + String(DEVICE_ID) + "\",";
  body += "\"ip_address\":\"" + WiFi.localIP().toString() + "\",";
  body += "\"status\":\"" + lastDetectedStatus + "\",";
  body += "\"timestamp\":" + String(millis()) + ",";
  body += "\"wifi_rssi\":" + String(WiFi.RSSI());
  if (lastDetectedFingerId > 0) {
    body += ",\"fingerprint_id\":" + String(lastDetectedFingerId);
    body += ",\"fingerprint_at\":" + String(lastDetectedAt);
  }
  body += "}";
  server.send(200, "application/json", body);
}

void setupServer() {
  server.onNotFound([]() {
    if (server.method() == HTTP_OPTIONS) {
      handleOptions();
      return;
    }
    setCorsHeaders();
    server.send(404, "application/json", "{\"error\":\"Not Found\"}");
  });
  server.on("/ping", HTTP_OPTIONS, handleOptions);
  server.on("/data", HTTP_OPTIONS, handleOptions);
  server.on("/ping", HTTP_GET, handlePing);
  server.on("/data", HTTP_GET, handleData);
  server.on("/", HTTP_GET, []() {
    setCorsHeaders();
    String html = "<h2>MentorIQ ESP32 + AS608</h2>";
    html += "<p>Device: " + String(DEVICE_ID) + "</p>";
    html += "<p>IP: " + WiFi.localIP().toString() + "</p>";
    html += "<p>Endpoints: /ping , /data</p>";
    server.send(200, "text/html", html);
  });
  server.begin();
  Serial.println("HTTP server started on port 80");
}

void pollFingerprint() {
  const int fingerprintId = readFingerprintId();
  if (fingerprintId <= 0) return;

  // Avoid repeated triggers for same finger within debounce window.
  if (fingerprintId == lastFingerId &&
      (millis() - lastFingerPublish) < FINGER_DEBOUNCE_MS) {
    return;
  }

  lastFingerId = fingerprintId;
  lastFingerPublish = millis();
  lastDetectedFingerId = fingerprintId;
  lastDetectedStatus = "verified";
  lastDetectedAt = millis();
  Serial.print("Fingerprint detected: ");
  Serial.print(fingerprintId);
  Serial.print(" (confidence: ");
  Serial.print(finger.confidence);
  Serial.println(")");
}

void setup() {
  Serial.begin(115200);
  delay(300);
  if (USE_TOUCH_PIN) {
    pinMode(FINGER_TOUCH_PIN, INPUT);
    Serial.println("Touch gate enabled on GPIO4");
  }
  bool sensorReady = false;

  // Most AS608 modules use 57600 baud.
  FingerSerial.begin(57600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
  finger.begin(57600);
  if (finger.verifyPassword()) {
    sensorReady = true;
    Serial.println("AS608 sensor connected at 57600 baud");
  } else {
    // Some modules are configured for 9600 baud.
    FingerSerial.begin(9600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
    finger.begin(9600);
    if (finger.verifyPassword()) {
      sensorReady = true;
      Serial.println("AS608 sensor connected at 9600 baud");
    }
  }

  if (!sensorReady) {
    Serial.println("AS608 sensor not detected. Check wiring/power and TX/RX.");
  }

  connectWifi();
  setupServer();
}

void loop() {
  ensureWifi();
  server.handleClient();
  pollFingerprint();
  delay(250);
}





