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
  NET.onChange();
}
const PEER_PID = {};
function hello() { NET.sendHello({ pid: GAME.me, name: GAME.name, ch: GAME.ch }); }
function markOnline() { const on = new Set(Object.entries(PEER_PID).filter(([k]) => NET.peers.has(k)).map(([, v]) => v)); GAME.S.players.forEach(p => p.online = p.id === GAME.me || on.has(p.id)); }
function netBroadcast() { if (!NET.room || !NET.host) return; GAME.S.stamp = (GAME.S.stamp || 0) + 1; NET.sendState({ S: GAME.S }); }
function netLeave() { try { NET.room && NET.room.leave(); } catch (e) { } NET.room = null; NET.denied = null; NET.peers.clear(); NET.hostPeer = null; NET.status = 'aus'; }
// iPhone/Android: nach dem Zurückkehren in die App neu verbinden
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !NET.code) return;
  setTimeout(() => { if (!NET.peers.size) netJoin(NET.code, NET.pw, NET.host); else if (!NET.host) hello(); }, 600);
});
