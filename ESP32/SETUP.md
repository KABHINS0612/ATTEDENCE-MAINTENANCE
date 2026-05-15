# ESP32 + Firebase setup (MentorIQ)

## 1) Firebase Console

1. Open Firebase project `systamatic-pen`.
2. Enable **Authentication -> Sign-in method -> Email/Password**.
3. Create user:
  - Email: `esp32-device@systamatic-pen.firebaseapp.com`
  - Password: set your own password
4. Enable **Realtime Database** (create in test mode first if needed).
5. Project settings -> General -> Web app -> copy `apiKey`.
6. Realtime Database -> Data -> copy DB URL:
  - `https://<project-id>-default-rtdb.firebaseio.com/`

## 2) Update `ESP32/firmware.ino`

Fill these values:

- `WIFI_SSID`
- `WIFI_PASS`
- `API_KEY`
- `DATABASE_URL`
- `DEVICE_USER_EMAIL`
- `DEVICE_USER_PASSWORD`

Keep `DEVICE_ID` same as frontend (`ESP32-MentorIQ-001`).

## 3) Arduino IDE requirements

Install:

- ESP32 board package
- Library: `Firebase_ESP_Client` by Mobizt

Then select board/port and upload.

## 4) Realtime Database rules (basic, device-scoped)

Use these rules first:

```json
{
  "rules": {
    "esp32": {
      "$deviceId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
```

## 5) Test flow

1. Run frontend (`frontend`): `npm run dev`
2. Open `ESP32` page
3. Device status should turn online
4. Click `LED ON` / `LED OFF`
5. ESP32 serial monitor should show command read and telemetry updates

## Common errors and fix

- `Firebase not ready`: check Wi-Fi and Email/Password auth.
- `set status failed: Permission denied`: fix Realtime Database rules.
- `WiFi connection failed`: SSID/password mismatch.
- Build error `Firebase_ESP_Client.h: No such file`: install library in Arduino IDE.

