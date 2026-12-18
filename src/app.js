/* =====================================================================
   OBERFLÄCHE & STEUERUNG
   ===================================================================== */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

const IN_ARTIFACT = !!window.claude || /claudeusercontent|claude\.ai/.test(location.hostname);
const GAME = {
  S: null, me: LS.get('ts_pid', null), name: LS.get('ts_name', ''), mode: null, // 'solo' | 'host' | 'guest'
  ui: { sel: null, zoom: null, panel: null, deck: false, importMsg: '' },
  dispatch(a) {
    if (this.mode === 'guest') { NET.sendAct({ pid: this.me, a }); this.ui.sel = null; return; }
    act(this.S, this.me, a); this.ui.sel = null; this.changed();
  },
  changed() { if (this.mode !== 'guest') { LS.set('ts_save', { S: this.S, mode: this.mode, code: NET.code, pw: NET.pw }); netBroadcast(); } this.render(); },
  render() { render(); },
};
if (!GAME.me) { GAME.me = 'p' + Math.random().toString(36).slice(2, 10); LS.set('ts_pid', GAME.me); }
NET.onChange = () => render();

/* ---------- Start ---------- */
function newCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function startSolo() { GAME.mode = 'solo'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Ich' }); GAME.changed(); }
function startHost(pw) { GAME.mode = 'host'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Host' }); netJoin(newCode(), pw, true); GAME.changed(); }
function startGuest(code, pw) { GAME.mode = 'guest'; GAME.S = null; netJoin(code.toUpperCase().trim(), pw, false); render(); }
function resume() { const sv = LS.get('ts_save', null); if (!sv) return; GAME.S = sv.S; GAME.mode = sv.mode; if (sv.mode === 'host') netJoin(sv.code, sv.pw, true); render(); }
function leaveGame() { netLeave(); GAME.S = null; GAME.mode = null; NET.code = ''; render(); }

/* ---------- Bausteine ---------- */
function cardHTML(id, opts) {
  opts = opts || {}; const d = CARDS[id] || {};
  const img = IMG[id] || (id.startsWith('48_0') && IMG[{ '48_03': '48_02', '48_04': '48_02', '48_05': '48_02', '48_07': '48_06', '48_08': '48_06', '48_09': '48_06' }[id]]);
  const cls = `card t-${d.t || 'X'} ${opts.cls || ''} ${img ? 'has-img' : ''}`;
  const attrs = Object.entries(opts.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  const cost = opts.cost != null ? opts.cost : d.c;
  if (img) return `<div class="${cls}"${attrs}><img src="${img}" alt="" draggable="false">${opts.cost != null && opts.cost !== d.c ? `<span class="cost mod">${cost}</span>` : ''}</div>`;
  return `<div class="${cls}"${attrs}><div class="ph-top"><span class="cost">${d.unplayable || d.t === 'T' ? '–' : cost}</span><span class="ph-name">${esc(cardTitle(id))}</span></div>
    <div class="ph-type">${TYPE_LABEL[d.t] || ''}${d.rare ? ' · selten' : ''}</div><div class="ph-body">${cardLines(id).map(l => `<div>${esc(l)}</div>`).join('')}</div></div>`;
}
function me() { return GAME.S && GAME.S.players.find(p => p.id === GAME.me); }
function statusBadges(o) { return `${o.block ? `<b class="bd blk">🛡${o.block}</b>` : ''}${o.str ? `<b class="bd">💪${o.str}</b>` : ''}${o.weak ? `<b class="bd">⤵${o.weak}</b>` : ''}${o.vuln ? `<b class="bd">💔${o.vuln}</b>` : ''}`; }
function needsTarget(id) {
  const d = CARDS[id]; const effs = d.t === 'L' ? d.onPlay || [] : d.e || [];
  return effs.some(e => ['dmg', 'hits', 'weak', 'vuln', 'dmgPerSlime'].includes(e.k));
}


/* ---------- Acryl-Würfel auf Brett & Karten ---------- */
const CUBE = k => `img/cube-${k}.png`;
function cubeAt(kind, x, y, size) { return `<img class="cube" src="${CUBE(kind)}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;width:${size}" alt="">`; }
function trackHTML(label, min, max, val, kind) {
  let h = `<div class="trk"><span class="tl">${label}</span><div class="cells">`;
  for (let v = min; v <= max; v++) h += `<span class="cell">${v}${v === Math.min(max, val) ? `<img class="cube in" src="${CUBE(kind)}" alt="">` : ''}</span>`;
  return h + '</div></div>';
}
function boardHTML(p) {
  const b = p.cb, bd = BOARDS[p.ch], img = IMG['B_' + p.ch];
  const pos = (t, v) => { const c = Math.max(t.min, Math.min(t.max, v)); return [t.x0 + (c - t.min) * t.dx, t.y]; };
  if (img && bd) {
    const e = pos(bd.energy, b.energy), k = pos(bd.block, b.block), h = pos(bd.hp, p.hp);
    return `<div class="board" style="aspect-ratio:${bd.ratio}"><img class="bimg" src="${img}" alt="">${cubeAt('energy', e[0], e[1], '9%')}${cubeAt('block', k[0], k[1], '9%')}${p.hp > 0 ? cubeAt('hp', h[0], h[1], '9%') : ''}</div>`;
  }
  const cd = CHARS[p.ch];
  return `<div class="board own">${trackHTML('⚡', 0, 6, b.energy, 'energy')}${trackHTML('🛡', 0, cd.maxBlock, b.block, 'block')}${trackHTML('❤', 1, p.maxHp, p.hp, 'hp')}</div>`;
}
function enemyCubes(e) {
  const t = HPTRACK[e.id];
  if (t && !EN[e.id].hpPP) {
    const [y0, dy, base] = t; let h = '';
    let ones = e.hp;
    if (base === 0 && e.hp >= 10) { h += cubeAt('tens', HPTENS.x, HPTENS.y, '30%'); ones = e.hp - 10; }
    h += cubeAt('enemy', HPTRACK_X, y0 + (ones - base) * dy, '30%');
    return h;
  }
  return '';
}
function hpDial(e) { // eigene HP-Anzeige für Elites/Bosse (Zehner + Einer)
  return `<div class="dial">${trackHTML('10er', 0, 9, Math.floor(e.hp / 10), 'tens')}${trackHTML('1er', 0, 9, e.hp % 10, 'enemy')}</div>`;
}

/* ---------- Bildschirme ---------- */
function render() {
  const el = $('#app'); const S = GAME.S; let h = '';
  if (!S) h = GAME.mode === 'guest' ? viewWaiting() : viewStart();
  else if (S.phase === 'lobby') h = viewLobby();
  else if (S.phase === 'map') h = viewMap();
  else if (S.phase === 'combat') h = viewCombat();
  else if (S.phase === 'reward') h = viewReward();
  else if (S.phase === 'rest') h = viewRest();
  else h = viewEnd();
  el.innerHTML = h + viewOverlay();
}
function topBar(extra) {
  const net = GAME.mode && GAME.mode !== 'solo' ? `<span class="net ${NET.peers.size ? 'on' : ''}">${GAME.mode === 'host' ? 'Host' : 'Gast'} · ${esc(NET.code)} · ${NET.peers.size + 1} online</span>` : '';
  return `<header><span class="logo">Turmsturm</span>${net}${extra || ''}<span class="grow"></span><button data-a="panel" data-v="menu" class="ic">☰</button></header>`;
}
function viewStart() {
  const sv = LS.get('ts_save', null); const nImg = Object.keys(IMG).length;
  const q = new URLSearchParams(location.search); const room = q.get('room') || '';
  return `${topBar()}<main class="start">
  <h1>Turmsturm</h1><p class="sub">Koop-Deckbuilder · Prototyp (1 Held, Akt 1)</p>
  <label>Dein Name<input id="nm" maxlength="16" value="${esc(GAME.name)}" placeholder="Name"></label>
  <button class="big" data-a="solo">Allein spielen</button>
  ${IN_ARTIFACT ? '<p class="hint">Testversion in Claude: nur Allein-Modus mit Platzhaltern. Multiplayer und Bild-Import funktionieren erst in der veröffentlichten Version (GitHub Pages).</p>' : `<div class="box"><b>Gruppe hosten</b><label>Gruppen-Passwort<input id="hpw" type="password" placeholder="für deine Freunde"></label><button data-a="host">Raum erstellen</button></div>
  <div class="box"><b>Beitreten</b><label>Raum-Code<input id="jc" maxlength="5" value="${esc(room)}" placeholder="z. B. K7Q2M" style="text-transform:uppercase"></label><label>Passwort<input id="jpw" type="password"></label><button data-a="join">Beitreten</button></div>`}
  ${sv && sv.S && sv.mode !== 'guest' && sv.S.phase !== 'lobby' ? `<button data-a="resume">Letztes Spiel fortsetzen</button>` : ''}
  <p class="hint">Bilder: ${nImg ? `${nImg} importiert ✓` : 'Platzhalter – im Menü ☰ „Bilder importieren“'}</p></main>`;
}
function viewWaiting() { return `${topBar()}<main class="start"><h2>Verbinde mit Raum ${esc(NET.code)} …</h2><p>${esc(NET.status)}</p><p class="hint">Falsches Passwort = keine Verbindung.</p><button data-a="leave">Abbrechen</button></main>`; }
function viewLobby() {
  const S = GAME.S; const host = GAME.mode !== 'guest';
  const link = `${location.origin}${location.pathname}?room=${NET.code}`;
  return `${topBar()}<main class="lobby"><h2>Gruppe</h2>
  ${GAME.mode !== 'solo' ? `<div class="box">Raum-Code: <b class="code">${esc(NET.code)}</b><br><small>Link (ohne Passwort): <a href="${link}">${esc(link)}</a></small><br><button data-a="copy" data-v="${esc(link)}">Link kopieren</button></div>` : ''}
  <ul class="plist">${S.players.map(p => `<li>${esc(p.name)} <small>· ${CHARS[p.ch].label}</small>${p.id === GAME.me ? ' (du)' : ''}${p.online === false ? ' ⚠ offline' : ''}</li>`).join('')}</ul>
  ${host ? `<button class="big" data-a="start">Aufstieg starten</button>` : '<p>Warte auf den Host …</p>'}
  <button data-a="leave">Verlassen</button></main>`;
}
const NODE = { first: ['🌱', 'Erster Kampf'], enc: ['⚔', 'Kampf'], elite: ['💀', 'Elite'], rest: ['🔥', 'Rast'], boss: ['👑', 'Boss'] };
function viewMap() {
  const S = GAME.S;
  const rows = S.map.map((f, i) => {
    const cur = i === S.floor;
    return `<div class="floor ${i < S.floor ? 'done' : ''} ${cur ? 'cur' : ''}"><span class="fl">${i + 1}</span>${f.opts.map(o => cur ? `<button class="node" data-a="node" data-v="${o}">${NODE[o][0]} ${NODE[o][1]}</button>` : `<span class="node">${NODE[o][0]}</span>`).join('')}</div>`;
  }).reverse().join('');
  return `${topBar()}<main class="map"><div class="party">${partyChips()}</div><h2>Akt 1 · Etage ${S.floor + 1}/${S.map.length}</h2><p class="hint">Jeder darf wählen – erster Tipp zählt.</p>${rows}${deckButton()}</main>`;
}
function partyChips(pickable) {
  return GAME.S.players.map(p => `<span class="chip ${p.id === GAME.me ? 'me' : ''} ${pickable ? 'pick' : ''}" ${pickable ? `data-a="pickp" data-v="${p.id}"` : ''}>${esc(p.name)} ❤${p.hp}/${p.maxHp}${p.cb ? ` ${statusBadges(p.cb)}` : ''} 💰${p.gold}${p.ready ? ' ✓' : ''}${p.online === false ? ' ⚠' : ''}</span>`).join('');
}
function deckButton() { return `<button class="ghost" data-a="deck">📚 Deck ansehen</button>`; }

function viewCombat() {
  const S = GAME.S, cb = S.combat, p = me();
  if (!p || !p.cb) return `${topBar()}<main><p>Zuschauer …</p></main>`;
  const b = p.cb, pr = b.prompt, myRow = S.players.indexOf(p);
  const enemyTile = e => {
    const intent = intentText(currentIntent(S, e));
    const pick = (pr && pr.kind === 'enemy') || (!pr && GAME.ui.sel != null);
    const img = IMG[e.id];
    return `<div class="enemy ${pick ? 'pick' : ''} ${EN[e.id].boss ? 'boss' : ''}" data-a="enemy" data-v="${e.uid}">
      ${img ? `<div class="eimg"><img src="${img}" alt="">${enemyCubes(e)}</div>` : `<div class="eph">${esc(enemyLabel(e.id))}<small>${esc(enemyPassives(e.id).join(' · '))}</small></div>`}
      ${img && EN[e.id].hpPP ? hpDial(e) : ''}
      <div class="ebar"><div class="hp"><i style="width:${Math.round(100 * e.hp / e.maxHp)}%"></i><span>${e.hp}/${e.maxHp}</span></div>${statusBadges(e)}</div>
      <div class="intent">${intent}</div></div>`;
  };
  const alive = aliveEnemies(S);
  const shared = alive.filter(e => e.all);
  const rows = S.players.map((pl, i) => ({ pl, i, list: alive.filter(e => !e.all && e.row === i) })).sort((a, c) => (c.i === myRow) - (a.i === myRow));
  const slimes = b.slimes.map(s => {
    const pick = pr && pr.kind === 'slime' && pr.only.includes(s.uid);
    return `<div class="slime ${pick ? 'pick' : ''}" data-a="slime" data-v="${s.uid}">${IMG[s.id] ? `<img src="${IMG[s.id]}">` : `<div class="sph">${esc(cardTitle(s.id))}</div>`}<div class="lv">${'●'.repeat(s.lv)}${'○'.repeat((CARDS[s.id].maxLv || 3) - s.lv)}${s.str + s.tmp ? ` 💪${s.str + s.tmp}` : ''}</div></div>`;
  }).join('');
  const hand = b.hand.map(u => {
    const id = b.cards[u]; const ok = canPlay(S, p, u); const pickH = pr && (pr.kind === 'hand') && pr.only.includes(u);
    return cardHTML(id, { cls: `${ok ? 'ok' : 'no'} ${GAME.ui.sel === u ? 'sel' : ''} ${pickH ? 'pick' : ''}`, data: { a: 'card', v: u, id }, cost: CARDS[id].unplayable ? null : cardCost(S, p, u) });
  }).join('');
  let banner = '';
  if (pr) {
    if (pr.kind === 'draw') banner = `<div class="prompt">${esc(pr.why)}<div class="choose">${pr.only.map(u => cardHTML(b.cards[u], { data: { a: 'drawpick', v: u } })).join('')}</div></div>`;
    else banner = `<div class="prompt">👉 ${esc(pr.why)}${pr.canStop ? ' <button data-a="stop">Fertig</button>' : ''}</div>`;
  } else if (GAME.ui.sel != null) banner = `<div class="prompt">👉 Ziel antippen <button data-a="unsel">Abbrechen</button></div>`;
  const waiting = p.ready ? `<div class="prompt soft">Warte auf die anderen … (${S.players.filter(x => x.ready).length}/${S.players.length})</div>` : '';
  return `${topBar(`<span class="die">🎲${cb.die}</span><span class="rnd">R${cb.round}</span>`)}<main class="combat">
    <div class="party">${partyChips(pr && pr.kind === 'player')}</div>
    <div class="field">
      ${shared.length ? `<div class="row allrow"><div class="rlab">Alle Reihen</div><div class="elist">${shared.map(enemyTile).join('')}</div></div>` : ''}
      ${rows.map(r => r.list.length || r.i === myRow ? `<div class="row ${r.i === myRow ? 'mine' : 'other'}"><div class="rlab">${r.i === myRow ? 'Deine Reihe' : 'Reihe ' + esc(r.pl.name)}</div><div class="elist">${r.list.map(enemyTile).join('') || '<span class="hint">frei</span>'}</div></div>` : '').join('')}
    </div>
    <div class="slimes">${slimes}</div>
    ${banner}${waiting}
    ${boardHTML(p)}
    <div class="me"><span class="hpbig">❤ ${p.hp}/${p.maxHp}</span><span class="en">⚡${b.energy}</span>${b.block ? `<b class="bd blk">🛡${b.block}</b>` : ''}${b.str ? `<b class="bd">💪${b.str}</b>` : ''}${b.weak ? `<b class="bd">⤵${b.weak}</b>` : ''}${b.vuln ? `<b class="bd">💔${b.vuln}</b>` : ''}
      <span class="piles" data-a="deck">📥${b.draw.length} 📤${b.disc.length} ✖${b.exh.length}</span>${b.powers.length ? `<span class="pw" data-a="powers">✦${b.powers.length}</span>` : ''}
      <button class="end" data-a="end" ${p.ready || pr || b.queue.length ? 'disabled' : ''}>Zug beenden</button></div>
    <div class="hand">${hand || '<span class="hint">Keine Karten</span>'}</div>
  </main>`;
}
function viewReward() {
  const p = me(); const S = GAME.S;
  if (!p || !p.reward) return `${topBar()}<main><div class="party">${partyChips()}</div><h2>Warte auf die anderen …</h2></main>`;
  const r = p.reward;
  return `${topBar()}<main class="reward"><h2>Belohnung</h2><p>${r.gold ? `+${r.gold} 💰 · ` : ''}${r.pot ? 'Trank (folgt in späterer Version) · ' : ''}${r.relic ? 'Relikt → hier vorerst seltene Karte' : ''}</p>
  ${r.cards.length ? `<h3>Wähle eine Karte</h3><div class="choose">${r.cards.map(id => cardHTML(id, { data: { a: 'take', v: id } })).join('')}</div><button data-a="skip" data-v="cards">Überspringen</button>` : ''}
  ${r.rare ? `<h3>Seltene Karte</h3><div class="choose">${r.rare.map(id => cardHTML(id, { data: { a: 'take', v: id } })).join('')}</div><button data-a="skip" data-v="rare">Überspringen</button>` : ''}
  <p class="hint">Tippe lange auf eine Karte zum Vergrößern.</p></main>`;
}
function viewRest() {
  const p = me();
  if (!p || p.ready) return `${topBar()}<main><div class="party">${partyChips()}</div><h2>Rast · Warte auf die anderen …</h2></main>`;
  const ups = [...new Set(p.deck.filter(id => CARDS[id].up))];
  return `${topBar()}<main class="rest"><h2>🔥 Rast</h2><button class="big" data-a="heal">Ausruhen: +3 ❤ (${p.hp}/${p.maxHp})</button>
  <h3>… oder eine Karte verbessern</h3><div class="ups">${ups.map(id => `<div class="up" data-a="upg" data-v="${id}">${cardHTML(id)}<span>→</span>${cardHTML(CARDS[id].up)}</div>`).join('')}</div></main>`;
}
function viewEnd() {
  const S = GAME.S; const win = S.phase === 'win';
  return `${topBar()}<main class="start"><h1>${win ? '🏆 Akt 1 geschafft!' : '💀 Gefallen'}</h1><p>Etage ${S.floor}/${S.map.length}</p><div class="party">${partyChips()}</div>
  ${GAME.mode !== 'guest' ? '<button class="big" data-a="again">Neue Runde</button>' : ''}<button data-a="leave">Hauptmenü</button></main>`;
}
function viewOverlay() {
  const u = GAME.ui;
  if (u.zoom) return `<div class="ov" data-a="close">${u.zoom.startsWith('E:') ? enemyZoom(u.zoom.slice(2)) : cardHTML(u.zoom, { cls: 'zoom' })}<p class="hint">${u.zoom.startsWith('E:') ? '' : esc(cardLines(u.zoom).join(' · '))}</p></div>`;
  if (u.deck) {
    const p = me(); if (!p) return '';
    const list = p.cb ? Object.values(p.cb.cards) : p.deck;
    return `<div class="ov scroll" data-a="close"><h3>Dein Deck (${p.deck.length})</h3><div class="choose">${p.deck.map(id => cardHTML(id)).join('')}</div>${p.cb && p.cb.powers.length ? `<h3>Aktive Kräfte</h3><div class="choose">${p.cb.powers.map(id => cardHTML(id)).join('')}</div>` : ''}</div>`;
  }
  if (u.panel === 'menu') {
    const cfg = importCfg(); const net = LS.get('ts_net', {});
    return `<div class="ov scroll"><div class="panel"><h3>Menü</h3>
    <h4>Bilder aus dem TTS-Mod</h4><p class="hint">Lädt die Kartenbilder direkt von Steam auf dein Gerät (ca. 55 MB Download, WLAN empfohlen). Die App selbst enthält keine Bilder.</p>
    ${IN_ARTIFACT ? '<p class="hint">Hier nicht verfügbar (Testversion in Claude).</p>' : ''}<button data-a="import" ${IN_ARTIFACT ? 'disabled' : ''}>Bilder importieren</button> <label class="file">Mod-Datei wählen<input type="file" id="modfile" accept=".bson,.json"></label> <button data-a="clearimg">Bilder löschen</button>
    <p class="status">${esc(u.importMsg || (Object.keys(IMG).length ? Object.keys(IMG).length + ' Bilder gespeichert' : 'Keine Bilder – Platzhalter aktiv'))}</p>
    <h4>Erweitert</h4><label>Steam-Worker-URL (optional)<input id="cfgworker" value="${esc(cfg.worker || '')}" placeholder="https://…workers.dev"></label>
    <label>TURN-API-URL (optional)<input id="cfgturn" value="${esc(net.api || '')}" placeholder="https://…/turn"></label><button data-a="savecfg">Speichern</button>
    ${GAME.S ? '<h4>Spiel</h4><button data-a="leave">Spiel verlassen</button>' : ''}
    <p><button data-a="close">Schließen</button></p></div></div>`;
  }
  return '';
}
function enemyZoom(id) { return `<div class="ezoom">${IMG[id] ? `<img src="${IMG[id]}">` : ''}<h3>${esc(enemyLabel(id))}</h3><p>${esc(enemyPassives(id).join(' · '))}</p></div>`; }

/* ---------- Eingaben ---------- */
let pressTimer = null, longPressed = false;
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card,.enemy'); longPressed = false; clearTimeout(pressTimer);
  if (!c) return;
  pressTimer = setTimeout(() => { longPressed = true; const id = c.dataset.id || (c.classList.contains('enemy') ? 'E:' + aliveEnemies(GAME.S).find(x => String(x.uid) === c.dataset.v).id : null); if (id) { GAME.ui.zoom = id; render(); } }, 480);
});
['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, ev => { if (t !== 'pointermove' || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 6) clearTimeout(pressTimer); }));
document.addEventListener('contextmenu', e => { if (e.target.closest('.card,.enemy')) e.preventDefault(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'modfile' && e.target.files[0]) { const buf = await e.target.files[0].arrayBuffer(); doImport(buf); }
});
document.addEventListener('click', e => {
  if (longPressed) { longPressed = false; return; }
  const t = e.target.closest('[data-a]'); if (!t) return;
  const a = t.dataset.a, v = t.dataset.v, S = GAME.S, p = me(), u = GAME.ui;
  const num = x => (isNaN(+x) ? x : +x);
  switch (a) {
    case 'solo': saveName(); startSolo(); break;
    case 'host': { saveName(); const pw = $('#hpw').value.trim(); if (pw.length < 4) return alert('Bitte ein Passwort mit mind. 4 Zeichen wählen.'); startHost(pw); break; }
    case 'join': { saveName(); const c = $('#jc').value.trim(), pw = $('#jpw').value.trim(); if (c.length !== 5) return alert('Code hat 5 Zeichen.'); startGuest(c, pw); break; }
    case 'resume': resume(); break;
    case 'leave': u.panel = null; leaveGame(); break;
    case 'copy': navigator.clipboard && navigator.clipboard.writeText(v); t.textContent = 'Kopiert ✓'; break;
    case 'start': GAME.dispatch({ t: 'start' }); break;
    case 'node': GAME.dispatch({ t: 'node', node: v }); break;
    case 'card': {
      const uid = +v; const b = p.cb;
      if (b.prompt && b.prompt.kind === 'hand') { if (b.prompt.only.includes(uid)) GAME.dispatch({ t: 'answer', v: uid }); return; }
      if (u.sel === uid) { u.sel = null; render(); return; }
      if (!canPlay(S, p, uid)) { u.zoom = b.cards[uid]; render(); return; }
      if (needsTarget(b.cards[uid]) && aliveEnemies(S).length > 1) { u.sel = uid; render(); return; }
      GAME.dispatch({ t: 'play', u: uid, target: null }); break;
    }
    case 'enemy': {
      const uid = +v; const b = p && p.cb; if (!b) return;
      if (b.prompt && b.prompt.kind === 'enemy') GAME.dispatch({ t: 'answer', v: uid });
      else if (u.sel != null) GAME.dispatch({ t: 'play', u: u.sel, target: uid });
      break;
    }
    case 'slime': if (p.cb.prompt && p.cb.prompt.kind === 'slime') GAME.dispatch({ t: 'answer', v: +v }); else { u.zoom = p.cb.slimes.find(s => s.uid === +v).id; render(); } break;
    case 'drawpick': GAME.dispatch({ t: 'answer', v: +v }); break;
    case 'pickp': if (p.cb && p.cb.prompt && p.cb.prompt.kind === 'player') GAME.dispatch({ t: 'answer', v }); break;
    case 'stop': GAME.dispatch({ t: 'answer', v: 'stop' }); break;
    case 'unsel': u.sel = null; render(); break;
    case 'end': GAME.dispatch({ t: 'end' }); break;
    case 'take': GAME.dispatch({ t: 'take', id: v }); break;
    case 'skip': GAME.dispatch({ t: 'skip', what: v }); break;
    case 'heal': GAME.dispatch({ t: 'heal' }); break;
    case 'upg': GAME.dispatch({ t: 'upgrade', id: v }); break;
    case 'again': GAME.dispatch({ t: 'again' }); break;
    case 'deck': u.deck = true; render(); break;
    case 'powers': u.deck = true; render(); break;
    case 'panel': u.panel = v; render(); break;
    case 'close': if (e.target.closest('.panel') && e.target !== t) return; u.zoom = null; u.deck = false; u.panel = null; render(); break;
    case 'import': doImport(); break;
    case 'clearimg': clearImages().then(() => { u.importMsg = 'Bilder gelöscht'; render(); }); break;
    case 'savecfg': { const c = importCfg(); c.worker = $('#cfgworker').value.trim(); localStorage.setItem(IMPORT_CFG_KEY, JSON.stringify(c)); const n = LS.get('ts_net', {}); n.api = $('#cfgturn').value.trim(); LS.set('ts_net', n); u.importMsg = 'Gespeichert'; render(); break; }
  }
});
function saveName() { const el = $('#nm'); if (el) { GAME.name = el.value.trim().slice(0, 16); LS.set('ts_name', GAME.name); } }
async function doImport(buf) {
  const u = GAME.ui; const st = m => { u.importMsg = m; if (u.panel === 'menu') { const s = document.querySelector('.panel .status'); if (s) s.textContent = m; } };
  try { await runImport(st, buf); } catch (e) { st('Fehler: ' + e.message); console.error(e); }
  render();
}

/* ---------- Start ---------- */
loadStoredImages().then(render);
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
