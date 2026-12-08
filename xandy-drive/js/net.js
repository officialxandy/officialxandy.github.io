/* Xandy Drive — networking layer (PeerJS / WebRTC data channels)
 * The game screen hosts a room with a short 4-letter code.
 * The phone controller joins the room. Messages are tiny JSON objects.
 * Works peer-to-peer — no backend server needed.
 */
(function () {
  'use strict';

  var PREFIX = 'xandydrive-';
  var CODE_CHARS = 'ACDEFGHJKLMNPQRTUVWXY34679'; // no confusable chars (0/O, 1/I, 5/S, 8/B)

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

  /* ---------------- HOST (the big screen running the game) ---------------- */
  function host(opts) {
    var cb = Object.assign({
      onStatus: function () {},
      onCode: function () {},
      onInput: function () {},
      onCommand: function () {},
      onLatency: function () {}
    }, opts || {});

    var state = { code: null, peer: null, conn: null, stopPing: null, attempts: 0, closed: false };

    function cleanupConn() {
      if (state.stopPing) { state.stopPing(); state.stopPing = null; }
      if (state.conn) {
        try { state.conn.close(); } catch (e) {}
        state.conn = null;
      }
    }

    function send(msg) {
      if (state.conn && state.conn.open) {
        try { state.conn.send(msg); } catch (e) {}
      }
    }

    function openPeer() {
      state.attempts++;
      if (state.attempts > 6) {
        cb.onStatus('error', 'Could not create a room. Check your internet connection.');
        return;
      }
      state.code = randomCode();
      cb.onCode(state.code);
      cb.onStatus('creating');

      var peer = new Peer(PREFIX + state.code.toLowerCase());
      state.peer = peer;

      peer.on('open', function () { cb.onStatus('ready'); });

      peer.on('error', function (err) {
        var type = (err && err.type) || 'unknown';
        if (type === 'unavailable-id') {
          cleanupConn();
          try { peer.destroy(); } catch (e) {}
          if (!state.closed) setTimeout(openPeer, 400);
          return;
        }
        if (type === 'peer-unavailable') return; // harmless on host side
        if (type === 'network' || type === 'server-error' || type === 'socket-error' ||
            type === 'socket-closed' || type === 'webrtc') {
          cb.onStatus('error', 'Network hiccup (' + type + ') — retrying…');
          cleanupConn();
          try { peer.destroy(); } catch (e) {}
          if (!state.closed) setTimeout(openPeer, 1800);
          return;
        }
        cb.onStatus('error', 'Connection error: ' + type);
      });

      peer.on('connection', function (conn) {
        // one driver at a time: replace an older controller
        if (state.conn) {
          try { state.conn.close(); } catch (e) {}
        }
        cleanupConn();
        state.conn = conn;
        cb.onStatus('connecting');

        conn.on('open', function () {
          cb.onStatus('connected');
          state.stopPing = startPings(send, cb.onLatency);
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
          if (state.conn !== conn) return;
          cleanupConn();
          if (!state.closed) cb.onStatus('ready');
        }
        conn.on('close', drop);
        conn.on('error', drop);
      });
    }

    openPeer();

    return {
      get code() { return state.code; },
      send: send,
      sendState: function (kmh, gear) { send({ t: 'state', sp: kmh, gear: gear }); },
      close: function () {
        state.closed = true;
        cleanupConn();
        if (state.peer) { try { state.peer.destroy(); } catch (e) {} }
      }
    };
  }

  /* ---------------- CLIENT (the phone acting as controller) ---------------- */
  function join(code, opts) {
    var cb = Object.assign({
      onStatus: function () {},
      onState: function () {},
      onLatency: function () {}
    }, opts || {});

    var clean = String(code || '').trim().toLowerCase();
    var state = { peer: null, conn: null, stopPing: null, tries: 0, closed: false, timer: null };

    function cleanupConn() {
      if (state.stopPing) { state.stopPing(); state.stopPing = null; }
      if (state.conn) {
        try { state.conn.close(); } catch (e) {}
        state.conn = null;
      }
    }

    function send(msg) {
      if (state.conn && state.conn.open) {
        try { state.conn.send(msg); } catch (e) {}
      }
    }

    function attempt() {
      if (state.closed) return;
      state.tries++;
      cb.onStatus('connecting');

      if (!state.peer) {
        var peer = new Peer();
        state.peer = peer;
        peer.on('open', function () { connect(); });
        peer.on('error', function (err) {
          var type = (err && err.type) || 'unknown';
          if (type === 'peer-unavailable') {
            retryOrFail('Room not found. Is the game screen open?');
          } else if (type === 'network' || type === 'server-error' || type === 'socket-error') {
            retryOrFail('Network error (' + type + ')');
          } else if (type !== 'webrtc') {
            cb.onStatus('error', 'Connection error: ' + type);
          }
        });
      } else if (state.peer.open || state.peer.disconnected === false) {
        connect();
      }
    }

    function connect() {
      cleanupConn();
      cb.onStatus('connecting');
      var conn = state.peer.connect(PREFIX + clean, { reliable: true });
      state.conn = conn;

      conn.on('open', function () {
        state.tries = 0;
        cb.onStatus('connected');
        state.stopPing = startPings(send, cb.onLatency);
        send({ t: 'hello', name: 'phone' });
      });

      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'state') cb.onState(msg);
        else if (msg.t === 'ping') { try { conn.send({ t: 'pong', ts: msg.ts }); } catch (e) {} }
        else if (msg.t === 'pong') cb.onLatency(Math.max(0, now() - msg.ts));
      });

      function drop() {
        if (state.conn !== conn) return;
        cleanupConn();
        if (!state.closed) retryOrFail('Connection lost');
      }
      conn.on('close', drop);
      conn.on('error', drop);
    }

    function retryOrFail(msg) {
      if (state.closed) return;
      if (state.tries >= 8) {
        cb.onStatus('error', msg);
        return;
      }
      cb.onStatus('reconnecting', msg);
      clearTimeout(state.timer);
      state.timer = setTimeout(attempt, 1200);
    }

    attempt();

    return {
      sendInput: function (input) {
        send({
          t: 'input',
          s: Math.round((input.s || 0) * 100) / 100,
          th: Math.round((input.th || 0) * 100) / 100,
          br: Math.round((input.br || 0) * 100) / 100,
          hb: !!input.hb,
          b: !!input.b
        });
      },
      sendCommand: function (c, v) { send({ t: 'cmd', c: c, v: v }); },
      retry: function () { state.tries = 0; attempt(); },
      close: function () {
        state.closed = true;
        clearTimeout(state.timer);
        cleanupConn();
        if (state.peer) { try { state.peer.destroy(); } catch (e) {} }
      }
    };
  }

  window.CarNet = { host: host, join: join, randomCode: randomCode };
})();
