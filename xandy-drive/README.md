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

- **Phone (PS5-style gamepad):** left stick = steering, right stick = free-look camera,
  **L2/R2** = analog brake/gas, **L1** = drift handbrake, **R1 / ✕** = boost,
  **△** = horn, **□** = colour, **○** = camera, D-pad = reset / glance / sound,
  touchpad = slide steering (tap = honk). Gyro tilt steering optional (TILT MODE).
- **Keyboard (fallback):** WASD / arrows, `Shift` boost, `Space` drift, `H` horn,
  `R` reset, `C` colour, `V` camera.

## Game features

- Engine + tyre-squeal synth audio (WebAudio), horn, sound toggle
- AI rival cars racing the circuit, minimap, best-lap timer (saved locally)
- Free-look camera (right stick / D-pad glances), body roll, brake lights
- Phone rumble feedback on collisions and off-road
- Arcade physics: speed-sensitive steering, boost, reverse, off-road drag

## Tech

- **Three.js r160** (WebGL) — dusk circuit, real-time shadows, PBR car paint
- **Ferrari 458 Italia** GLB model (Draco-compressed) — by
  [vicent091036 on Sketchfab](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6),
  shipped with the three.js examples
- **PeerJS 1.5** — WebRTC data channels
- **qrcode-generator** — pairing QR codes

Everything is vendored in `vendor/` + `models/`, so the demo is fully self-hosted and works
offline (except the initial PeerJS handshake, which needs internet on both devices).

## Local development

```bash
python3 -m http.server 8080
# open http://localhost:8080/xandy-drive/
```
