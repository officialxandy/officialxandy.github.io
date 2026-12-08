/* ============================================================
   XANDY DRIVE — phone controller
   Turns a phone into a steering wheel + pedals for the game.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------------- state ---------------- */
  var input = { s: 0, th: 0, br: 0, b: false, hb: false };
  var mode = 'slide';          // 'slide' | 'tilt'
  var tiltGain = 1.0;
  var tiltZero = 0;
  var net = null;
  var connected = false;

  /* ---------------- screens ---------------- */
  var screenConnect = $('screen-connect');
  var screenDrive = $('screen-drive');
  var connDetail = $('conn-detail');
  var stageMini = $('stage-mini');

  function setStage(text) {
    if (connDetail) connDetail.textContent = text || '';
    if (stageMini) stageMini.textContent = text || '';
  }

  function showScreen(which) {
    screenConnect.hidden = which !== 'connect';
    screenDrive.hidden = which !== 'drive';
  }

  /* ---------------- pairing ---------------- */
  var codeInput = $('code-input');
  var connectBtn = $('connect-btn');
  var connectError = $('connect-error');
  var statusPill = $('status-pill');

  // prefill from URL hash (QR scan) e.g. control.html#K7QD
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

  function vibrate(pattern) {
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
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

  /* auto-connect when arriving from a QR scan */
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

  /* ---------------- pedals ---------------- */
  function bindHold(el, prop) {
    if (!el) return;
    var press = function (e) {
      e.preventDefault();
      input[prop] = 1;
      el.classList.add('active');
    };
    var release = function (e) {
      if (e) e.preventDefault();
      input[prop] = 0;
      el.classList.remove('active');
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  bindHold($('pedal-gas'), 'th');
  bindHold($('pedal-brake'), 'br');

  /* ---------------- buttons ---------------- */
  var boostBtn = $('btn-boost');
  boostBtn.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    input.b = true;
    boostBtn.classList.add('active');
    vibrate(30);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    boostBtn.addEventListener(ev, function () {
      input.b = false;
      boostBtn.classList.remove('active');
    });
  });

  $('btn-reset').addEventListener('click', function () {
    if (net) net.sendCommand('reset');
    vibrate(40);
    flash('Car reset');
  });
  $('btn-color').addEventListener('click', function () {
    if (net) net.sendCommand('color');
    flash('Next colour');
  });
  $('btn-cam').addEventListener('click', function () {
    if (net) net.sendCommand('cam');
    flash('Camera');
  });

  function flash(msg) {
    var el = $('flash');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(flash._t);
    flash._t = setTimeout(function () { el.classList.remove('show'); }, 900);
  }

  /* ---------------- steering: slide mode ---------------- */
  var steerPad = $('steer-pad');
  var steerDot = $('steer-dot');
  var steerWheel = $('steer-wheel');
  var activePointer = null;

  function padSteer(e) {
    var rect = steerPad.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width; // 0..1
    input.s = clamp((x - 0.5) * 2.4, -1, 1);
    renderSteer();
  }
  steerPad.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    activePointer = e.pointerId;
    steerPad.setPointerCapture(e.pointerId);
    padSteer(e);
    steerPad.classList.add('active');
  });
  steerPad.addEventListener('pointermove', function (e) {
    if (e.pointerId === activePointer) padSteer(e);
  });
  function endSlide(e) {
    if (activePointer !== null && (!e || e.pointerId === activePointer)) {
      activePointer = null;
      input.s = 0;
      steerPad.classList.remove('active');
      renderSteer();
    }
  }
  steerPad.addEventListener('pointerup', endSlide);
  steerPad.addEventListener('pointercancel', endSlide);

  function renderSteer() {
    if (steerDot) steerDot.style.left = (50 + input.s * 38) + '%';
    if (steerWheel) steerWheel.style.transform = 'rotate(' + (input.s * 55) + 'deg)';
    var arrowL = $('steer-arrow-l'), arrowR = $('steer-arrow-r');
    if (arrowL) arrowL.classList.toggle('on', input.s < -0.12);
    if (arrowR) arrowR.classList.toggle('on', input.s > 0.12);
  }

  /* ---------------- steering: tilt mode ---------------- */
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
    if (mode !== 'tilt' || e.gamma === null) return;
    var v = tiltValue(e) - tiltZero;
    input.s = clamp((v / 22) * tiltGain, -1, 1);
    renderSteer();
    var el = $('tilt-meter-fill');
    if (el) el.style.width = (50 + input.s * 48) + '%';
  }

  function enableTilt() {
    var attach = function () {
      // calibrate zero pose from the very first orientation event, then steer
      var calibOnce = function (e) {
        tiltZero = tiltValue(e);
        window.removeEventListener('deviceorientation', calibOnce);
        window.addEventListener('deviceorientation', onDeviceOrientation);
      };
      window.addEventListener('deviceorientation', calibOnce);
      mode = 'tilt';
      document.body.classList.add('tilt-mode');
      $('btn-mode').textContent = 'SWITCH TO TOUCH';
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
      flash('No motion sensors — use touch');
    }
  }

  $('btn-mode').addEventListener('click', function () {
    if (mode === 'slide') {
      enableTilt();
    } else {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      mode = 'slide';
      document.body.classList.remove('tilt-mode');
      $('btn-mode').textContent = 'USE TILT STEERING';
      $('tilt-row').hidden = true;
      input.s = 0;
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

  /* ---------------- misc ---------------- */
  function requestWakeLock() {
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').catch(function () {});
    }
    // try to go fullscreen for a real "controller" feel
    var el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(function () {});
    }
  }

  // safety: neutral input when the app is hidden or the finger is lost
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      input.s = 0; input.th = 0; input.br = 0; input.b = false; input.hb = false;
      renderSteer();
    }
  });
  window.addEventListener('blur', function () {
    input.th = 0; input.br = 0; input.b = false;
  });
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  renderSteer();
})();
