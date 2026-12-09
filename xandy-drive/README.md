# XANDY DRIVE

A 3D driving experience where **a second phone becomes the remote controller** — all inside
this one website. No app, no install, no backend server.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Landing page — how it works |
| `play.html` | The game screen (open on a TV / laptop / big screen) |
| `control.html` | The phone controller (open on a phone, or scan the QR code) |

## How the two devices talk

- **WebRTC data channels** via [PeerJS](https://peerjs.com) (free cloud broker does the handshake only).
- The game screen creates a room with a **4-letter code** (and a QR code that deep-links the
  phone to `control.html#CODE`).
- The phone streams input (`steer`, `throttle`, `brake`, `boost`) at **20 Hz**; the game streams
  speed/gear back at ~8 Hz. Latency is measured with ping/pong and shown on both screens.
- After the handshake the connection is **peer-to-peer** — low latency, nothing in the middle.

## Controls

- **Phone (PS5-style gamepad):** left stick = steering (invertible), right stick = free-look
  camera, **L2/R2** = analog brake/gas (slide to modulate), **L1** = drift handbrake,
  **R1 / ✕** = boost, **△** = horn, **□** = colour, **○** = camera,
  D-pad = reset / **switch car** / sound, touchpad = slide steering (tap = honk).
  Gyro tilt steering optional (TILT MODE, with calibrate + gain + steer-invert).
- **Keyboard (fallback):** WASD / arrows, `Shift` boost, `Space` drift, `Q` / `E` switch car,
  `C` colour, `H` horn, `R` reset, `V` camera.

## Game features

- **A garage of four real licensed supercars** — Ferrari 458 Italia, Audi R8 V10 Plus,
  Bugatti Chiron Super Sport, Chevrolet Camaro SS. Switch on the fly (HUD button,
  `Q`/`E`, or D-pad ◀▶ on the phone). Each car has its own mass, top speed and handling.
- Real mixed AI rival grid (every rival is a licensed model — never the placeholder car)
- Engine + tyre-squeal synth audio (WebAudio), horn, sound toggle
- Minimap, best-lap timer (saved locally), gear/speed telemetry to the phone
- Free-look camera (right stick), body roll, brake lights, headlight glows
- Phone rumble feedback on collisions and off-road (with screen flash)
- Arcade physics: speed-sensitive steering, boost, reverse, off-road drag

## Tech

- **Three.js r160** (WebGL) — dusk circuit, real-time shadows, PBR car paint
- **Ferrari 458 Italia** GLB model (Draco-compressed) — by
  [vicent091036 on Sketchfab](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6),
  shipped with the three.js examples
- **Audi R8 V10 Plus / Bugatti Chiron Super Sport / Chevrolet Camaro SS** GLB models —
  from the [Nitches car pack](https://github.com/Aleksandr-pro/Nitches) (free 3D vehicle models)
- **PeerJS 1.5** — WebRTC data channels
- **qrcode-generator** — pairing QR codes

Everything is vendored in `vendor/` + `models/`, so the demo is fully self-hosted and works
offline (except the initial PeerJS handshake, which needs internet on both devices).

## Local development

```bash
python3 -m http.server 8080
# open http://localhost:8080/xandy-drive/
```
