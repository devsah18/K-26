// Lightweight Supabase Realtime WebSocket Multiplayer for K-26 (Co-op + Room Race)
// Uses pure native WebSocket (Phoenix Channels v1) — zero external dependencies, works in Android APK!
(function () {
  const SUPABASE_HOST = 'ukmzxtxaphzhgclrwifw.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_z0BoyA2dFAc-pDiCwftrIQ__bbIA1q_';

  let ws = null;
  let hbTimer = null;
  let refCounter = 1;
  let roomCode = '';
  let mpMode = 'coop'; // 'coop' | 'race'
  let isHost = false;
  let connected = false;
  let clientId = 'p_' + Math.random().toString(36).slice(2, 9);
  let peers = {}; // id -> { id, name, skin, color, x, y, angle, hp, maxHp, kills, alive, lastSeen }
  let callbacks = { onLobby: null, onStart: null, onStatus: null };
  let lastBroadcast = 0;

  function nextRef() {
    return String(refCounter++);
  }

  function sendRaw(topic, event, payload) {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify({ topic, event, payload, ref: nextRef() }));
    } catch {}
  }

  function broadcast(event, data) {
    if (!connected || !roomCode) return;
    sendRaw(`realtime:k26_room_${roomCode}`, 'broadcast', {
      type: 'broadcast',
      event,
      payload: { ...data, id: clientId, ts: Date.now() },
    });
  }

  function prunePeers() {
    const cutoff = Date.now() - 12000;
    let changed = false;
    Object.keys(peers).forEach((id) => {
      if (id !== clientId && peers[id].lastSeen < cutoff) {
        delete peers[id];
        changed = true;
      }
    });
    if (changed && callbacks.onLobby) callbacks.onLobby(getPeerList());
  }

  function getPeerList() {
    return Object.values(peers).sort((a, b) => (b.kills || 0) - (a.kills || 0) || (b.hp || 0) - (a.hp || 0));
  }

  function disconnect() {
    if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    if (ws) { try { ws.close(); } catch {} ws = null; }
    connected = false;
    roomCode = '';
    peers = {};
    isHost = false;
    if (callbacks.onStatus) callbacks.onStatus('Disconnected');
    if (callbacks.onLobby) callbacks.onLobby([]);
  }

  function joinRoom(code, hostFlag, myProfile) {
    disconnect();
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);
    if (!clean) return;
    roomCode = clean;
    isHost = !!hostFlag;
    peers = {};
    peers[clientId] = {
      id: clientId,
      name: myProfile.name,
      skin: myProfile.skin,
      color: myProfile.color || '#7df5d2',
      x: 864, y: 576, angle: 0,
      hp: 100, maxHp: 100, kills: 0, alive: true,
      isHost, lastSeen: Date.now(),
    };

    if (callbacks.onStatus) callbacks.onStatus(`Connecting to ${roomCode}...`);
    const url = `wss://${SUPABASE_HOST}/realtime/v1/websocket?apikey=${SUPABASE_KEY}&vsn=1.0.0`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      sendRaw(`realtime:k26_room_${roomCode}`, 'phx_join', {
        config: { broadcast: { self: false }, presence: { key: '' } },
      });
      hbTimer = setInterval(() => {
        sendRaw('phoenix', 'heartbeat', {});
        prunePeers();
        if (connected) {
          broadcast('hello', {
            name: myProfile.name,
            skin: myProfile.skin,
            color: myProfile.color || '#7df5d2',
            isHost,
            mpMode,
          });
        }
      }, 4500);
    };

    ws.onmessage = (evt) => {
      let msg = null;
      try { msg = JSON.parse(evt.data); } catch { return; }
      if (!msg) return;
      if (msg.event === 'phx_reply' && msg.payload && msg.payload.status === 'ok' && msg.topic === `realtime:k26_room_${roomCode}`) {
        connected = true;
        if (callbacks.onStatus) callbacks.onStatus(`Live in ${roomCode}`);
        broadcast('hello', {
          name: myProfile.name,
          skin: myProfile.skin,
          color: myProfile.color || '#7df5d2',
          isHost,
          mpMode,
        });
        if (callbacks.onLobby) callbacks.onLobby(getPeerList());
        return;
      }
      if (msg.event === 'broadcast' && msg.payload && msg.payload.payload) {
        const subEvt = msg.payload.event;
        const p = msg.payload.payload;
        if (!p || !p.id || p.id === clientId) return;
        if (subEvt === 'hello') {
          peers[p.id] = {
            ...(peers[p.id] || {}),
            id: p.id,
            name: String(p.name || 'GUARD').slice(0, 16),
            skin: String(p.skin || 'Night Guard').slice(0, 24),
            color: String(p.color || '#7df5d2'),
            isHost: !!p.isHost,
            alive: true,
            lastSeen: Date.now(),
          };
          if (p.mpMode && !isHost) mpMode = p.mpMode;
          if (callbacks.onLobby) callbacks.onLobby(getPeerList());
        } else if (subEvt === 'start') {
          mpMode = p.mpMode === 'race' ? 'race' : 'coop';
          if (callbacks.onStart) callbacks.onStart(mpMode, roomCode);
        } else if (subEvt === 'ping') {
          if (peers[p.id]) {
            peers[p.id].pingText = String(p.label || 'PING').slice(0, 8);
            peers[p.id].pingUntil = Date.now() + 4000;
          }
          if (callbacks.onPing) callbacks.onPing(p);
        } else if (subEvt === 'state') {
          peers[p.id] = {
            ...(peers[p.id] || {}),
            id: p.id,
            name: String(p.name || 'GUARD').slice(0, 16),
            color: String(p.color || '#7df5d2'),
            x: Number(p.x) || 864,
            y: Number(p.y) || 576,
            angle: Number(p.angle) || 0,
            hp: Math.max(0, Math.round(Number(p.hp) || 0)),
            maxHp: Math.max(1, Math.round(Number(p.maxHp) || 100)),
            kills: Math.max(0, Math.floor(Number(p.kills) || 0)),
            alive: !!p.alive,
            lastSeen: Date.now(),
          };
        }
      }
    };

    ws.onerror = () => {
      if (callbacks.onStatus) callbacks.onStatus('Connection error — check internet');
    };
    ws.onclose = () => {
      connected = false;
      if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    };
  }

  function sendState(state) {
    const now = Date.now();
    peers[clientId] = {
      ...(peers[clientId] || {}),
      id: clientId,
      name: state.name,
      color: state.color,
      x: state.x, y: state.y, angle: state.angle,
      hp: Math.max(0, Math.round(state.hp)),
      maxHp: Math.max(1, Math.round(state.maxHp)),
      kills: state.kills,
      alive: state.alive,
      lastSeen: now,
    };
    if (!connected || now - lastBroadcast < 90) return;
    lastBroadcast = now;
    broadcast('state', state);
  }

  function startMatch(mode) {
    if (!connected || !isHost) return;
    mpMode = mode === 'race' ? 'race' : 'coop';
    broadcast('start', { mpMode });
    if (callbacks.onStart) callbacks.onStart(mpMode, roomCode);
  }

  function sendPing(label) {
    const clean = String(label || 'HERE!').slice(0, 8);
    if (peers[clientId]) {
      peers[clientId].pingText = clean;
      peers[clientId].pingUntil = Date.now() + 4000;
    }
    broadcast('ping', { label: clean, name: (peers[clientId] && peers[clientId].name) || 'ALLY' });
  }

  function createRoomCode() {
    return 'K26-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  window.k26MP = {
    setCallbacks: (cbs) => { callbacks = { ...callbacks, ...cbs }; },
    createRoomCode,
    joinRoom,
    disconnect,
    startMatch,
    sendState,
    sendPing,
    getPeers: getPeerList,
    getRemotePeers: () => Object.values(peers).filter((p) => p.id !== clientId),
    getRoomCode: () => roomCode,
    getMode: () => mpMode,
    setMode: (m) => { mpMode = m === 'race' ? 'race' : 'coop'; },
    isHost: () => isHost,
    isConnected: () => connected,
    isActive: () => connected && !!roomCode,
  };
})();
