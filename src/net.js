/* =====================================================================
   KOOP-MULTIPLAYER (Trystero = WebRTC ohne eigenen Server)
   Host führt das Spiel, Gäste schicken nur Aktionen.
   Passwort = Raum-Passwort von Trystero (falsches Passwort → keine Verbindung).
   ===================================================================== */
'use strict';
const NET = { room: null, host: false, code: '', pw: '', peers: new Set(), hostPeer: null, sendState: null, sendAct: null, sendHello: null, status: 'aus', onChange: () => { } };

async function turnServers() {
  const cfg = (() => { try { return JSON.parse(localStorage.getItem('ts_net') || '{}'); } catch (e) { return {}; } })();
  let list = [];
  if (cfg.api) { try { const r = await fetch(cfg.api); const j = await r.json(); list = (Array.isArray(j) ? j : j.iceServers || []).filter(x => x && x.urls); } catch (e) { } }
  if (!list.length && Array.isArray(TURN_CONFIG.servers)) list = TURN_CONFIG.servers;
  return list;
}
async function netJoin(code, pw, asHost) {
  netLeave();
  NET.code = code; NET.pw = pw; NET.host = asHost; NET.status = 'verbinde';
  const turn = await turnServers();
  const cfg = { appId: 'turmsturm-coop-v1', password: pw || undefined };
  if (turn.length) cfg.turnConfig = turn;
  const room = window.Trystero.joinRoom(cfg, 'ts-' + code.toLowerCase(), { onJoinError: d => { console.warn('join error', d); NET.status = 'Fehler (Passwort?)'; NET.onChange(); } });
  NET.room = room;
  const st = room.makeAction('st'), ac = room.makeAction('ac'), he = room.makeAction('he');
  NET.sendState = m => { try { st.send(m); } catch (e) { } };
  NET.sendAct = m => { try { ac.send(m, NET.hostPeer ? { target: NET.hostPeer } : undefined); } catch (e) { } };
  NET.sendHello = m => { try { he.send(m); } catch (e) { } };
  room.onPeerJoin = id => { NET.peers.add(id); NET.status = 'verbunden'; if (NET.host) netBroadcast(); else hello(); NET.onChange(); };
  room.onPeerLeave = id => { NET.peers.delete(id); if (id === NET.hostPeer) { NET.hostPeer = null; NET.status = 'Host getrennt – warte …'; } if (NET.host) markOnline(); NET.onChange(); };
  he.onMessage = (m, info) => {
    const id = info && info.peerId; if (!m) return;
    if (m.deny && !NET.host) { if (m.to === GAME.me) { NET.denied = m.names || []; NET.status = 'nicht zugelassen'; NET.onChange(); } return; } // Spielstand gehört anderen Spielern
    if (m.host && !NET.host) { NET.hostPeer = id; NET.status = 'verbunden'; NET.onChange(); return; }
    if (NET.host && m.pid && GAME.S && GAME.S.phase !== 'lobby' && !GAME.S.players.some(x => x.id === m.pid)) { // laufendes Spiel: freien Platz mit gleichem Namen übernehmen
      const nm = String(m.name || '').trim().toLowerCase(), seat = GAME.S.players.find(x => x.id !== GAME.me && !x.online && x.name.trim().toLowerCase() === nm);
      if (seat) GAME.S = replacePid(GAME.S, seat.id, m.pid);
      else { NET.sendHello({ deny: true, to: m.pid, names: GAME.S.players.map(x => x.name) }); return; } } // Spielstand ist an die Spieler gebunden, mit denen er begonnen wurde
    if (NET.host && m.pid) { PEER_PID[id] = m.pid; act(GAME.S, m.pid, { t: 'join', name: m.name, ch: m.ch }); const p = GAME.S.players.find(x => x.id === m.pid); if (p) { p.online = true; if (m.name) p.name = String(m.name).slice(0, 16); } NET.sendHello({ host: true }); netBroadcast(); }
  };
  ac.onMessage = (m, info) => { if (!NET.host || !m || !m.a) return; const pid = PEER_PID[info.peerId] || m.pid; if (pid !== m.pid) return; act(GAME.S, pid, m.a); GAME.changed(); };
  st.onMessage = (m, info) => { if (NET.host || !m || !m.S) return; NET.hostPeer = info.peerId; if (!GAME.S || m.S.stamp >= (GAME.S.stamp || 0) || m.S.v !== (GAME.S && GAME.S.v)) { GAME.S = m.S; if (typeof noteGuestRoom === 'function') noteGuestRoom(m.S); GAME.render(); } };
  if (!asHost) setTimeout(hello, 400);
  if (asHost) setTimeout(lobbyAnnounce, 300);
  NET.onChange();
}
const PEER_PID = {};
function hello() { NET.sendHello({ pid: GAME.me, name: GAME.name, ch: GAME.ch }); }
function markOnline() { const on = new Set(Object.entries(PEER_PID).filter(([k]) => NET.peers.has(k)).map(([, v]) => v)); GAME.S.players.forEach(p => p.online = p.id === GAME.me || on.has(p.id)); }
function netBroadcast() { if (!NET.room || !NET.host) return; if (Date.now() - (LOBBY.at || 0) > 2500) lobbyAnnounce(); GAME.S.stamp = (GAME.S.stamp || 0) + 1; NET.sendState({ S: GAME.S }); }
function netLeave() { try { NET.room && NET.room.leave(); } catch (e) { } NET.room = null; NET.denied = null; NET.peers.clear(); NET.hostPeer = null; NET.status = 'aus'; setTimeout(lobbyAnnounce, 50); }
// iPhone/Android: nach dem Zurückkehren in die App neu verbinden
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !NET.code) return;
  setTimeout(() => { if (!NET.peers.size) netJoin(NET.code, NET.pw, NET.host); else if (!NET.host) hello(); }, 600);
});

/* ---------- Raumliste: alle Geräte treffen sich in einem gemeinsamen Vorraum.
   Hosts melden dort Code, Namen und Stand ihres Raums (nie das Passwort); Beitreten braucht weiter das Passwort. ---------- */
const LOBBY = { room: null, rooms: {}, send: null, timer: null, last: null, at: 0, on: false };
async function lobbyStart() {
  if (LOBBY.on || !window.Trystero) return; LOBBY.on = true;
  const turn = await turnServers(); const cfg = { appId: 'turmsturm-coop-v1', password: 'ts-vorraum-1' }; if (turn.length) cfg.turnConfig = turn;
  try { LOBBY.room = window.Trystero.joinRoom(cfg, 'ts-vorraum'); } catch (e) { console.warn('Vorraum', e); LOBBY.on = false; return; }
  const an = LOBBY.room.makeAction('ro');
  LOBBY.send = (m, to) => { try { an.send(m, to ? { target: to } : undefined); } catch (e) { } };
  an.onMessage = (m, info) => { if (!m || typeof m.code !== 'string' || m.code.length > 8) return; const id = info && info.peerId;
    if (m.gone) delete LOBBY.rooms[m.code]; else LOBBY.rooms[m.code] = { code: m.code, host: String(m.host || '').slice(0, 16), pl: (Array.isArray(m.pl) ? m.pl : []).slice(0, 6), phase: m.phase, act: m.act, asc: m.asc, peer: id, seen: Date.now() };
    lobbyChanged(); };
  LOBBY.room.onPeerJoin = id => lobbyAnnounce(id);
  LOBBY.room.onPeerLeave = id => { let ch = false; for (const k in LOBBY.rooms) if (LOBBY.rooms[k].peer === id) { delete LOBBY.rooms[k]; ch = true; } if (ch) lobbyChanged(); };
  LOBBY.timer = setInterval(() => { lobbyAnnounce(); const t = Date.now(); let ch = false; for (const k in LOBBY.rooms) if (t - LOBBY.rooms[k].seen > 20000) { delete LOBBY.rooms[k]; ch = true; } if (ch) lobbyChanged(); }, 6000);
  lobbyChanged();
}
function lobbyInfo() { if (!NET.room || !NET.host || GAME.mode !== 'host' || !GAME.S) return null; const S = GAME.S;
  return { code: NET.code, host: GAME.name || 'Host', pl: S.players.map(p => [String(p.name).slice(0, 16), p.ch, p.online ? 1 : 0]), phase: S.phase, act: S.act || 1, asc: S.asc || 0 }; }
function lobbyAnnounce(to) { if (!LOBBY.send) return; const i = lobbyInfo(); LOBBY.at = Date.now();
  if (i) { LOBBY.send(i, to); LOBBY.last = i.code; } else if (LOBBY.last) { LOBBY.send({ code: LOBBY.last, gone: 1 }); LOBBY.last = null; } } // Raum geschlossen: abmelden
function lobbyChanged() { if (typeof liveRoomsRefresh === 'function') liveRoomsRefresh(); }
