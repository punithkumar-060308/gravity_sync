# GravitySync 🌌

GravitySync is a real-time, interactive physical event experience. Attendees join the party by scanning a QR code with their mobile devices, turning their phones into motion-activated jump sensors. The application aggregates this collective motion into a global "Crowd Energy" score that triggers jaw-dropping particle effects and an "Antigravity Moment" on the venue's massive display screen.

## How it Works
1. **The Display**: Runs on a big screen (or projector) and renders hyper-fast, HTML5 Canvas-based particle physics.
2. **The Sensor**: Attendees access the `/join` web app. The frontend hooks into the `DeviceMotion` API to track the Y-Axis acceleration. When an attendee jumps, a proxy score is beamed instantly to the server.
3. **The Brain**: Powered by Express.js and Socket.IO, the Node engine processes the real-time websocket data, scales the leaderboard, and orchestrates the gravity-reversing moments.

## Tech Stack
* **Frontend:** Vanilla HTML/CSS/JS + Web Canvas API for 60fps rendering without overhead.
* **Backend:** Node.js + Express
* **Real-time Engine:** Socket.IO
* **UX/UI Aesthetic:** Custom CSS variables, dark glassmorphism, and responsive design.

## Running Locally

Because this relies on real-time sockets over your local network, you will need Node.js installed.

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Engine**
   ```bash
   node server.js
   ```

3. **Open the Dashboards**
   - The terminal will generate a `localhost` URL for the host machine (e.g., `http://localhost:3000/display`).
   - The terminal will also broadcast a Local IP network link for mobile users (e.g., `http://192.168.1.X:3000/join`).
   
4. **Testing Sensor Magic**
   Scan the rendered QR Code on the venue screen with your iPhone or Android. Ensure both devices are on the same WiFi network. *Note: iOS 13+ devices require HTTPS to grant accelerometer access. If running purely over a local HTTP environment for demo purposes, the app features a gracefully degrading fallback with a manual jump simulation button.*
