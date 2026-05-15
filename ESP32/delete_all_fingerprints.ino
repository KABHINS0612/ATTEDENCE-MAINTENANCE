#include <Adafruit_Fingerprint.h>

// AS608 <-> ESP32 UART2
// AS608 TX -> ESP32 GPIO16 (RX2)
// AS608 RX -> ESP32 GPIO17 (TX2)
// AS608 3V3 -> ESP32 3V3
// AS608 GND -> ESP32 GND
const int FINGER_RX_PIN = 16;
const int FINGER_TX_PIN = 17;

HardwareSerial FingerSerial(2);
Adafruit_Fingerprint finger(&FingerSerial);

bool initSensor() {
  // Try common baud rates
  FingerSerial.begin(57600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
  finger.begin(57600);
  if (finger.verifyPassword()) {
    Serial.println("AS608 connected at 57600");
    return true;
  }

  FingerSerial.begin(9600, SERIAL_8N1, FINGER_RX_PIN, FINGER_TX_PIN);
  finger.begin(9600);
  if (finger.verifyPassword()) {
    Serial.println("AS608 connected at 9600");
    return true;
  }

  return false;
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println();
  Serial.println("Delete all fingerprints from AS608");

  if (!initSensor()) {
    Serial.println("Sensor not detected. Check wiring.");
    while (true) delay(1000);
  }

  if (finger.getTemplateCount() == FINGERPRINT_OK) {
    Serial.print("Templates before delete: ");
    Serial.println(finger.templateCount);
  }

  Serial.println("Deleting all templates...");
  uint8_t result = finger.emptyDatabase();

  if (result == FINGERPRINT_OK) {
    Serial.println("All fingerprints deleted successfully.");
  } else {
    Serial.print("Delete failed. Error code: ");
    Serial.println(result);
  }

  if (finger.getTemplateCount() == FINGERPRINT_OK) {
    Serial.print("Templates after delete: ");
    Serial.println(finger.templateCount);
  }
}

void loop() {
  delay(1000);
}
