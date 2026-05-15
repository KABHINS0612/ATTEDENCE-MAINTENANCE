# ATTENDANCE MAINTENANCE — JAVA Full Stack AI Attendance Management System

## Project Structure

```text
ATTENDANCE-MAINTENANCE/
├── frontend/          # React + Vite frontend
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── contexts/
│       └── utils/
│
├── java-backend/      # Spring Boot Java API backend
│
├── backend/           # Legacy Node.js + Express backend (deprecated)
│
└── ESP32/             # ESP32 firmware and setup files
    ├── firmware.ino
    └── SETUP.md
```

Built output:

```text
frontend/dist/
```

Generate production build:

```bash
npm run build
```

---

## FRONTEND SETUP

```bash
cd frontend
npm install
npm run dev
```

---

## JAVA BACKEND SETUP

```bash
cd java-backend
mvn spring-boot:run
```

Backend Details:

- Spring Boot 3.2.0
- Java 17
- Port: 5000

API Base URL:

`http://localhost:5000/api`

---

## FIREBASE SETUP

1. Create a Firebase project:

   [Firebase Console](https://console.firebase.google.com)

2. Enable:

   - Authentication

     - Google Login
     - Email/Password Login

   - Firebase Database

3. Add Firebase config to:

   `frontend/src/utils/firebase.js`

Example:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

---

## ESP32 SETUP

1. Open:

   `ESP32/firmware.ino`

2. Install ESP32 board support in Arduino IDE

3. Install Libraries:

   - WiFi
   - WebServer
   - FingerprintSensor

4. Upload firmware to ESP32

5. Open Serial Monitor

6. Copy ESP32 IP address

7. Paste IP in Dashboard

---

## ENVIRONMENT VARIABLES

Location:

`java-backend/src/main/resources/application.properties`

```properties
server.port=5000
# Add other Spring Boot properties as needed
```

---

## TECH STACK

Frontend:

- React
- Vite
- Firebase

Backend:

- Spring Boot
- Java 17

Hardware:

- ESP32
- Fingerprint Sensor

---

## FEATURES

- AI Attendance Management
- Fingerprint Authentication
- Firebase Authentication
- Real-time Attendance Tracking
- REST API Integration
- ESP32 Hardware Support
- Full Stack Architecture
