#include <Adafruit_Fingerprint.h>

// AS608 <-> ESP32 UART2 pins
// AS608 VCC -> ESP32 VIN/5V
// AS608 GND -> ESP32 GND
// AS608 TX  -> ESP32 GPIO16 (RX2)
// AS608 RX  -> ESP32 GPIO17 (TX2)
const int FINGER_RX_PIN = 16;
const int FINGER_TX_PIN = 17;

HardwareSerial FingerSerial(2);
Adafruit_Fingerprint finger(&FingerSerial);

int readNumberFromSerial() {
  while (!Serial.available()) {
    delay(10);
  }
  String input = Serial.readStringUntil('\n');
  input.trim();
  return input.toInt();
}

uint8_t enrollFinger(uint16_t id) {
  int p = -1;

  Serial.print("Enrolling ID #");
  Serial.println(id);
  Serial.println("Place finger on sensor...");

  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (p == FINGERPRINT_OK) {
      Serial.println("Image taken");
    } else if (p == FINGERPRINT_NOFINGER) {
      delay(50);
    } else {
      Serial.println("Failed to capture image");
      return p;
    }
  }

  p = finger.image2Tz(1);
  if (p != FINGERPRINT_OK) {
    Serial.println("Failed to convert image (slot 1)");
    return p;
  }

  Serial.println("Remove finger...");
  delay(2000);
  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(50);
  }

  Serial.println("Place same finger again...");
  p = -1;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (p == FINGERPRINT_OK) {
      Serial.println("Second image taken");
    } else if (p == FINGERPRINT_NOFINGER) {
      delay(50);
    } else {
      Serial.println("Failed to capture second image");
      return p;
    }
  }

  p = finger.image2Tz(2);
  if (p != FINGERPRINT_OK) {
    Serial.println("Failed to convert image (slot 2)");
    return p;
  }

  p = finger.createModel();
  if (p != FINGERPRINT_OK) {
    Serial.println("Fingerprints did not match");
    return p;
  }

  p = finger.storeModel(id);
  if (p == FINGERPRINT_OK) {
    Serial.println("Fingerprint enrolled successfully");
  } else {
    Serial.println("Failed to store fingerprint");
  }
  return p;
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println();
  Serial.println("AS608 Enrollment Mode");

  bool sensorReady = false;
  FingerSerial.begin(57600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
  finger.begin(57600);
  if (finger.verifyPassword()) {
    sensorReady = true;
    Serial.println("AS608 connected at 57600 baud");
  } else {
    FingerSerial.begin(9600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
    finger.begin(9600);
    if (finger.verifyPassword()) {
      sensorReady = true;
      Serial.println("AS608 connected at 9600 baud");
    }
  }

  if (!sensorReady) {
    Serial.println("AS608 sensor not found. Check wiring/power and TX/RX.");
    while (true) {
      delay(1000);
    }
  }

  Serial.println("Sensor connected");
  Serial.print("Template count: ");
  Serial.println(finger.getTemplateCount() == FINGERPRINT_OK ? finger.templateCount : -1);
  Serial.println("Enter fingerprint ID (1-127) in Serial Monitor and press Enter:");
}

void loop() {
  if (!Serial.available()) {
    delay(20);
    return;
  }

  int id = readNumberFromSerial();
  if (id < 1 || id > 127) {
    Serial.println("Invalid ID. Use 1 to 127.");
    return;
  }

  uint8_t result = enrollFinger((uint16_t)id);
  if (result == FINGERPRINT_OK) {
    Serial.print("Done. ID ");
    Serial.print(id);
    Serial.println(" is saved.");
  } else {
    Serial.print("Enroll failed with code: ");
    Serial.println(result);
  }

  Serial.println("Enter next ID (1-127):");
}
