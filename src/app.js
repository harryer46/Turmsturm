/* =====================================================================
   OBERFLÄCHE & STEUERUNG
   ===================================================================== */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

const IN_ARTIFACT = !!window.claude || /claudeusercontent|claude\.ai/.test(location.hostname);
const GAME = {
  S: null, me: LS.get('ts_pid', null), name: LS.get('ts_name', ''), ch: LS.get('ts_ch', 'SB'), mode: null, // 'solo' | 'host' | 'guest'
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
function startSolo() { GAME.mode = 'solo'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Ich', ch: GAME.ch }); GAME.changed(); }
function startHost(pw) { GAME.mode = 'host'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Host', ch: GAME.ch }); netJoin(newCode(), pw, true); GAME.changed(); }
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
function tok(key, fallback, n) { const im = IMG['T_' + key]; return `<b class="bd tk">${im ? `<img src="${im}">` : fallback}${n}</b>`; }
function statusBadges(o) { return `${o.block ? tok('block', '🛡', o.block) : ''}${o.str ? tok('str', '💪', o.str) : ''}${o.weak ? tok('weak', '⤵', o.weak) : ''}${o.vuln ? tok('vuln', '💔', o.vuln) : ''}${o.poison ? tok('poison', '☠', o.poison) : ''}`; }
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
  else if (S.phase === 'tasks') h = viewTasks();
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
  <h1>Turmsturm</h1><p class="sub">Koop-Deckbuilder · Prototyp (Akt 1)</p>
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
  <ul class="plist">${S.players.map(p => `<li><span class="hdot" style="background:${CHARS[p.ch].color}"></span>${esc(p.name)} <small>· ${CHARS[p.ch].label}</small>${p.id === GAME.me ? ' (du)' : ''}${p.online === false ? ' ⚠ offline' : ''}</li>`).join('')}</ul>
  ${heroPicker(S)}
  <div class="box"><b>Ascension ${S.asc}</b><small>${esc(ASC_TEXT[S.asc])}${S.asc > 1 ? ' (+ alle darunter)' : ''}</small>${host ? `<input type="range" min="0" max="13" value="${S.asc}" data-a="asc" id="ascr">` : ''}</div>
  ${host ? `<button class="big" data-a="start">Aufstieg starten</button>` : '<p>Warte auf den Host …</p>'}
  <button data-a="leave">Verlassen</button></main>`;
}
const HERO_LIST = [
  { ch: 'SB' }, { ch: 'IC' },
  { ch: 'SI', label: 'Giftklinge', blurb: 'Gift, Wurfmesser, Abwerfen' }, { ch: 'DE', label: 'Automat', blurb: 'Kugeln: Blitz, Frost, Dunkel' },
  { ch: 'WA', label: 'Seherin', blurb: 'Haltungen Ruhe/Zorn, Wunder' }, { ch: 'HG', label: 'Geisterflamme', blurb: 'Hitzerad, Geisterflammen' },
  { ch: 'GU', label: 'Wächter-Golem', blurb: 'Angriffs-/Verteidigungsmodus' }, { ch: 'HE', label: 'Revolverheld', blurb: 'Kammer laden, Schnellfeuer' },
];
function heroPicker(S) {
  const me = S.players.find(p => p.id === GAME.me); if (!me) return '';
  const taken = {}; S.players.forEach(p => { if (p.id !== GAME.me) taken[p.ch] = p.name; });
  return `<div class="box"><b>Held wählen</b><div class="heroes">${HERO_LIST.map(h => {
    const cd = CHARS[h.ch], ok = !!cd, sel = me.ch === h.ch, img = IMG['B_' + h.ch];
    const label = cd ? cd.label : h.label, blurb = cd ? (cd.blurb || `${cd.hp} LP`) : h.blurb;
    return `<button class="hero ${sel ? 'sel' : ''}" ${ok ? `data-a="hero" data-v="${h.ch}"` : 'disabled'} style="--hc:${cd ? cd.color : '#666'}">
      ${img ? `<img src="${img}" alt="">` : `<span class="hph">${esc(label[0])}</span>`}
      <b>${esc(label)}</b><small>${esc(blurb)}</small>${ok ? '' : '<em>in Arbeit</em>'}${taken[h.ch] ? `<em>auch: ${esc(taken[h.ch])}</em>` : ''}</button>`; }).join('')}</div></div>`;
}
const NODE = { enc: ['⚔', 'Kampf'], elite: ['💀', 'Elite'], rest: ['🔥', 'Rast'], boss: ['👑', 'Boss'], event: ['❓', 'Ereignis'], shop: ['💰', 'Händler'], treasure: ['🎁', 'Schatz'] };
function viewMap() {
  const S = GAME.S, m = S.mapA, nx = mapNext(S);
  const W = 100, rowsN = m.floors + 1;
  const px = n => n.type === 'boss' ? 50 : 10 + n.c * 20, py = n => 100 - (n.f + 0.5) / rowsN * 100;
  const lines = m.nodes.flatMap(n => n.next.map(id => { const t = m.nodes.find(x => x.id === id); return `<line x1="${px(n)}" y1="${py(n)}" x2="${px(t)}" y2="${py(t)}" class="${n.id === m.pos || (!m.pos && false) ? 'hot' : ''}"/>`; })).join('');
  const nodes = m.nodes.map(n => {
    const can = nx.includes(n.id), cur = n.id === m.pos;
    const tok = IMG['MT_' + n.type];
    return `<button class="mnode ${can ? 'can' : ''} ${cur ? 'cur' : ''} ${n.burning ? 'burn' : ''} t-${n.type}" style="left:${px(n)}%;top:${py(n)}%" ${can ? `data-a="node" data-v="${n.id}"` : 'disabled'} title="${NODE[n.type][1]}">${tok ? `<img src="${tok}">` : NODE[n.type][0]}${cur ? '<img class="pawn" src="img/cube-energy.png">' : ''}</button>`;
  }).join('');
  const keys = S.keys || {};
  return `${topBar()}<main class="map"><div class="party">${partyChips()}</div>
  <div class="mapinfo"><b>Akt ${S.act}</b> · A${S.asc} · Schlüssel: ${keys.ruby ? '🔴' : '⚪'}${keys.sapphire ? '🔵' : '⚪'}${keys.emerald ? '🟢' : '⚪'}</div>
  <div class="mapwrap"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
  <p class="hint">Leuchtende Räume sind erreichbar – jeder darf wählen, erster Tipp zählt. 🔥-Rand = brennende Elite (Smaragd-Schlüssel).</p>
  ${myItems()}${deckButton()}</main>`;
}
function myItems() {
  const p = me(); if (!p || !p.relics) return '';
  const rel = p.relics.map(r => relicHTML(r.id)).join('');
  const pot = (p.potions || []).map((id, i) => potionHTML(id, `data-a="potout" data-v="${i}"`)).join('');
  return `<div class="items">${rel}${pot}</div>`;
}
function relicHTML(id, attrs, cls) {
  const img = IMG[id]; return `<span class="relic ${cls || ''}" ${attrs || ''} data-id="${id}">${img ? `<img src="${img}">` : `<b>R</b><small>${esc(relicText(id))}</small>`}</span>`;
}
function potionHTML(id, attrs, cls) {
  const img = IMG[id]; return `<span class="potion ${cls || ''}" ${attrs || ''} data-id="${id}">${img ? `<img src="${img}">` : `<b>T</b><small>${esc(potionText(id))}</small>`}</span>`;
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
    if (pr.kind === 'choice') banner = `<div class="prompt">👉 ${esc(pr.why)}<div class="choices">${pr.opts.map((o, i) => `<button data-a="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div></div>`;
    else if (pr.kind === 'die') banner = `<div class="prompt">👉 ${esc(pr.why)}<div class="choices">${[1, 2, 3, 4, 5, 6].map(i => `<button data-a="ans" data-v="${i}">🎲${i}</button>`).join('')}</div></div>`;
    else if (pr.kind === 'draw') banner = `<div class="prompt">${esc(pr.why)}<div class="choose">${pr.only.map(u => cardHTML(b.cards[u], { data: { a: 'drawpick', v: u } })).join('')}</div></div>`;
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
    <div class="items">${(p.relics || []).map(r => { const can = relicUsable(S, p, r); return relicHTML(r.id, can ? `data-a="userelic" data-v="${r.id}"` : '', can ? 'pick' : (RELICS[r.id].once && r.used ? 'used' : '')); }).join('')}${(p.potions || []).map((id, i) => potionHTML(id, POTIONS[id].a ? `data-a="usepot" data-v="${i}"` : '')).join('')}</div>
    ${boardHTML(p)}
    <div class="me"><span class="hpbig">❤ ${p.hp}/${p.maxHp}</span><span class="en">⚡${b.energy}</span>${b.block ? `<b class="bd blk">🛡${b.block}</b>` : ''}${b.str ? `<b class="bd">💪${b.str}</b>` : ''}${b.weak ? `<b class="bd">⤵${b.weak}</b>` : ''}${b.vuln ? `<b class="bd">💔${b.vuln}</b>` : ''}
      <span class="piles" data-a="deck">📥${b.draw.length} 📤${b.disc.length} ✖${b.exh.length}</span>${b.powers.length ? `<span class="pw" data-a="powers">✦${b.powers.length}</span>` : ''}
      <button class="end" data-a="end" ${p.ready || pr || b.queue.length ? 'disabled' : ''}>Zug beenden</button></div>
    <div class="hand">${hand || '<span class="hint">Keine Karten</span>'}</div>
  </main>`;
}
function viewTasks() {
  const S = GAME.S, p = me();
  if (!p || !p.tasks.length) return `${topBar()}<main><div class="party">${partyChips()}</div><h2>Warte auf die anderen …</h2>${S.players.map(x => `<div class="hint">${esc(x.name)}: ${x.tasks.length ? x.tasks.length + ' offen' : 'fertig ✓'}</div>`).join('')}${myItems()}</main>`;
  const t = p.tasks[0]; let h = '';
  const deckList = (filter, why) => `<div class="choose">${p.deck.map((id, j) => { const ok = (!filter || CARDS[id].t === filter) && (why !== 'upgrade' || CARDS[id].up) && !CARDS[id].noRemove; return ok ? cardHTML(id, { data: { a: 'deckpick', v: j, id } }) : ''; }).join('')}</div>`;
  switch (t.k) {
    case 'option': {
      const src = t.src && (IMG[t.src] ? `<img class="evimg" src="${IMG[t.src]}">` : '');
      h = `<h2>${esc(t.title)}</h2>${src}<div class="opts">${t.opts.map((o, i) => { const taken = t.diff && S.eventTaken && S.eventTaken[i]; return `<button class="opt" data-a="opt" data-v="${i}" ${taken ? 'disabled' : ''}>${o.length ? esc(o.map(oocText).join(' · ')) : 'Nichts tun'}${taken ? ' (vergeben)' : ''}</button>`; }).join('')}</div>${t.diff ? '<p class="hint">Jeder Spieler wählt eine andere Option.</p>' : ''}`;
      break;
    }
    case 'pickCard': h = `<h2>${esc(t.title || 'Karte wählen')}</h2><div class="choose">${t.opts.map(id => cardHTML(id, { data: { a: 'take', v: id } })).join('')}</div><button data-a="skip">Überspringen</button>`; break;
    case 'pickRelic': h = `<h2>${t.treasure ? '🎁 Schatz' : 'Relikt'}</h2><div class="choose">${t.opts.map(id => relicHTML(id, `data-a="take" data-v="${id}"`, 'big')).join('')}</div><button data-a="skip">Nicht nehmen${t.treasure ? ' (Saphir-Schlüssel, wenn alle verzichten)' : ''}</button>`; break;
    case 'pickPotion': h = `<h2>Trank</h2><div class="choose">${t.opts.map(id => potionHTML(id, '', 'big')).join('')}</div><button class="big" data-a="take">Nehmen</button> <button data-a="skip">Überspringen</button>`; break;
    case 'potionFull': h = `<h2>Kein Platz für den Trank</h2><div class="choose">${potionHTML(t.id, '', 'big')}</div><p>Gegen welchen tauschen?</p><div class="choose">${p.potions.map((id, i) => potionHTML(id, `data-a="swap" data-v="${i}"`, 'big')).join('')}</div><button data-a="skip">Verwerfen</button>`; break;
    case 'pickBossRelic': h = `<h2>👑 Boss-Relikt</h2><div class="choose">${S.bossOffer.map(id => relicHTML(id, `data-a="take" data-v="${id}"`, 'big')).join('')}</div><button data-a="skip">Keins</button>`; break;
    case 'pickDeck': h = `<h2>${esc(t.title)}</h2>${deckList(t.filter, t.why)}<button data-a="skip">Überspringen</button>`; break;
    case 'rest': h = `<h2>🔥 Rast</h2><button class="big" data-a="heal" ${relicPas(p, 'noRest') ? 'disabled' : ''}>Ausruhen: +${3 + relicPas(p, 'restHeal')} ❤ (${p.hp}/${p.maxHp})</button><button data-a="smith" ${relicPas(p, 'noSmith') ? 'disabled' : ''}>Schmieden: Karte verbessern</button><button data-a="nothing">Nichts tun (Rubin-Schlüssel, wenn alle verzichten)</button>`; break;
    case 'shop': {
      const S2 = S.shop, rem = S.asc >= 8 ? REMOVE_PRICE_A8 : REMOVE_PRICE;
      h = `<h2>💰 Händler · ${p.gold} Gold</h2>
      <h3>Karten</h3><div class="choose">${t.cards.map(id => `<div class="buy">${cardHTML(id, { data: { a: 'buycard', v: id } })}<span>${CARDS[id].rare ? SHOP_RARE_PRICE : SHOP_CARD_PRICE}💰</span></div>`).join('')}${t.col.map(id => `<div class="buy">${cardHTML(id, { data: { a: 'buycard', v: id } })}<span>${SHOP_COLORLESS_PRICE}💰</span></div>`).join('')}</div>
      <h3>Relikte</h3><div class="choose">${S2.relics.map((id, i) => id ? `<div class="buy">${relicHTML(id, `data-a="buyrelic" data-v="${id}"`, 'big')}<span>${relicPrice(S, i, id)}💰</span></div>` : '').join('')}</div>
      <h3>Tränke</h3><div class="choose">${S2.potions.map(id => id ? `<div class="buy">${potionHTML(id, `data-a="buypot" data-v="${id}"`, 'big')}<span>${POTIONS[id].p}💰</span></div>` : '').join('')}</div>
      <h3>Karte entfernen (${rem}💰)${t.removed ? ' – erledigt' : ''}</h3>${t.removed ? '' : `<details><summary>Deck öffnen</summary><div class="choose">${p.deck.map((id, j) => CARDS[id].noRemove ? '' : cardHTML(id, { data: { a: 'shopremove', v: j, id } })).join('')}</div></details>`}
      <button class="big" data-a="leave">Weiter</button><p class="hint">Preise für Karten/Entfernen sind vorläufig geschätzt.</p>`;
      break;
    }
    default: h = `<button data-a="skip">Weiter</button>`;
  }
  return `${topBar()}<main class="tasks"><div class="party">${partyChips()}</div>${h}${myItems()}</main>`;
}
function viewEnd() {
  const S = GAME.S; const win = S.phase === 'win';
  return `${topBar()}<main class="start"><h1>${win ? '🏆 Akt 1 geschafft!' : '💀 Gefallen'}</h1><p>Räume: ${S.roomCount || 0} · Ascension ${S.asc}</p><div class="party">${partyChips()}</div>
  ${GAME.mode !== 'guest' ? '<button class="big" data-a="again">Neue Runde</button>' : ''}<button data-a="leave">Hauptmenü</button></main>`;
}
function viewOverlay() {
  const u = GAME.ui;
  if (u.zoom) {
    const z = u.zoom, k = z.slice(0, 2), id = z.slice(2);
    if (k === 'R:' || k === 'P:') return `<div class="ov" data-a="close">${IMG[id] ? `<img class="zoomimg" src="${IMG[id]}">` : ''}<p>${esc(k === 'R:' ? relicText(id) : potionText(id))}</p></div>`;
    return `<div class="ov" data-a="close">${k === 'E:' ? enemyZoom(id) : cardHTML(z, { cls: 'zoom' })}<p class="hint">${k === 'E:' ? '' : esc(cardLines(z).join(' · '))}</p></div>`;
  }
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
  const c = e.target.closest('.card,.enemy,.relic,.potion'); longPressed = false; clearTimeout(pressTimer);
  if (!c) return;
  pressTimer = setTimeout(() => { longPressed = true; const id = (c.classList.contains('relic') ? 'R:' + c.dataset.id : c.classList.contains('potion') ? 'P:' + c.dataset.id : null) || c.dataset.id || (c.classList.contains('enemy') ? 'E:' + aliveEnemies(GAME.S).find(x => String(x.uid) === c.dataset.v).id : null); if (id) { GAME.ui.zoom = id; render(); } }, 480);
});
['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, ev => { if (t !== 'pointermove' || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 6) clearTimeout(pressTimer); }));
document.addEventListener('contextmenu', e => { if (e.target.closest('.card,.enemy')) e.preventDefault(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'ascr') { GAME.dispatch({ t: 'asc', v: +e.target.value }); return; }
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
    case 'copy': navigator.clipboard && navigator.clipboard.writeText(v); t.textContent = 'Kopiert ✓'; break;
    case 'start': GAME.dispatch({ t: 'start' }); break;
    case 'node': GAME.dispatch({ t: 'node', id: v }); break;
    case 'opt': GAME.dispatch({ t: 'opt', i: +v }); break;
    case 'deckpick': GAME.dispatch({ t: 'deck', j: +v }); break;
    case 'swap': GAME.dispatch({ t: 'swap', i: +v }); break;
    case 'smith': GAME.dispatch({ t: 'smith' }); break;
    case 'nothing': GAME.dispatch({ t: 'nothing' }); break;
    case 'leave': if (S && S.phase === 'tasks') GAME.dispatch({ t: 'leave' }); else { u.panel = null; leaveGame(); } break;
    case 'buycard': GAME.dispatch({ t: 'buyCard', id: v }); break;
    case 'buyrelic': GAME.dispatch({ t: 'buyRelic', id: v }); break;
    case 'buypot': GAME.dispatch({ t: 'buyPotion', id: v }); break;
    case 'shopremove': GAME.dispatch({ t: 'remove', j: +v }); break;
    case 'userelic': GAME.dispatch({ t: 'relic', id: v }); break;
    case 'usepot': GAME.dispatch({ t: 'potion', i: +v }); break;
    case 'potout': { const id = p.potions[+v]; if (POTIONS[id].outOfCombat) GAME.dispatch({ t: 'potionOut', i: +v }); else { u.zoom = 'P:' + id; render(); } break; }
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
    case 'ans': GAME.dispatch({ t: 'answer', v: +v }); break;
    case 'hero': GAME.ch = v; LS.set('ts_ch', v); GAME.dispatch({ t: 'char', v }); break;
    case 'pickp': if (p.cb && p.cb.prompt && p.cb.prompt.kind === 'player') GAME.dispatch({ t: 'answer', v }); break;
    case 'stop': GAME.dispatch({ t: 'answer', v: 'stop' }); break;
    case 'unsel': u.sel = null; render(); break;
    case 'end': GAME.dispatch({ t: 'end' }); break;
    case 'take': GAME.dispatch({ t: 'take', id: v }); break;
    case 'skip': GAME.dispatch({ t: 'skip' }); break;
    case 'heal': GAME.dispatch({ t: 'heal' }); break;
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
