/* Xandy Drive — PS5-style phone gamepad controller (v3).
   L2/R2 = brake / gas (slide to modulate) · left stick = steer · R1/✕ = boost
   L1 = drift · △ horn · □ colour · ○ cam · D-pad = reset / car / sound
   touchpad: slide to steer, tap to honk · TILT mode: steer by tilting the phone */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const net = new CarNet();
  window.net = net;

  const screenConnect = $('screen-connect');
  const screenDrive = $('screen-drive');

  function showDrive() {
    if (screenConnect) screenConnect.hidden = true;
    if (screenDrive) screenDrive.hidden = false;
    checkOrient();
    requestWake();
  }

  /* ------------------------------ pairing ------------------------------ */
  const statusPill = $('status-pill');
  const stageMini = $('stage-mini');

  function setPairStatus(kind, text) {
    if (statusPill) {
      statusPill.dataset.kind = kind === 'ok' ? 'connected' : kind;
      statusPill.textContent =
        kind === 'ok' ? 'CONNECTED' :
        kind === 'bad' ? 'OFFLINE' :
        kind === 'reconnecting' ? 'RECONNECTING' : 'CONNECTING…';
    }
    if (stageMini) stageMini.textContent = text || '';
    const err = $('connect-error');
    if (err && kind === 'bad') err.textContent = text || 'Could not connect.';
  }

  function connectWith(codeRaw) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) {
      const err = $('connect-error');
      if (err) err.textContent = 'Type the 4-letter room code from the game screen.';
      return;
    }
    setPairStatus('wait', 'Connecting to ' + code + '…');
    showDrive();

    net.join(code, {
      onStatus: (kind, msg) => {
        if (kind === 'connected') setPairStatus('ok', 'Linked to ' + code + ' — drive!');
        else if (kind === 'reconnecting') setPairStatus('reconnecting', msg || 'Reconnecting…');
        else if (kind === 'error') setPairStatus('bad', msg || 'Could not connect.');
        else setPairStatus('wait', msg || 'Connecting…');
      },
      onStage: (text) => { if (stageMini) stageMini.textContent = text; },
      onState: (msg) => {
        const sp = $('speed-readout');
        const gr = $('gear-readout');
        if (sp) sp.textContent = String(Math.round(msg.sp || 0));
        if (gr) gr.textContent = (msg.gear === -1 || msg.gear === 'R') ? 'R' : String(msg.gear || 'N');
      },
      onLatency: (ms) => {
        const el = $('ping-readout');
        if (el) el.textContent = Math.round(ms) + ' ms';
      },
      onCommand: (msg) => {
        if (msg.c === 'rumble') {
          if (soundOn && navigator.vibrate) navigator.vibrate(msg.v || 30);
          flashScreen();
          shakeStick();
        }
      }
    });
  }

  const connectBtn = $('connect-btn');
  if (connectBtn) connectBtn.addEventListener('click', () => connectWith(($('code-input') || {}).value));
  const codeInput = $('code-input');
  if (codeInput) codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') connectWith(codeInput.value);
  });

  // deep link: control.html?code=ABCD (used by the QR on the game screen)
  {
    const qp = new URLSearchParams(location.search);
    const code = (qp.get('code') || '').trim().toUpperCase();
    if (code) {
      if (codeInput) codeInput.value = code;
      connectWith(code);
    }
  }

  /* --------------------------- shared pad state --------------------------- */
  const pad = {
    steer: 0, throttle: 0, brake: 0,
    boost: false, handbrake: false,
    tilt: false, honk: 0, look: 0
  };
  const set = { invert: false, gain: 1 };

  function send() {
    net.sendInput({
      s: pad.steer, th: pad.throttle, br: pad.brake,
      hb: pad.handbrake, b: pad.boost, lk: pad.look
    });
    if (pad.honk) {
      net.sendCommand('horn');
      pad.honk = 0;
    }
  }
  setInterval(send, 50); // 20 Hz

  /* --------------------------- pointer helpers --------------------------- */
  // Every pad captures its pointer on down — taps still register when the
  // finger drifts onto a neighbouring control (this was the main input bug).
  function capture(el, e) {
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
  }
  function release(el, e) {
    try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ok */ }
  }

  /* ---- analog stick (visual knob + value) ---- */
  function bindStick(el, onMove, onEnd) {
    if (!el) return;
    const knob = el.querySelector('.stick-knob');
    const setVisual = (nx, ny) => {
      if (knob) knob.style.transform = 'translate(calc(-50% + ' + (nx * 26) + 'px), calc(-50% + ' + (ny * 26) + 'px))';
    };
    const reset = () => setVisual(0, 0);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(el, e);
      const handle = (ev) => {
        const r = el.getBoundingClientRect();
        const nx = clamp(((ev.clientX - r.left) / r.width - 0.5) * 2.2, -1, 1);
        const ny = clamp(((ev.clientY - r.top) / r.height - 0.5) * 2.2, -1, 1);
        setVisual(nx, ny);
        onMove(nx, ny);
      };
      handle(e);
      const move = (ev) => handle(ev);
      const up = (ev) => {
        release(el, ev);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        reset();
        onEnd();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    reset();
  }

  /* ---- hold button (boost / drift) ---- */
  function bindHold(id, onDown, onUp) {
    const el = $(id);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      capture(el, e);
      el.classList.add('active');
      onDown();
    };
    const up = (e) => {
      release(el, e);
      el.classList.remove('active');
      onUp();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', (e) => { if (el.classList.contains('active')) up(e); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ---- tap button ---- */
  function bindTap(id, fn) {
    const el = $(id);
    if (!el) return;
    let x0 = 0, y0 = 0;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(el, e);
      x0 = e.clientX; y0 = e.clientY;
      el.classList.add('active');
    });
    const end = (e) => {
      release(el, e);
      el.classList.remove('active');
      if (Math.hypot(e.clientX - x0, e.clientY - y0) < 30) fn();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', (e) => {
      release(el, e);
      el.classList.remove('active');
    });
    el.addEventListener('pointerleave', () => el.classList.remove('active'));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ---------------------------- trigger pads ---------------------------- */
  /* value: 0.35 at the very top → 1.0 at the bottom (slide = modulation);
     a quick tap without sliding still gives a 0.35 blip. */
  function bindTrigger(id, apply) {
    const el = $(id);
    if (!el) return;
    const fill = el.querySelector('.trig-fill');
    const value = (e) => {
      const r = el.getBoundingClientRect();
      return 0.35 + 0.65 * clamp((e.clientY - r.top) / r.height, 0, 1);
    };
    const show = (v) => {
      if (fill) fill.style.height = Math.round(clamp(v, 0, 1) * 100) + '%';
      el.classList.toggle('active', v > 0.02);
      apply(v);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(el, e);
      show(value(e));
      const move = (ev) => show(value(ev));
      const up = (ev) => {
        release(el, ev);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        show(0);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindTrigger('trig-l2', (v) => { pad.brake = v; });
  bindTrigger('trig-r2', (v) => { pad.throttle = v; });

  /* ------------------------------- sticks ------------------------------- */
  bindStick($('stick-l'), (x, y) => {
    if (!pad.tilt) pad.steer = clamp((set.invert ? -x : x) * 1.15, -1, 1);
  }, () => {
    if (!pad.tilt) pad.steer = 0;
  });

  bindStick($('stick-r'), (x, y) => {
    pad.look = clamp(x, -1, 1);
  }, () => { pad.look = 0; });

  /* ------------------------------ buttons ------------------------------ */
  bindHold('btn-r1', () => { pad.boost = true; }, () => { pad.boost = false; });      // R1
  bindHold('btn-boost', () => { pad.boost = true; }, () => { pad.boost = false; });   // ✕
  bindHold('btn-l1', () => { pad.handbrake = true; }, () => { pad.handbrake = false; }); // L1

  bindTap('btn-horn', () => { pad.honk = 1; });
  bindTap('btn-color', () => net.sendCommand('color'));
  bindTap('btn-cam', () => net.sendCommand('cam'));
  bindTap('dp-up', () => net.sendCommand('reset'));
  bindTap('dp-left', () => net.sendCommand('car', -1));
  bindTap('dp-right', () => net.sendCommand('car', 1));
  bindTap('dp-down', () => toggleSound());

  /* steering invert (stick + tilt) */
  bindTap('btn-invert', () => {
    set.invert = !set.invert;
    const b = $('btn-invert');
    if (b) {
      b.classList.toggle('active', set.invert);
      b.textContent = set.invert ? 'STEER: INVERTED' : 'STEER: NORMAL';
    }
    if (navigator.vibrate) navigator.vibrate(15);
  });

  /* --------------------------- sound toggle --------------------------- */
  let soundOn = true;
  function toggleSound() {
    soundOn = !soundOn;
    net.sendCommand('sound', soundOn ? 1 : 0);
    const b = $('btn-sound');
    if (b) b.textContent = soundOn ? 'SOUND: ON' : 'SOUND: OFF';
    const d = $('dp-down');
    if (d) d.classList.toggle('off', !soundOn);
    if (soundOn && navigator.vibrate) navigator.vibrate(20);
  }
  bindTap('btn-sound', toggleSound);

  /* ------------------------------ touchpad ------------------------------ */
  const tp = $('touchpad');
  if (tp) {
    let tStart = 0, tMoved = false;
    tp.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(tp, e);
      tStart = performance.now();
      tMoved = false;
      tp.classList.add('active');
      const r = tp.getBoundingClientRect();
      let lastX = e.clientX;
      const move = (ev) => {
        const dx = ev.clientX - lastX;
        lastX = ev.clientX;
        if (Math.abs(ev.clientX - e.clientX) > 18) tMoved = true;
        if (!pad.tilt) pad.steer = clamp(pad.steer + (dx / r.width) * 2.4, -1, 1);
      };
      const up = (ev) => {
        release(tp, ev);
        tp.removeEventListener('pointermove', move);
        tp.removeEventListener('pointerup', up);
        tp.removeEventListener('pointercancel', up);
        tp.classList.remove('active');
        const quick = performance.now() - tStart < 260;
        if (quick && !tMoved) pad.honk = 1;
        if (!pad.tilt) pad.steer = 0;
      };
      tp.addEventListener('pointermove', move);
      tp.addEventListener('pointerup', up);
      tp.addEventListener('pointercancel', up);
    });
    tp.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ------------------------------- tilt mode ------------------------------- */
  const tiltBtn = $('btn-mode');
  const tiltRow = $('tilt-row');
  const tiltMeter = $('tilt-meter-fill');
  const rotateHint = $('rotate-hint');
  let tiltBase = null;

  function screenAngle() {
    if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
    if (typeof window.orientation === 'number') return window.orientation;
    return 0;
  }

  function handleTilt(e) {
    if (!pad.tilt) return;
    const g = e.gamma || 0;          // left/right tilt (device frame)
    const b = e.beta || 0;           // front/back
    if (tiltBase === null) tiltBase = { g: g, b: b };
    // in landscape the device frame's gamma flips sign relative to the screen
    const angle = ((screenAngle() % 360) + 360) % 360;
    const flipped = (angle === 270 || angle === 90) ? -1 : 1;
    let tiltSteer = (g - tiltBase.g) / 22;
    tiltSteer = clamp(tiltSteer * flipped * (set.invert ? -1 : 1) * set.gain, -1, 1);
    pad.steer = tiltSteer;
    if (tiltMeter) {
      tiltMeter.style.width = Math.round((tiltSteer * 0.5 + 0.5) * 100) + '%';
    }
  }

  async function enableTilt() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          if (rotateHint) {
            rotateHint.hidden = false;
            rotateHint.textContent = 'Motion permission denied — use the left stick.';
          }
          return;
        }
      }
      pad.tilt = true;
      tiltBase = null;
      window.addEventListener('deviceorientation', handleTilt);
      if (tiltBtn) { tiltBtn.classList.add('active'); tiltBtn.textContent = 'TILT: ON'; }
      if (tiltRow) tiltRow.hidden = false;
      if (rotateHint) { rotateHint.hidden = false; rotateHint.textContent = 'Tilt mode — turn the phone left/right to steer'; }
      setTimeout(() => { if (rotateHint && pad.tilt) rotateHint.hidden = true; }, 2600);
    } catch (err) {
      if (rotateHint) {
        rotateHint.hidden = false;
        rotateHint.textContent = 'Tilt unavailable on this device — use the stick.';
      }
    }
  }
  function disableTilt() {
    pad.tilt = false;
    pad.steer = 0;
    window.removeEventListener('deviceorientation', handleTilt);
    if (tiltBtn) { tiltBtn.classList.remove('active'); tiltBtn.textContent = 'TILT MODE'; }
    if (tiltRow) tiltRow.hidden = true;
    if (tiltMeter) tiltMeter.style.width = '50%';
  }
  if (tiltBtn) tiltBtn.addEventListener('click', () => { pad.tilt ? disableTilt() : enableTilt(); });

  const calBtn = $('btn-calibrate');
  if (calBtn) calBtn.addEventListener('click', () => {
    tiltBase = null;
    if (navigator.vibrate) navigator.vibrate(15);
  });

  const gainInput = $('tilt-gain');
  if (gainInput) gainInput.addEventListener('input', () => {
    set.gain = clamp(parseFloat(gainInput.value) || 1, 0.4, 2);
  });

  /* -------------------------------- rumble -------------------------------- */
  function flashScreen() {
    const f = $('flash');
    if (!f) return;
    f.classList.add('show');
    setTimeout(() => f.classList.remove('show'), 160);
  }
  function shakeStick() {
    const wheel = $('stick-l');
    if (!wheel) return;
    wheel.classList.remove('shake');
    void wheel.offsetWidth;
    wheel.classList.add('shake');
  }

  /* --------------------------- stay awake --------------------------- */
  let wakeLock = null;
  async function requestWake() {
    try {
      if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    } catch (err) { /* not supported / dismissed */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestWake();
  });

  /* --------------------------- rotate hint --------------------------- */
  function checkOrient() {
    if (!rotateHint || pad.tilt) return;
    const show = window.innerHeight > window.innerWidth && window.innerWidth < 900;
    rotateHint.hidden = !show;
  }
  window.addEventListener('resize', checkOrient);
  window.addEventListener('orientationchange', () => setTimeout(checkOrient, 250));
  checkOrient();
})();
