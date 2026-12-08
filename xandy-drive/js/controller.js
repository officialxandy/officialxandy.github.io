/* ============================================================
   XANDY DRIVE — PS5-style phone gamepad
   Left stick = steer · Right stick = look · L2/R2 = brake/gas
   L1 = drift · R1/✕ = boost · △ = horn · □ = colour · ○ = camera
   D-pad: ▲ reset · ◀▶ glance · ▼ sound · Touchpad = steer/honk
   ============================================================ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------------- shared state ---------------- */
  var input = { s: 0, th: 0, br: 0, b: false, hb: false, lk: 0 };
  var tiltMode = false;
  var tiltGain = 1.0;
  var tiltZero = 0;
  var soundOn = true;
  var net = null;
  var connected = false;

  var screenConnect = $('screen-connect');
  var screenDrive = $('screen-drive');
  var connDetail = $('conn-detail');
  var stageMini = $('stage-mini');

  function setStage(text) {
    if (connDetail) connDetail.textContent = text || '';
    if (stageMini) stageMini.textContent = text || '';
  }

  function vibrate(pattern) {
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
  }

  function flash(msg) {
    var el = $('flash');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(flash._t);
    flash._t = setTimeout(function () { el.classList.remove('show'); }, 900);
  }

  function showScreen(which) {
    screenConnect.hidden = which !== 'connect';
    screenDrive.hidden = which !== 'drive';
  }

  /* ---------------- pairing (unchanged behaviour) ---------------- */
  var codeInput = $('code-input');
  var connectBtn = $('connect-btn');
  var connectError = $('connect-error');
  var statusPill = $('status-pill');

  var hash = (location.hash || '').replace('#', '').trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(hash)) codeInput.value = hash;

  function setStatus(kind, msg) {
    statusPill.dataset.kind = kind;
    var labels = {
      connecting: 'Connecting…',
      connected: 'Connected',
      reconnecting: msg || 'Reconnecting…',
      error: msg || 'Problem'
    };
    statusPill.textContent = labels[kind] || msg || '';
  }

  connectBtn.addEventListener('click', function () {
    var code = codeInput.value.trim().toUpperCase();
    if (code.length !== 4) {
      connectError.textContent = 'Enter the 4-letter code from the game screen.';
      return;
    }
    connectError.textContent = '';
    connectBtn.disabled = true;
    connectBtn.textContent = 'Connecting…';

    if (net) { try { net.close(); } catch (e) {} }

    net = CarNet.join(code, {
      onStage: setStage,
      onStatus: function (kind, msg) {
        if (kind === 'connected') {
          connected = true;
          connectBtn.disabled = false;
          connectBtn.textContent = 'CONNECT';
          showScreen('drive');
          setStatus('connected');
          vibrate(60);
          startSendLoop();
          requestWakeLock();
        } else if (kind === 'error') {
          connected = false;
          connectBtn.disabled = false;
          connectBtn.textContent = 'TRY AGAIN';
          setStatus('error', msg);
          connectError.textContent = msg;
          showScreen('connect');
        } else {
          setStatus(kind, msg);
          if (kind === 'reconnecting' && msg) connectError.textContent = msg;
        }
      },
      onState: function (msg) {
        var el = $('speed-readout');
        if (el) el.textContent = Math.round(msg.sp || 0);
        var g = $('gear-readout');
        if (g) g.textContent = msg.gear || 'N';
      },
      onLatency: function (ms) {
        var el = $('ping-readout');
        if (el) el.textContent = ms + ' ms';
      },
      onCommand: function (msg) {
        if (msg && msg.c === 'rumble') vibrate(msg.v || 60);
      }
    });
  });

  codeInput.addEventListener('input', function () {
    codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (codeInput.value.length === 4) connectBtn.focus();
  });
  codeInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') connectBtn.click();
  });

  if (codeInput.value.length === 4) {
    setTimeout(function () { connectBtn.click(); }, 250);
  }

  /* ---------------- send loop (20 Hz) ---------------- */
  function startSendLoop() {
    if (startSendLoop._on) return;
    startSendLoop._on = true;
    setInterval(function () {
      if (net && connected) net.sendInput(input);
    }, 50);
  }

  function sendCmd(c, v) { if (net && connected) net.sendCommand(c, v); }

  /* ============================================================
     GAMEPAD WIDGETS
     ============================================================ */

  /* --- analog stick --- */
  function makeStick(el, onChange) {
    var knob = el.querySelector('.stick-knob');
    var active = null;
    var radius = function () { return el.clientWidth * 0.32; };

    function place(x, y) {
      knob.style.left = (50 + (x * 32)) + '%';
      knob.style.top = (50 + (y * 32)) + '%';
    }
    function update(e) {
      var rect = el.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = (e.clientX - cx) / radius();
      var dy = (e.clientY - cy) / radius();
      var mag = Math.sqrt(dx * dx + dy * dy);
      if (mag > 1) { dx /= mag; dy /= mag; }
      place(dx, dy);
      onChange(dx, dy);
    }
    function start(e) {
      e.preventDefault();
      active = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      update(e);
    }
    function end(e) {
      if (active !== null && (!e || e.pointerId === active)) {
        active = null;
        el.classList.remove('dragging');
        place(0, 0);
        onChange(0, 0);
      }
    }
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointermove', function (e) { if (e.pointerId === active) update(e); });
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return { set: place };
  }

  /* --- analog trigger (touch height = pressure) --- */
  function makeTrigger(el, onChange) {
    var fill = el.querySelector('.trig-fill');
    function value(e) {
      var rect = el.getBoundingClientRect();
      var y = (e.clientY - rect.top) / rect.height;
      return clamp(1.15 - y, 0.35, 1); // top = soft, bottom = full
    }
    function set(v) {
      fill.style.height = (v * 100) + '%';
      el.classList.toggle('active', v > 0.01);
      onChange(v);
    }
    var active = null;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      active = e.pointerId;
      el.setPointerCapture(e.pointerId);
      set(value(e));
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId === active) set(value(e));
    });
    function end(e) {
      if (active !== null && (!e || e.pointerId === active)) {
        active = null;
        set(0);
      }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return { set: set };
  }

  /* --- hold button (boost / drift / horn) --- */
  function bindHold(el, onDown, onUp) {
    if (!el) return;
    var press = function (e) {
      e.preventDefault();
      el.classList.add('active');
      if (onDown) onDown();
    };
    var release = function (e) {
      if (e) e.preventDefault();
      el.classList.remove('active');
      if (onUp) onUp();
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* --- tap button --- */
  function bindTap(el, fn) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      el.classList.add('active');
    });
    var release = function () {
      el.classList.remove('active');
    };
    el.addEventListener('pointerup', function () { release(); fn(); });
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ---------------- wire the pad ---------------- */

  // LEFT STICK = steering (ignored while tilt mode is on)
  var steerVisual = { set: function () {} };
  var lookVisual = { set: function () {} };
  steerVisual = makeStick($('stick-l'), function (x) {
    if (!tiltMode) {
      input.s = clamp(x * 1.15, -1, 1);
      renderSteer();
    }
  });
  lookVisual = makeStick($('stick-r'), function (x) {
    input.lk = Math.abs(x) < 0.12 ? 0 : clamp(x * 1.15, -1, 1);
  });

  // TRIGGERS
  makeTrigger($('trig-r2'), function (v) { input.th = v; });
  makeTrigger($('trig-l2'), function (v) { input.br = v; });

  // BUMPERS
  bindHold($('btn-l1'), function () { input.hb = true; vibrate(25); }, function () { input.hb = false; });
  bindHold($('btn-r1'), function () { input.b = true; vibrate(25); }, function () { input.b = false; });

  // FACE BUTTONS
  bindHold($('btn-boost'), function () { input.b = true; }, function () { input.b = false; }); // ✕
  bindHold($('btn-horn'), function () { sendCmd('horn'); vibrate(15); }, null);                 // △
  bindTap($('btn-color'), function () { sendCmd('color'); flash('Next colour'); });            // □
  bindTap($('btn-cam'), function () { sendCmd('cam'); flash('Camera'); });                     // ○

  // D-PAD
  bindTap($('dp-up'), function () { sendCmd('reset'); flash('Car reset'); vibrate(40); });
  bindTap($('dp-down'), function () { toggleSound(); });
  bindTap($('dp-left'), function () { sendCmd('glance', -1); });
  bindTap($('dp-right'), function () { sendCmd('glance', 1); });

  // TOUCHPAD — slide to steer, quick tap = honk
  (function () {
    var tp = $('touchpad');
    var active = null;
    var moved = 0;
    function steerFrom(e) {
      var rect = tp.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      if (!tiltMode) {
        input.s = clamp((x - 0.5) * 2.4, -1, 1);
        renderSteer();
      }
    }
    tp.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      active = e.pointerId;
      moved = 0;
      tp.setPointerCapture(e.pointerId);
      tp.classList.add('active');
      steerFrom(e);
    });
    tp.addEventListener('pointermove', function (e) {
      if (e.pointerId === active) { moved += Math.abs(e.movementX || 1); steerFrom(e); }
    });
    function end(e) {
      if (active !== null && (!e || e.pointerId === active)) {
        if (moved < 8) sendCmd('horn'); // tap = honk
        active = null;
        tp.classList.remove('active');
        if (!tiltMode) { input.s = 0; renderSteer(); }
      }
    }
    tp.addEventListener('pointerup', end);
    tp.addEventListener('pointercancel', end);
  })();

  /* ---------------- tilt mode (gyro steering) ---------------- */
  function orientationAngle() {
    if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
    return window.orientation || 0;
  }
  function tiltValue(e) {
    var a = ((orientationAngle() % 360) + 360) % 360;
    if (a === 90) return -(e.beta || 0);
    if (a === 270) return (e.beta || 0);
    return (e.gamma || 0);
  }
  function onDeviceOrientation(e) {
    if (!tiltMode || e.gamma === null) return;
    var v = tiltValue(e) - tiltZero;
    input.s = clamp((v / 22) * tiltGain, -1, 1);
    renderSteer();
    var el = $('tilt-meter-fill');
    if (el) el.style.width = (50 + input.s * 48) + '%';
    steerVisual.set(input.s * 0.9, 0);
  }

  $('btn-mode').addEventListener('click', function () {
    if (!tiltMode) {
      var attach = function () {
        var calibOnce = function (e) {
          tiltZero = tiltValue(e);
          window.removeEventListener('deviceorientation', calibOnce);
          window.addEventListener('deviceorientation', onDeviceOrientation);
        };
        window.addEventListener('deviceorientation', calibOnce);
        tiltMode = true;
        $('btn-mode').classList.add('on');
        $('btn-mode').textContent = 'TILT: ON';
        $('tilt-row').hidden = false;
        flash('Tilt steering on');
      };
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (state) {
          if (state === 'granted') attach();
          else flash('Motion permission denied');
        }).catch(function () { flash('Motion sensors unavailable'); });
      } else if ('DeviceOrientationEvent' in window) {
        attach();
      } else {
        flash('No motion sensors — use the stick');
      }
    } else {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      tiltMode = false;
      $('btn-mode').classList.remove('on');
      $('btn-mode').textContent = 'TILT MODE';
      $('tilt-row').hidden = true;
      input.s = 0;
      steerVisual.set(0, 0);
      renderSteer();
    }
  });

  $('btn-calibrate').addEventListener('click', function () {
    var set = function (e) {
      tiltZero = tiltValue(e);
      window.removeEventListener('deviceorientation', set);
      flash('Calibrated');
    };
    window.addEventListener('deviceorientation', set);
    setTimeout(function () { window.removeEventListener('deviceorientation', set); }, 900);
  });

  $('tilt-gain').addEventListener('input', function () {
    tiltGain = parseFloat(this.value);
  });

  /* ---------------- sound toggle (game screen plays it) ---------------- */
  function toggleSound() {
    soundOn = !soundOn;
    $('btn-sound').textContent = 'SOUND: ' + (soundOn ? 'ON' : 'OFF');
    $('btn-sound').classList.toggle('on', soundOn);
    sendCmd('sound', soundOn ? 1 : 0);
    flash('Sound ' + (soundOn ? 'on' : 'off'));
  }
  $('btn-sound').addEventListener('click', toggleSound);
  $('btn-sound').classList.add('on');

  /* ---------------- visuals / misc ---------------- */
  function renderSteer() {
    var arrowHint = document.querySelector('.tp-label');
    if (arrowHint && !tiltMode) {
      arrowHint.style.color = input.s > 0.15 ? 'var(--gold)' :
                              input.s < -0.15 ? 'var(--gold)' : 'rgba(255,255,255,0.38)';
    }
    if (tiltMode) steerVisual.set(input.s * 0.9, 0);
  }

  function requestWakeLock() {
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').catch(function () {});
    }
    var el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(function () {});
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      input.s = 0; input.th = 0; input.br = 0; input.b = false; input.hb = false; input.lk = 0;
      steerVisual.set(0, 0);
      lookVisual.set(0, 0);
    }
  });
  window.addEventListener('blur', function () {
    input.th = 0; input.br = 0; input.b = false; input.hb = false;
  });
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  renderSteer();
})();
