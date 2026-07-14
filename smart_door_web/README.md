# Smart Door — Web (React + JavaScript)

A browser-based rebuild of the Smart Door Phase 1 app — same architecture,
same backend, no Android Studio required. Two roles, one codebase:

- **Home Owner** (`/home`, `/live/:deviceId`, `/recordings`, `/settings`) — the
  viewer, opened on your laptop or any phone browser.
- **Door Device** (`/door/:deviceId`) — the publisher, opened on a *second*
  phone's browser; uses its rear camera as the door camera.

Uses the **same ASP.NET Core backend** from the Flutter version — no backend
changes needed, since it was already just a WebSocket + REST API that
doesn't care what kind of client connects to it.

---

## 1. What's real vs. stubbed

Fully working:
- WebRTC offer/answer/ICE flow, connection-state tracking, timeout +
  exponential-backoff reconnect (`services/webrtcService.js`)
- Camera abstraction (`services/cameraService.js`) — `BrowserCameraService`
  is the only class that knows the camera source is a browser tab's
  `getUserMedia`; swapping to a different source later (e.g. an RTSP
  bridge for a Raspberry Pi) means writing one new class with the same
  method names
- Local recording via `MediaRecorder`, stored in IndexedDB (the browser
  equivalent of "local device storage only" — see note below)
  with the same 95%-full auto-delete policy as the Flutter version
- All 5 screens, React Router navigation, auth guard

Stubbed / simplified vs. the Flutter version:
- **Background operation** — a browser tab can't reliably keep streaming
  once you switch tabs or lock the phone. Fine for a demo, not for an
  always-on door camera. A native app or a installed PWA with a service
  worker would help, but won't fully solve this — Web is genuinely a step
  back from native here, not a free upgrade.
- **Recordings storage** — IndexedDB instead of real files in a
  `Recordings/Year/Month/Day/` folder tree, because a browser tab can't
  write arbitrary files to disk. You can still play recordings back and
  they persist across reloads (until you clear browser data).
- **Push notifications** — not implemented (would need Web Push + a
  service worker).
- **JWT auth** — same placeholder-token approach as the Flutter version.

---

## 2. What to install

- **Node.js** (v18+) — nodejs.org. That's genuinely the only new thing to
  install for this piece; no Android Studio, no Flutter SDK.
- **.NET 9 SDK** — you already needed this for the backend.
- Any modern browser (Chrome/Edge/Safari) — Chrome recommended, best
  WebRTC/MediaRecorder support.

---

## 3. Running it

### Step 1 — start the backend (same as before)
```bash
cd smart_door_backend/SmartDoorApi
dotnet run
```

### Step 2 — start the web app
```bash
cd smart_door_web
npm install
npm run dev
```
This starts a dev server, by default at `http://localhost:5173`, and prints
a "Network" URL too (e.g. `http://192.168.1.42:5173`) — that's the address
to open on your **phone's browser** for the Door Device role, since it
needs to be reachable from another device on your WiFi.

By default the app talks to the backend at `http://localhost:5080`. If your
backend is on a different machine/IP, create a `.env` file:
```
VITE_API_BASE_URL=http://192.168.1.42:5080/api
VITE_SIGNALING_WS_URL=ws://192.168.1.42:5080/ws/signaling
```
(replace with your computer's actual LAN IP) and restart `npm run dev`.

### Step 3 — try it end-to-end
1. On your **phone's browser**, visit `http://<your-computer-ip>:5173/door/door-01`
   — allow camera/mic access. You'll see the camera feed and "Waiting for a
   viewer to connect…".
2. On your **laptop's browser**, visit `http://localhost:5173` → log in with
   any email/password → tap **Quick Live View** on the Front Door card.
3. The two browsers should connect peer-to-peer via WebRTC, and your
   laptop should show the phone's camera feed live.

> Browsers require HTTPS for camera access on any origin other than
> `localhost`. Since you're accessing the dev server via a LAN IP from your
> phone, some browsers (notably Safari) may block camera access until you
> serve over HTTPS. Chrome on Android generally allows camera access over
> plain HTTP on a private LAN IP for local development — if it's blocked,
> the quickest fix is `npx vite --https` with a locally-trusted cert (see
> the `@vitejs/plugin-basic-ssl` plugin), or just test both roles on the
> same laptop across two browser tabs first, then move to two phones.

---

## 4. Project structure
```
src/
  core/            # constants.js, theme.css, uuid.js
  services/
    cameraService.js     # the camera abstraction — swap point for future hardware
    webrtcService.js      # offer/answer/ICE/reconnect
    signalingClient.js    # WebSocket client (same backend relay as before)
    apiClient.js           # REST fetch wrapper
    authService.js
    recordingManager.js    # MediaRecorder control flow
    recordingDb.js          # IndexedDB storage
  context/
    AuthContext.jsx  # React context, mirrors the Flutter app's auth provider
  components/
    AppShell.jsx, DeviceCard.jsx, RecordingTile.jsx
  pages/
    LoginPage, HomePage, LiveViewPage, RecordingsPage, SettingsPage, DoorDevicePage
  App.jsx            # React Router routes + auth guard
  main.jsx            # entry point
```

## 5. Build for production
```bash
npm run build      # outputs static files to dist/
npm run preview    # serve the production build locally to sanity-check it
```
`dist/` is a plain static site — deploy it anywhere (Netlify, Vercel, an
nginx box, etc.), just make sure it can reach your backend's URL (update
the `.env` values to point at wherever the backend ends up running).
