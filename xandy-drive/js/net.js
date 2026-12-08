/* ============================================================
   XANDY DRIVE — networking layer (PeerJS / WebRTC data channels)
   The game screen hosts a room with a short 4-letter code.
   The phone controller joins the room. Messages are tiny JSON objects.
   Connection is peer-to-peer after the handshake — no backend server.

   Hardened against silent stalls:
   - watchdog timeouts on every stage (nothing hangs at "Connecting…")
   - WebRTC/ICE errors are surfaced and retried, never swallowed
   - stale peers are destroyed and recreated instead of dead-ending
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'xandydrive-';
  var CODE_CHARS = 'ACDEFGHJKLMNPQRTUVWXY34679'; // no confusable chars (0/O, 1/I, 5/S, 8/B)

  /* PeerJS ships STUN+TURN by default; this is a superset for extra resilience. */
  var ICE = {
    sdpSemantics: 'unified-plan',
    iceServers: [
      { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
      { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443'], username: 'openrelayproject', credential: 'openrelayproject' }
    ]
  };

  var PEER_OPEN_TIMEOUT = 9000;   // reaching the pairing service
  var LINK_TIMEOUT = 11000;       // negotiating the device-to-device channel
  var MAX_TRIES = 6;

  function randomCode() {
    var s = '';
    for (var i = 0; i < 4; i++) s += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
    return s;
  }

  function now() { return Date.now(); }

  function startPings(send, onLatency) {
    var timer = setInterval(function () {
      send({ t: 'ping', ts: now() });
    }, 1500);
    return function () { clearInterval(timer); };
  }

  /* surface real WebRTC link state for on-screen diagnostics */
  function watchLink(conn, onStage) {
    try {
      var pc = conn.peerConnection;
      if (!pc || !pc.addEventListener) return;
      var report = function () {
        onStage('direct link: ' + (pc.connectionState || pc.iceConnectionState || '…'));
      };
      pc.addEventListener('iceconnectionstatechange', report);
      pc.addEventListener('connectionstatechange', report);
      report();
    } catch (e) { /* diagnostics only — never fatal */ }
  }

  /* ---------------- HOST (the big screen running the game) ---------------- */
  function host(opts) {
    var cb = Object.assign({
      onStatus: function () {},
      onCode: function () {},
      onInput: function () {},
      onCommand: function () {},
      onLatency: function () {},
      onStage: function () {}
    }, opts || {});

    var st = { code: null, peer: null, conn: null, stopPing: null, attempts: 0, closed: false, opened: false, openTimer: null };

    function cleanupConn() {
      if (st.stopPing) { st.stopPing(); st.stopPing = null; }
      if (st.conn) {
        try { st.conn.close(); } catch (e) {}
        st.conn = null;
      }
    }

    function send(msg) {
      if (st.conn && st.conn.open) {
        try { st.conn.send(msg); } catch (e) {}
      }
    }

    function openPeer() {
      st.attempts++;
      if (st.attempts > 6) {
        cb.onStatus('error', 'Could not reach the pairing service. Check the internet, then refresh this page.');
        cb.onStage('pairing service unreachable');
        return;
      }
      st.code = randomCode();
      st.opened = false;
      cb.onCode(st.code);
      cb.onStatus('creating');
      cb.onStage('reaching pairing service…');

      var peer = new Peer(PREFIX + st.code.toLowerCase(), { config: ICE });
      st.peer = peer;

      clearTimeout(st.openTimer);
      st.openTimer = setTimeout(function () {
        if (st.closed || st.opened || st.peer !== peer) return;
        cb.onStage('pairing service timed out — retrying…');
        try { peer.destroy(); } catch (e) {}
        openPeer();
      }, PEER_OPEN_TIMEOUT);

      peer.on('open', function () {
        st.opened = true;
        st.attempts = 0;
        clearTimeout(st.openTimer);
        cb.onStatus('ready');
        cb.onStage('room ' + st.code + ' is live — waiting for a phone');
      });

      peer.on('error', function (err) {
        var type = (err && err.type) || 'unknown';
        if (type === 'peer-unavailable') return; // harmless on host side
        if (type === 'webrtc') {
          // one bad phone link must NOT tear down the room (and its QR code)
          cb.onStage('a device link failed — the phone can retry');
          return;
        }
        cleanupConn();
        clearTimeout(st.openTimer);
        try { peer.destroy(); } catch (e) {}
        if (st.closed) return;
        if (type === 'unavailable-id') {
          cb.onStage('code collision — picking a new room…');
          setTimeout(openPeer, 400);
          return;
        }
        cb.onStatus('error', 'Pairing problem (' + type + ') — retrying…');
        cb.onStage('pairing problem (' + type + ')');
        setTimeout(openPeer, 1500);
      });

      peer.on('connection', function (conn) {
        cleanupConn();
        st.conn = conn;
        cb.onStatus('connecting');
        cb.onStage('phone found — negotiating direct link…');
        watchLink(conn, cb.onStage);

        var linkTimer = setTimeout(function () {
          if (st.conn === conn && !conn.open) {
            cb.onStage('direct link timed out');
            try { conn.close(); } catch (e) {}
          }
        }, LINK_TIMEOUT);

        conn.on('open', function () {
          clearTimeout(linkTimer);
          cb.onStatus('connected');
          cb.onStage('driving link open ✓');
          st.stopPing = startPings(send, cb.onLatency);
          send({ t: 'state', sp: 0, gear: 'N' });
        });

        conn.on('data', function (msg) {
          if (!msg || typeof msg !== 'object') return;
          if (msg.t === 'input') cb.onInput(msg);
          else if (msg.t === 'cmd') cb.onCommand(msg);
          else if (msg.t === 'ping') { try { conn.send({ t: 'pong', ts: msg.ts }); } catch (e) {} }
          else if (msg.t === 'pong') cb.onLatency(Math.max(0, now() - msg.ts));
        });

        function drop() {
          if (st.conn !== conn) return;
          clearTimeout(linkTimer);
          cleanupConn();
          if (!st.closed) {
            cb.onStatus('ready');
            cb.onStage('phone disconnected — waiting for a new one');
          }
        }
        conn.on('close', drop);
        conn.on('error', drop);
      });
    }

    openPeer();

    return {
      get code() { return st.code; },
      send: send,
      sendState: function (kmh, gear) { send({ t: 'state', sp: kmh, gear: gear }); },
      close: function () {
        st.closed = true;
        clearTimeout(st.openTimer);
        cleanupConn();
        if (st.peer) { try { st.peer.destroy(); } catch (e) {} }
      }
    };
  }

  /* ---------------- CLIENT (the phone acting as controller) ---------------- */
  function join(code, opts) {
    var cb = Object.assign({
      onStatus: function () {},
      onState: function () {},
      onLatency: function () {},
      onStage: function () {}
    }, opts || {});

    var clean = String(code || '').trim().toLowerCase();
    var st = { peer: null, conn: null, stopPing: null, timer: null, tries: 0, closed: false, peerReady: false };

    function cleanupConn() {
      if (st.stopPing) { st.stopPing(); st.stopPing = null; }
      if (st.conn) {
        try { st.conn.close(); } catch (e) {}
        st.conn = null;
      }
    }

    function destroyPeer() {
      cleanupConn();
      if (st.peer) {
        try { st.peer.destroy(); } catch (e) {}
        st.peer = null;
      }
      st.peerReady = false;
    }

    function send(msg) {
      if (st.conn && st.conn.open) {
        try { st.conn.send(msg); } catch (e) {}
      }
    }

    function fail(msg) {
      destroyPeer();
      clearTimeout(st.timer);
      cb.onStatus('error', msg);
      cb.onStage('stopped — tap CONNECT to try again');
    }

    function retryOrFail(msg) {
      if (st.closed) return;
      st.tries++;
      if (st.tries >= MAX_TRIES) {
        fail(msg);
        return;
      }
      cb.onStatus('reconnecting', msg);
      cb.onStage(msg + ' — retry ' + st.tries + '/' + MAX_TRIES + '…');
      clearTimeout(st.timer);
      st.timer = setTimeout(attempt, 1300);
    }

    function attempt() {
      if (st.closed) return;

      // Reuse a healthy signalling link; otherwise build a fresh peer.
      if (st.peer && !st.peer.destroyed && !st.peer.disconnected && st.peerReady) {
        connect();
        return;
      }

      destroyPeer(); // clears stale/broken peers — never dead-end
      cb.onStatus('connecting');
      cb.onStage('reaching pairing service…');

      var peer = new Peer({ config: ICE });
      st.peer = peer;

      var openTimer = setTimeout(function () {
        if (st.closed || st.peer !== peer) return;
        if (st.peerReady) return; // opened fine
        destroyPeer();
        retryOrFail('Pairing service unreachable — check both devices have internet');
      }, PEER_OPEN_TIMEOUT);

      peer.on('open', function () {
        if (st.closed || st.peer !== peer) return;
        clearTimeout(openTimer);
        st.peerReady = true;
        connect();
      });

      peer.on('error', function (err) {
        if (st.closed || st.peer !== peer) return;
        var type = (err && err.type) || 'unknown';
        clearTimeout(openTimer);
        if (type === 'peer-unavailable') {
          cleanupConn();
          retryOrFail('Room "' + clean.toUpperCase() + '" not found — is the game screen open?');
          return;
        }
        if (type === 'webrtc') {
          // previously swallowed — this is THE "stuck on connecting" case
          cleanupConn();
          retryOrFail('Device-to-device link failed — trying again…');
          return;
        }
        destroyPeer();
        retryOrFail('Network problem (' + type + ')');
      });

      peer.on('disconnected', function () {
        if (st.closed || st.peer !== peer || st.conn) return;
        // signalling socket dropped before we had a link — try to restore it
        try { peer.reconnect(); } catch (e) {}
      });
    }

    function connect() {
      if (st.closed || !st.peer) return;
      cleanupConn();
      cb.onStatus('connecting');
      cb.onStage('room found — negotiating direct link…');

      var conn;
      try {
        conn = st.peer.connect(PREFIX + clean, { reliable: true });
      } catch (e) {
        retryOrFail('Could not open a channel to the game');
        return;
      }
      st.conn = conn;
      watchLink(conn, cb.onStage);

      var linkTimer = setTimeout(function () {
        if (st.conn !== conn || conn.open) return;
        try { conn.close(); } catch (e) {}
        if (st.conn === conn) {
          cleanupConn();
          retryOrFail('Direct link timed out — same Wi-Fi helps');
        }
      }, LINK_TIMEOUT);

      conn.on('open', function () {
        clearTimeout(linkTimer);
        st.tries = 0;
        cb.onStatus('connected');
        cb.onStage('driving link open ✓');
        st.stopPing = startPings(send, cb.onLatency);
        send({ t: 'hello', name: 'phone' });
      });

      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'state') cb.onState(msg);
        else if (msg.t === 'cmd') cb.onCommand(msg);
        else if (msg.t === 'ping') { try { conn.send({ t: 'pong', ts: msg.ts }); } catch (e) {} }
        else if (msg.t === 'pong') cb.onLatency(Math.max(0, now() - msg.ts));
      });

      function drop() {
        if (st.conn !== conn) return;
        clearTimeout(linkTimer);
        cleanupConn();
        if (!st.closed) retryOrFail('Connection lost');
      }
      conn.on('close', drop);
      conn.on('error', drop);
    }

    if (!clean) {
      cb.onStatus('error', 'Enter the 4-letter room code first.');
    } else {
      attempt();
    }

    return {
      sendInput: function (input) {
        send({
          t: 'input',
          s: Math.round((input.s || 0) * 100) / 100,
          th: Math.round((input.th || 0) * 100) / 100,
          br: Math.round((input.br || 0) * 100) / 100,
          lk: Math.round((input.lk || 0) * 100) / 100,
          hb: !!input.hb,
          b: !!input.b
        });
      },
      sendCommand: function (c, v) { send({ t: 'cmd', c: c, v: v }); },
      retry: function () { st.tries = 0; attempt(); },
      close: function () {
        st.closed = true;
        clearTimeout(st.timer);
        destroyPeer();
      }
    };
  }

  window.CarNet = { host: host, join: join, randomCode: randomCode };
})();
