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
    REPORT.acts.push({ t: Date.now(), ph: this.S && this.S.phase, a }); if (REPORT.acts.length > 80) REPORT.acts.shift(); // für Fehlerberichte
    if (this.S && this.S.phase === 'combat') FX.cbActed = true; // ab der ersten Aktion im Kampf: Schiebegeräusche
    if (this.mode === 'guest') { NET.sendAct({ pid: this.me, a }); this.ui.sel = null; return; }
    act(this.S, this.me, a); this.ui.sel = null; this.changed();
  },
  changed() { if (this.mode !== 'guest') { if (this.S && this.S.phase !== 'lobby') putSave({ S: this.S, mode: this.mode, code: NET.code, pw: NET.pw, at: Date.now() }); netBroadcast(); } this.render(); }, // Autosave nach jeder Aktion
  render() { render(); },
};
if (!GAME.me) { GAME.me = 'p' + Math.random().toString(36).slice(2, 10); LS.set('ts_pid', GAME.me); }
NET.onChange = () => render();

/* ---------- Start ---------- */
const FX = { prev: null, reduce: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches };
const CAR = { i: null, i0: 0, key: null };
function newCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function startSolo() { GAME.mode = 'solo'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); GAME.S.runId = newCode() + Date.now().toString(36); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Ich', ch: GAME.ch }); GAME.changed(); }
function startHost(pw) { GAME.mode = 'host'; GAME.S = newGame((Math.random() * 2 ** 31) | 0); GAME.S.runId = newCode() + Date.now().toString(36); act(GAME.S, GAME.me, { t: 'join', name: GAME.name || 'Host', ch: GAME.ch }); netJoin(newCode(), pw, true); GAME.changed(); }
function startGuest(code, pw) { GAME.mode = 'guest'; GAME.S = null; netJoin(code.toUpperCase().trim(), pw, false); render(); }
/* ---------- Fehlerbericht ---------- */
const APP_VERSION = 'v65';
const REPORT = { acts: [], errs: [] };
document.addEventListener('input', e => { if (e.target && e.target.id === 'reptext') GAME.ui.repText = e.target.value; }); // Text bleibt beim Neuzeichnen erhalten
window.addEventListener('error', e => { REPORT.errs.push({ t: Date.now(), msg: String(e.message), at: (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno, stack: e.error && String(e.error.stack || '').slice(0, 800) }); if (REPORT.errs.length > 30) REPORT.errs.shift(); });
window.addEventListener('unhandledrejection', e => { REPORT.errs.push({ t: Date.now(), msg: 'Promise: ' + String(e.reason && (e.reason.message || e.reason)), stack: e.reason && String(e.reason.stack || '').slice(0, 800) }); if (REPORT.errs.length > 30) REPORT.errs.shift(); });
function buildReport() {
  const S = GAME.S, t = (document.getElementById('reptext') || {}).value || GAME.ui.repText || ''; GAME.ui.repText = t;
  return { app: 'turmsturm', kind: 'report', v: 1, ver: APP_VERSION, at: new Date().toISOString(), text: t, mode: GAME.mode, me: GAME.me,
    device: { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, imgs: Object.keys(IMG).length },
    summary: S ? { phase: S.phase, act: S.act, floor: S.floor, asc: S.asc, players: S.players.map(p => ({ name: p.name, ch: p.ch, hp: p.hp, gold: p.gold })) } : null,
    errs: REPORT.errs, acts: REPORT.acts.slice(-60), log: S && S.log ? S.log.slice() : [], S }; // S: Spielstand (lässt sich auch als Spielstand laden)
}
async function packSave(S) { // Spielstand komprimiert (deflate-raw, base64url) – passt meist ins Ticket
  if (!S || typeof CompressionStream === 'undefined') return null;
  try { const raw = new TextEncoder().encode(JSON.stringify(Object.assign({}, S, { ev: [], log: [] })));
    const buf = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return null; }
}
function openExternal(url) { // im Standardbrowser öffnen – auch aus eingebetteten Browsern (z. B. in einer App) heraus
  if (/Android/i.test(navigator.userAgent)) {
    let gone = false; const vis = () => { if (document.hidden) gone = true; }; document.addEventListener('visibilitychange', vis);
    location.href = 'intent://' + url.replace(/^https:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
    setTimeout(() => { document.removeEventListener('visibilitychange', vis); if (!gone && !document.hidden) window.open(url, '_blank', 'noopener'); }, 1500); // Übergabe nicht geklappt → normal öffnen
    return; }
  window.open(url, '_blank', 'noopener');
}
async function githubReport() {
  const r = buildReport(), s = r.summary || {}; GAME.ui.repBusy = true; render();
  const head = `**Was ist passiert?**\n${r.text || '(keine Beschreibung)'}\n\n**Version:** ${r.ver} · **Phase:** ${s.phase || '-'} · Akt ${s.act || '-'} · Etage ${s.floor || '-'}${s.asc ? ' · A' + s.asc : ''}\n**Helden:** ${(s.players || []).map(p => p.name + ' (' + p.ch + ', ' + p.hp + ' LP)').join(', ')}\n**Gerät:** ${r.device.w}×${r.device.h} · ${r.device.ua}\n\n`;
  const logL = r.log.slice(-12).map(x => '- ' + (typeof x === 'string' ? x : ((r.S && r.S.players.find(q => q.id === x.pid) || {}).name || '?') + ' spielt ' + (x.c || '?')));
  const errL = r.errs.slice(-5).map(x => '- ' + x.msg + ' (' + (x.at || '') + ')');
  const acts = r.acts.slice(-15).map(x => JSON.stringify(x.a)).join('\n');
  const save = await packSave(r.S);
  const title = 'Fehler: ' + (r.text || 'ohne Beschreibung').replace(/\s+/g, ' ').slice(0, 60);
  const build = (nLog, withActs, withSave) => `${head}**Letzte Ereignisse:**\n${logL.slice(-nLog).join('\n') || '- keine'}\n\n**Fehlermeldungen:**\n${errL.join('\n') || '- keine'}\n` +
    (withActs && acts ? `\n<details><summary>Letzte Aktionen</summary>\n\n\`\`\`\n${acts}\n\`\`\`\n</details>\n` : '') +
    (withSave && save ? `\n<details><summary>Spielstand (zum Nachstellen)</summary>\n\n\`\`\`\nturmsturm-save v1\n${save}\n\`\`\`\n</details>\n` : (save ? '\n_Spielstand war zu groß fürs Ticket._\n' : ''));
  const url = b => 'https://github.com/harryer46/Turmsturm/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(b);
  const MAX = 7600; let u = null; // GitHub lehnt Adressen über ~8000 Zeichen ab
  for (const [n, a, sv] of [[12, true, true], [12, false, true], [6, false, true], [12, true, false], [6, false, false]]) { const x = url(build(n, a, sv)); if (x.length <= MAX) { u = x; break; } }
  if (!u) u = url(build(4, false, false).slice(0, 3000));
  GAME.ui.repBusy = false; GAME.ui.repMsg = 'Ticket wird im Browser geöffnet …'; GAME.ui.panel = null; GAME.ui.repText = ''; render();
  openExternal(u);
}
function fxLive() { return FX.cbActed || performance.now() - (FX.cbStart || 0) > 3500; } // Kampf läuft (eigene Aktion oder Aufbau vorbei, z. B. bei Mitspielern)
function fxReset() { FX.evSeen = null; FX.booted = false; FX.prev = null; FX.mine = null; FX.ph = null; FX.cbActed = false; } // nach Laden/Fortsetzen nichts nachspielen
/* ---------- Spielstände: einer je Raum (Host) bzw. je Solo-Run; Gast-Räume zum Wiederbeitreten ---------- */
function saveKey(sv) { return sv.mode === 'host' ? 'R:' + sv.code : 'S:' + (sv.S && sv.S.runId || 'solo'); }
function allSaves() { let m = LS.get('ts_saves', null);
  if (!m) { m = {}; const old = LS.get('ts_save', null); if (old && old.S && old.S.phase !== 'lobby' && old.mode !== 'guest') m[saveKey(old)] = old; LS.set('ts_saves', m); } // alter Einzel-Spielstand übernehmen
  return m; }
function putSave(sv) { const m = allSaves(); m[saveKey(sv)] = sv; const keys = Object.keys(m).sort((a, b) => (m[b].at || 0) - (m[a].at || 0)); keys.slice(12).forEach(k => delete m[k]); // höchstens 12
  try { LS.set('ts_saves', m); } catch (e) { delete m[keys[keys.length - 1]]; try { LS.set('ts_saves', m); } catch (e2) { } } LS.set('ts_save', sv); }
function guestRooms() { return LS.get('ts_rooms', null) || {}; }
function noteGuestRoom(S) { if (!NET.code || !S || S.phase === 'lobby' || !S.players.some(p => p.id === GAME.me)) return; const r = guestRooms(), k = 'G:' + NET.code, prev = r[k];
  if (prev && Date.now() - prev.at < 30000 && prev.act === S.act) return; // nicht bei jeder Nachricht schreiben
  r[k] = { code: NET.code, pw: NET.pw, at: Date.now(), act: S.act, floor: S.floor, names: S.players.map(p => p.name + '|' + p.ch), host: (S.players[0] || {}).name }; LS.set('ts_rooms', r); }
function resume(key) { fxReset(); const sv = key ? allSaves()[key] : LS.get('ts_save', null); if (!sv) return; LS.set('ts_save', sv); GAME.S = sv.S; const m0 = GAME.S.mapA; if (m0 && !m0.board && !m0.pos && sv.mode !== 'guest') GAME.S.mapA = makeActMap(GAME.S); GAME.mode = sv.mode; if (sv.mode === 'host') netJoin(sv.code, sv.pw, true); render(); }
/* ---------- Spielstand: herunterladen / laden ---------- */
function saveInfo(sv) { if (!sv || !sv.S) return ''; const S = sv.S; const when = sv.at ? new Date(sv.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  return `Akt ${S.act || 1} · ${S.players.map(p => esc(p.name)).join(', ')}${S.asc ? ' · A' + S.asc : ''}${when ? ' · ' + when : ''}`; }
function downloadSave() {
  const sv = GAME.S && GAME.mode !== 'guest' && GAME.S.phase !== 'lobby' ? { S: GAME.S, mode: GAME.mode, pw: NET.pw, at: Date.now() } : LS.get('ts_save', null);
  if (!sv || !sv.S) { GAME.ui.saveMsg = 'Kein Spielstand vorhanden.'; render(); return; }
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const blob = new Blob([JSON.stringify(Object.assign({ app: 'turmsturm', v: 1 }, sv))], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Turmsturm Spielstand ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}-${pad(d.getMinutes())}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); GAME.ui.saveMsg = 'Spielstand heruntergeladen.'; render();
}
async function loadSaveFile(file) {
  try { const sv = JSON.parse(await file.text()); if (!sv || sv.app !== 'turmsturm' || !sv.S || !Array.isArray(sv.S.players) || !sv.S.players.length) throw new Error('Keine Turmsturm-Spielstand-Datei');
    if (GAME.mode === 'host' || GAME.mode === 'guest') netLeave();
    if (!sv.S.players.some(p => p.id === GAME.me)) { // dieses Gerät war nicht dabei: Platz wählen
      if (sv.S.players.length === 1) sv.S = replacePid(sv.S, sv.S.players[0].id, GAME.me);
      else { GAME.ui.seatFrom = sv; GAME.ui.panel = 'seat'; render(); return; } }
    startFromSave(sv);
  } catch (e) { GAME.ui.saveMsg = 'Laden fehlgeschlagen: ' + e.message; render(); }
}
function startFromSave(sv) {
  const multi = sv.S.players.length > 1; sv.mode = multi ? 'host' : 'solo'; sv.code = multi ? newCode() : ''; sv.pw = sv.pw || '';
  if (!sv.S.runId) sv.S.runId = newCode() + Date.now().toString(36); putSave({ S: sv.S, mode: sv.mode, code: sv.code, pw: sv.pw, at: Date.now() }); GAME.ui.panel = null; GAME.ui.seatFrom = null; GAME.ui.saveMsg = '';
  resume(); if (multi) GAME.ui.saveMsg = 'Geladen – Mitspieler treten mit Raum-Code und demselben Namen wieder bei.';
}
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
// Marker als echte Plättchen-Stapel (Block 5er+1er, Poison 10er+5er+1er), sonst Zahl
const TOK_DENOM = { block: [[5, 'block5'], [1, 'block']], poison: [[10, 'poison10'], [5, 'poison5'], [1, 'poison']], str: [[1, 'str']], weak: [[1, 'weak']], vuln: [[1, 'vuln']] };
function tokStack(key, fallback, n) {
  const den = TOK_DENOM[key]; if (!den || !IMG['T_' + den[den.length - 1][1]]) return tok(key, fallback, n);
  const list = []; let r = n; for (const [v, k] of den) { const im = IMG['T_' + k]; if (!im && v > 1) continue; while (r >= v && list.length < 30) { list.push([im, v]); r -= v; } }
  if (!list.length) return tok(key, fallback, n);
  return `<b class="tks k-${key}" title="${n}">${list.map(([im, v], i) => `<img class="${v > 1 ? 'big' : ''}" src="${im}" style="z-index:${20 - i}" alt="">`).join('')}${r > 0 || list.length >= 30 ? `<i>${n}</i>` : ''}</b>`;
}
function statusBadges(o) { return `${o.block ? tokStack('block', '🛡', o.block) : ''}${o.str > 0 ? tokStack('str', '💪', o.str) : o.str ? tok('str', '💪', o.str) : ''}${o.weak ? tokStack('weak', '⤵', o.weak) : ''}${o.vuln ? tokStack('vuln', '💔', o.vuln) : ''}${o.poison ? tokStack('poison', '☠', o.poison) : ''}`; }
function statusBadgesOld(o) { return `${o.block ? tok('block', '🛡', o.block) : ''}${o.str ? tok('str', '💪', o.str) : ''}${o.weak ? tok('weak', '⤵', o.weak) : ''}${o.vuln ? tok('vuln', '💔', o.vuln) : ''}${o.poison ? tok('poison', '☠', o.poison) : ''}`; }
const TARGET_KINDS = new Set(['dmg', 'hits', 'weak', 'vuln', 'dmgPerSlime', 'poison', 'poisonMult', 'melt', 'dmgBlockBack', 'dmgDO', 'bounty', 'useFlame', 'unload', 'malaise', 'corpse', 'wallop', 'judgment', 'dmgT']); // Effekte mit einem Gegner als Ziel
function needsTarget(id) {
  const d = CARDS[id]; const effs = d.t === 'L' ? d.onPlay || [] : d.e || [];
  return effs.some(e => TARGET_KINDS.has(e.k));
}


/* ---------- Acryl-Würfel auf Brett & Karten ---------- */
const CUBE = k => `img/cube-${k}.png`;
function cubeAt(kind, x, y, size, key) { return `<img class="cube" ${key ? `data-k="${key}" data-flip data-pos="${x.toFixed(4)},${y.toFixed(4)}"` : ''} src="${CUBE(kind)}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;width:${size}" alt="">`; }
function trackHTML(label, min, max, val, kind, key) {
  let h = `<div class="trk"><span class="tl">${label}</span><div class="cells">`;
  for (let v = min; v <= max; v++) h += `<span class="cell">${v}${v === Math.min(max, val) ? `<img class="cube in" ${key ? `data-k="${key}" data-flip data-pos="${v}"` : ''} src="${CUBE(kind)}" alt="">` : ''}</span>`;
  return h + '</div></div>';
}
function dieFace(n) {
  const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] }[n] || [];
  return `<svg class="dieface" data-k="die" viewBox="0 0 100 100" aria-label="Würfel ${n}"><rect x="4" y="4" width="92" height="92" rx="18"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</svg>`;
}
const COIN_POS = { _: [0.18, 0.615, 0.048, 0.05], HE: [0.66, 0.36, 0.034, 0.07] }; // Münzen auf dem Tableau: x0, y, Abstand, 2. Reihe
// Helden-Icon: runder Ausschnitt aus dem Tableau-Bild (Gesicht/Figur), sonst Farbkreis mit Initiale
const SPIRE_SVG = `<svg class="spire" viewBox="0 0 400 700" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0b16"/><stop offset=".6" stop-color="#2a1626"/><stop offset="1" stop-color="#4a2018"/></linearGradient>
  <radialGradient id="gl" cx=".5" cy=".95" r=".6"><stop offset="0" stop-color="#ff8a3d" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient></defs>
  <rect width="400" height="700" fill="url(#sk)"/><rect width="400" height="700" fill="url(#gl)"/>
  <g fill="#c9b8ff" opacity=".55">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 61) % 380}" r="${i % 4 ? 0.8 : 1.4}"/>`).join('')}</g>
  <path d="M0 700 L0 560 L40 540 L70 570 L110 520 L150 560 L170 470 L185 470 L188 250 L180 250 L200 120 L220 250 L212 250 L215 470 L230 470 L250 560 L290 520 L330 570 L360 540 L400 560 L400 700Z" fill="#07060b"/>
  <path d="M196 300h8v14h-8zM196 360h8v14h-8zM196 420h8v14h-8z" fill="#ffb35c" opacity=".85"/></svg>`;
const HERO_FACE = { SB: [0.80, 0.38], IC: [0.80, 0.26], SI: [0.88, 0.32], DE: [0.90, 0.30], WA: [0.83, 0.22], HG: [0.80, 0.38], GU: [0.78, 0.26], HE: [0.84, 0.34] };
function heroIcon(p, big) {
  const cd = CHARS[p.ch], img = IMG['B_' + p.ch], f = HERO_FACE[p.ch] || [0.8, 0.35], bd = BOARDS[p.ch] || { ratio: 2 };
  const w = 0.3, h = w * bd.ratio, /* Ausschnitt des Tableaus: größer = mehr vom Kopf */ px = Math.max(0, Math.min(100, (f[0] - w / 2) / (1 - w) * 100)), py = Math.max(0, Math.min(100, (f[1] - h / 2) / (1 - h) * 100));
  const st = img ? `background-image:url(${img});background-size:${100 / w}% auto;background-position:${px.toFixed(1)}% ${py.toFixed(1)}%` : `background:${cd.color}`;
  return `<span class="hicon ${big ? 'big' : ''}" style="--hc:${cd.color};${st}" title="${esc(p.name)} · ${esc(cd.label)}">${img ? '' : esc(cd.label[0])}</span>`;
}
function heroUI(p) { const h = HOOKS[p.ch]; try { return h && h.ui && GAME.S && p.cb ? h.ui(GAME.S, p) || {} : {}; } catch (e) { return {}; } }
function blockCubes(bd, v) { // Block bis 20: über dem Leisten-Ende liegt ein Würfel auf dem Höchstwert, der zweite zeigt den Rest
  const t = bd.block, at = x => { const c = Math.max(t.min, Math.min(t.max, x)); return [t.x0 + (c - t.min) * t.dx, t.y]; };
  if (v <= t.max) { const k = at(v); return cubeAt('block', k[0], k[1], '9%', 'cB'); }
  const a = at(t.max), r = at(v - t.max); return cubeAt('block', a[0], a[1], '9%', 'cB2') + cubeAt('block', r[0], r[1], '9%', 'cB');
}
/* Preis-Münzen aus der Händler-Tafel (2, 3, 6 sind aufgedruckt; andere Zahlen auf einer leeren Münze) */
const SHOP_COINS = { 2: [0.8670, 0.7450], 3: [0.8670, 0.8145], 6: [0.8670, 0.8840] }, SHOP_RATIO = 2469 / 1724, COIN_W = 0.043;
function priceCoin(n) {
  if (!IMG.SHOPBOARD) return coinTokens(n, 'price');
  const c = SHOP_COINS[n] || SHOP_COINS[2], w = COIN_W, h = w * SHOP_RATIO;
  const px = ((c[0] - w / 2) / (1 - w) * 100).toFixed(2), py = ((c[1] - h / 2) / (1 - h) * 100).toFixed(2);
  return `<span class="pcoin ${SHOP_COINS[n] ? '' : 'num'}" style="background-image:url(${IMG.SHOPBOARD});background-size:${(100 / w).toFixed(1)}% auto;background-position:${px}% ${py}%" aria-label="${n} Gold">${SHOP_COINS[n] ? '' : `<b>${n}</b>`}</span>`;
}
function shivTokens(p, inRow) { return shivTok(p, inRow) + flameTokens(p, inRow); }
function flameTokens(p, inRow) { const n = p.cb && p.cb.flames || 0; if (!n || p.ch !== 'HG') return ''; if (!inRow && p.id === GAME.me && GAME.S && GAME.S.phase === 'combat') return ''; const mine = p.id === GAME.me; /* Ghostflame-Marker: aufs Monster ziehen = Schaden in Höhe der Heat */
  return `<div class="shivs flames">${Array.from({ length: n }, (_, i) => `<span class="shivtok flametok ${mine ? 'drag' : ''}" ${mine ? 'data-flame="1"' : ''} data-k="fl${i}${p.id}">${IMG.T_flame ? `<img src="${IMG.T_flame}" alt="Ghostflame">` : '🔥'}</span>`).join('')}</div>`; }
function shivTok(p, inRow) { const n = p.cb && p.cb.shivs || 0; if (!n) return ''; if (!inRow && p.id === GAME.me && GAME.S && GAME.S.phase === 'combat') return ''; /* eigene Shivs liegen neben den Kraft-Karten */ const mine = p.id === GAME.me; /* Shivs liegen als Marker auf dem Tableau und werden aufs Ziel gezogen */
  return `<div class="shivs">${Array.from({ length: n }, (_, i) => `<span class="shivtok ${mine ? 'drag' : ''}" ${mine ? 'data-shiv="1"' : ''} data-k="sv${i}${p.id}">${IMG.T_shiv ? `<img src="${IMG.T_shiv}" alt="Shiv">` : '🗡'}</span>`).join('')}</div>`; }
function boardHTML(p, outside, sfx) { // sfx: eindeutige Animations-Schlüssel für Tableaus anderer Spieler
  if (sfx) return boardHTML(p, outside).replace(/data-k="([^"]+)"/g, (m, k) => `data-k="${k}~${sfx}"`);
  const b = p.cb, bd = BOARDS[p.ch], img = IMG['B_' + p.ch], ui = heroUI(p);
  // Gold wie am Tisch: 5er-Münzen + Einzelmünzen (Bilder aus dem Import)
  const cp = COIN_POS[p.ch] || COIN_POS._, g = p.gold || 0, c1 = IMG.T_gold, c5 = IMG.T_gold5;
  const list = c1 ? [...Array(c5 ? Math.floor(g / 5) : 0).fill(5), ...Array(c5 ? g % 5 : g).fill(1)] : [];
  const shown = list.slice(0, 16);
  const coins = shown.map((v, i) => `<img class="coin ${v === 5 ? 'c5' : ''}" src="${v === 5 ? c5 : c1}" style="left:${(cp[0] + (i % 8) * cp[2] + (i >= 8 ? cp[2] / 2 : 0)) * 100}%;top:${(cp[1] + (i >= 8 ? cp[3] : 0)) * 100}%" alt="">`).join('') + (list.length > 16 ? `<span class="coinn" style="left:${(cp[0] + 8 * cp[2]) * 100}%;top:${cp[1] * 100}%">${g}</span>` : '');
  const marks = (ui.marks || []).map((m, i) => m.cube ? cubeAt(m.cube, m.x, m.y, '9%', 'hm' + i) : `<span class="bmark" data-k="hm${i}" data-flip style="left:${m.x * 100}%;top:${m.y * 100}%">${m.html}</span>`).join('');
  const pos = (t, v) => { const c = Math.max(t.min, Math.min(t.max, v)); return [t.x0 + (c - t.min) * t.dx, t.y]; };
  if (img && bd) {
    const e = pos(bd.energy, b.energy), k = pos(bd.block, b.block), h = pos(bd.hp, p.hp);
    return `<div class="board${p.id === GAME.me ? ' meb' : ''}" data-pid="${p.id}" ${outside ? '' : 'data-k="board"'} style="aspect-ratio:${bd.ratio}"><img class="bimg" src="${img}" alt="">${shivTokens(p)}${outside ? '' : cubeAt('energy', e[0], e[1], '9%', 'cE') + blockCubes(bd, b.block)}${p.hp > 0 ? cubeAt('hp', h[0], h[1], '9%', 'cH') : ''}${coins}${marks}<div class="otok">${statusBadges({ str: b.str + b.tmpStr, weak: b.weak, vuln: b.vuln })}</div></div>`;
  }
  const cd = CHARS[p.ch];
  return `<div class="board own${p.id === GAME.me ? ' meb' : ''}" data-pid="${p.id}" data-k="board">${shivTokens(p)}${trackHTML('⚡', 0, 6, b.energy, 'energy', 'cE')}${trackHTML('🛡', 0, hasPw(p, 'barricade') || b.f.cap20 ? 20 : cd.maxBlock, b.block, 'block', 'cB')}${trackHTML('❤', 1, p.maxHp, p.hp, 'hp', 'cH')}</div>`;
}
function intentMark(S, e) { // aktive Würfelzeile leuchtet bzw. Acrylwürfel liegt auf dem aktuellen Feld
  const R = ENEMY_ROWS[e.id], it = EN[e.id].intent; if (!R || !it || !S.combat) return '';
  if (R[0] === 'd' && (it.t === 'die' || it.t === 'die3')) { const d = S.combat.die; const i = it.t === 'die' ? (d <= 2 ? 0 : d <= 4 ? 1 : 2) : (d <= 3 ? 0 : 1); const r = R[1][i]; if (!r) return '';
    return `<span class="iband" data-k="ib${e.uid}" style="top:${(r[0] * 100).toFixed(2)}%;height:${((r[1] - r[0]) * 100).toFixed(2)}%;left:${(Math.max(0.03, r[2]) * 100).toFixed(2)}%"></span>`; }
  if (R[0] === 'd6' && it.t === 'die6') { const r = R[1][(S.combat.die || 1) - 1]; if (!r) return '';
    return `<span class="iband" data-k="ib${e.uid}" style="top:${(r[0] * 100).toFixed(2)}%;height:${((r[1] - r[0]) * 100).toFixed(2)}%;left:${(r[2] * 100).toFixed(2)}%;right:${((1 - r[3]) * 100).toFixed(2)}%"></span>`; }
  if (R[0] === 'c' && it.t === 'cube') { const r = R[1][Math.min(e.cube, R[1].length - 1)]; return cubeAt('tens', r[0], r[1], (r[2] * 92).toFixed(1) + '%', 'ic' + e.uid); }
  return '';
}
const BUFFER_POS = [0.1, 0.176, 0.253, 0.329, 0.407].map(x => [x, 0.924]);
function enemyCubes(e) {
  let bh = ''; if (e.buffer) for (let i = 0; i < Math.min(5, e.buffer); i++) bh += cubeAt('tens', BUFFER_POS[i][0], BUFFER_POS[i][1], '5%', 'bf' + i + e.uid);
  if (e.spikes) for (let i = 0; i < Math.min(5, e.spikes); i++) bh += cubeAt('tens', [0.15, 0.3, 0.455, 0.61, 0.765][i], 0.922, '11%', 'sp' + i + e.uid); // Stacheln
  return bh + enemyCubesHP(e);
}
function enemyCubesHP(e) {
  const t = HPTRACK[e.id];
  if (t && !EN[e.id].hpPP) {
    const [y0, dy, base] = t; let h = '';
    let ones = e.hp;
    if (base === 0 && e.hp >= 10) { const ty = t[3] && t[3].length ? t[3][Math.min(t[3].length, Math.floor(e.hp / 10)) - 1] : HPTENS.y; h += cubeAt('tens', HPTENS.x, ty, '30%', 'ct' + e.uid); ones = e.hp - 10 * (t[3] && t[3].length ? Math.min(t[3].length, Math.floor(e.hp / 10)) : 1); }
    h += cubeAt('enemy', HPTRACK_X, y0 + (ones - base) * dy, '30%', 'ce' + e.uid);
    return h;
  }
  return '';
}
/* HP-Tafel des Spiels (Zehner 10–100, Einer 0–9) für Elites/Bosse; Kästchen oben rechts: LP je Spielerzahl */
const HPB = { x10: 0.275, x1: 0.714, y0: 0.08, dy: 0.0933 };
const HPPP_BOX = { elite: [[0.8441, 0.1309, 0.961, 0.2069], [0.8441, 0.2146, 0.961, 0.2916], [0.8441, 0.2984, 0.9624, 0.3754], [0.8441, 0.3831, 0.9624, 0.4601]], boss: [[0.9053, 0.0366, 0.9707, 0.1145], [0.9053, 0.1213, 0.9707, 0.2002], [0.9053, 0.206, 0.9707, 0.2839], [0.9053, 0.2907, 0.9713, 0.3686]] };
function hpBoard(e) {
  if (!IMG.HPBOARD) return hpDial(e);
  const hp = Math.max(0, e.hp), tens = Math.floor(hp / 10) * 10, ones = hp % 10, cs = [];
  const hund = Math.floor(hp / 100), rest = tens - hund * 100; // je 100 LP ein Würfel auf „100“ (gestapelt)
  for (let k = 0; k < hund; k++) cs.push(['tens', 9, k]); if (rest >= 10) cs.push(['tens', rest / 10 - 1, 0]);
  let h = cs.map(([k, i, st], j) => cubeAt(k, HPB.x10 + (st || 0) * 0.09, HPB.y0 + i * HPB.dy - (st || 0) * 0.012, '62%', 'ht' + j + e.uid)).join('') + cubeAt('enemy', HPB.x1, HPB.y0 + ones * HPB.dy, '62%', 'ho' + e.uid);
  return `<div class="hpboard" title="${hp} LP"><img src="${IMG.HPBOARD}" alt="">${h}</div>`;
}
function hpppMark(e, S) { // welche Zeile der LP-Tabelle gilt (Spielerzahl)
  const d = EN[e.id]; if (!d.hpPP) return ''; const L = (typeof HPPP_ID !== 'undefined' && HPPP_ID[e.id]) || HPPP_BOX[d.boss ? 'boss' : 'elite'], r = L[Math.min(3, S.players.length - 1)]; if (!r) return '';
  return `<span class="hppp" style="left:${(r[0] * 100).toFixed(2)}%;top:${(r[1] * 100).toFixed(2)}%;width:${((r[2] - r[0]) * 100).toFixed(2)}%;height:${((r[3] - r[1]) * 100).toFixed(2)}%"></span>`;
}
function hpDial(e) { // Ersatz-Anzeige, solange die HP-Tafel nicht importiert ist
  return `<div class="dial">${trackHTML('10er', 0, 9, Math.floor(e.hp / 10), 'tens', 'ct' + e.uid)}${trackHTML('1er', 0, 9, e.hp % 10, 'enemy', 'ce' + e.uid)}</div>`;
}

/* ---------- Bildschirme ---------- */
function syncDockH(el) { // Hand liegt über dem Spielfeld: Feld bekommt unten so viel Scroll-Platz, wie die Hand hoch ist
  const m = el.querySelector('main.combat'), d = m && m.querySelector('.dock'); if (!d) return;
  const set = () => { const h = Math.ceil(d.getBoundingClientRect().height); if (h && m.style.getPropertyValue('--dockh') !== h + 'px') m.style.setProperty('--dockh', h + 'px'); };
  if (syncDockH.h) m.style.setProperty('--dockh', syncDockH.h); set(); syncDockH.h = m.style.getPropertyValue('--dockh');
  if (window.ResizeObserver) { if (syncDockH.ro) syncDockH.ro.disconnect(); syncDockH.ro = new ResizeObserver(() => { set(); syncDockH.h = m.style.getPropertyValue('--dockh'); }); syncDockH.ro.observe(d); }
}
function render() {
  if (GAME.ui.panel === 'report' && document.activeElement && document.activeElement.id === 'reptext') return; // beim Tippen nicht neu zeichnen
  const el = $('#app'); const S = GAME.S; let h = '';
  if (!S || (GAME.mode === 'guest' && S.phase !== 'lobby' && !S.players.some(p => p.id === GAME.me))) h = GAME.mode === 'guest' ? viewWaiting() : viewStart(); // Gast ohne Platz im laufenden Spiel: warten bzw. Absage
  else if (S.phase === 'lobby') h = viewLobby();
  else if (S.phase === 'map') h = viewMap();
  else if (S.phase === 'combat') h = viewCombat();
  else if (S.phase === 'tasks') h = viewTasks();
  else h = viewEnd();
  const snap = fxSnap(); const oldSc = el.querySelector('.cscroll'), keepTop = oldSc ? oldSc.scrollTop : null;
  el.innerHTML = h + viewOverlay();
  syncDockH(el);
  const sc = el.querySelector('.cscroll');
  if (sc) { const key = S.floor + '|' + (S.roomCount || 0); if (render.scKey !== key || keepTop == null) { render.scKey = key; requestAnimationFrame(() => { const r = sc.querySelector('.row.mine .enemy') ? sc.querySelector('.row.mine') : sc.querySelector('.row.allrow') || sc.querySelector('.row.mine') || sc.querySelector('.row'); if (r) sc.scrollTop = Math.max(0, r.offsetTop - sc.offsetTop - 6); }); } else sc.scrollTop = keepTop; }
  fitField(); // Layout fertigstellen, bevor Bewegungen berechnet werden (sonst gleiten Würfel bei jedem Neuzeichnen)
  fxPlay(snap); fillLiveZoom();
  fxReveal(); fxEvents(); initCarousel(); initMap(); fxPhase(); fitField(); if (HAND.keep != null && !HAND.on) { const fs = handSlots().find(f => fsUid(f) === HAND.keep); HAND.peekFs = undefined; if (fs) requestAnimationFrame(() => setPeek(fs, true)); else HAND.keep = null; } { const ov = document.getElementById('hzoom'); if (ov && (!me() || !me().cb || GAME.S.phase !== 'combat' || ov._i >= me().cb.hand.length)) ov.remove(); } requestAnimationFrame(fitField); setTimeout(fitField, 120);
  document.querySelectorAll('#app .cfield img').forEach(im => { if (!im.complete) im.addEventListener('load', () => requestAnimationFrame(fitField), { once: true }); });
}
/* Spielzeit des Runs: zählt nur, solange das Spiel sichtbar ist und gespielt wird (nicht im Lobby/Endbildschirm) */
function fmtRun(ms) { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, z = n => String(n).padStart(2, '0'); return h ? `${h}:${z(m)}:${z(s)}` : `${m}:${z(s)}`; }
function runActive(S) { return S && S.players && S.players.length && !['lobby', 'win', 'lose'].includes(S.phase); }
function runClock() { const S = GAME.S; return S && S.phase !== 'lobby' && S.playMs != null || runActive(S) ? `<span class="rclock" title="Spielzeit dieses Runs">⏱ <b id="rclock">${fmtRun(S.playMs || 0)}</b></span>` : ''; }
setInterval(() => { const S = GAME.S; if (!runActive(S) || document.hidden) return; S.playMs = (S.playMs || 0) + 1000; const el = document.getElementById('rclock'); if (el) el.textContent = fmtRun(S.playMs);
  if (GAME.mode !== 'guest' && S.playMs % 30000 === 0) try { putSave({ S, mode: GAME.mode, code: NET.code, pw: NET.pw, at: Date.now() }); } catch (e) { } }, 1000); // Gäste zählen nur zur Anzeige, der Host-Wert kommt mit jeder Synchronisierung
function topBar(extra) {
  const net = GAME.mode && GAME.mode !== 'solo' ? `<span class="net ${NET.peers.size ? 'on' : ''}">${GAME.mode === 'host' ? 'Host' : 'Gast'} · ${esc(NET.code)} · ${NET.peers.size + 1} online</span>` : '';
  return `<header><span class="logo">Turmsturm</span>${net}${extra || ''}<span class="grow"></span>${runClock()}<button data-a="panel" data-v="report" class="ic" title="Fehler melden" aria-label="Fehler melden">🐞</button><button data-a="panel" data-v="menu" class="ic">☰</button></header>`;
}
// Tinten-Symbole im Stil der Plan-Tafel (selbst gezeichnet)
const INK = {
  enc: '<path d="M-7 -2a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0z" /><path d="M-7-3-10-9M7-3l3-6" stroke-width="2.4" fill="none"/><circle cx="-3" cy="0" r="1.8" fill="#e9e3d3"/><circle cx="3" cy="0" r="1.8" fill="#e9e3d3"/><path d="M-3 4h6" stroke="#e9e3d3" stroke-width="1.6"/>',
  q: '<path d="M-4-5a4.5 4.5 0 1 1 6 4.2c-1.6.8-2 1.6-2 3.3" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="8" r="2"/>',
  fire: '<path d="M0-9c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 1 3 3 4 0-3-1-5 0-7z"/><path d="M-8 9h16" stroke-width="2.6" stroke-linecap="round"/>',
  chest: '<rect x="-8" y="-5" width="16" height="12" rx="2"/><path d="M-8 0h16" stroke="#e9e3d3" stroke-width="1.6"/><rect x="-2" y="-2" width="4" height="5" fill="#e9e3d3"/>',
  elite: '<path d="M-7-2a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0z"/><path d="M-6-4c-5-1-6-6-4-9M6-4c5-1 6-6 4-9" fill="none" stroke-width="2.6"/><path d="M-4 0l2 1M4 0l-2 1" stroke="#e9e3d3" stroke-width="1.8"/><path d="M-3 5h6" stroke="#e9e3d3" stroke-width="1.6"/>',
};
function inkPath() { // gestrichelter Weg mit Feldern wie auf der Tafel
  const N = [[24, 48, 'enc'], [78, 26, 'q'], [132, 52, 'dark'], [186, 30, 'chest'], [240, 54, 'light'], [294, 28, 'elite'], [348, 50, 'fire']];
  const d = N.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  return `<svg class="inkpath" viewBox="0 0 372 76" aria-hidden="true"><path d="${d}" fill="none" stroke="#4a4a44" stroke-width="2.2" stroke-dasharray="6 5"/>
    ${N.map(([x, y, t]) => t === 'dark' || t === 'light' ? `<circle cx="${x}" cy="${y}" r="13" fill="${t === 'dark' ? '#a9a69c' : '#e6e1d4'}" stroke="#55534c" stroke-width="1.6" stroke-dasharray="4 3"/>` : `<g transform="translate(${x} ${y})" fill="#1c3448" stroke="#1c3448">${INK[t]}</g>`).join('')}</svg>`;
}
function inkCrest() { // Turm mit gekreuzten Schwertern in Tinte
  return `<svg class="inkcrest" viewBox="0 0 160 120" aria-hidden="true"><g fill="none" stroke="#1c3448" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 108 128 14M30 98l-10-10M118 22l12-10 6 6-10 12" /><path d="M138 108 32 14M130 98l10-10M42 22 30 12l-6 6 10 12"/></g>
    <path d="M80 8 92 28H88V96l8 8H64l8-8V28h-4z" fill="#1c3448"/><path d="M76 40h8v10h-8zM76 64h8v10h-8z" fill="#e9e3d3"/><path d="M66 28h28" stroke="#1c3448" stroke-width="3"/>
    <path d="M72 18h16M80 2v6" stroke="#1c3448" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}
function liveRoomsHTML() { // Räume, die gerade jemand hostet (über den gemeinsamen Vorraum)
  const L = Object.values(LOBBY.rooms).filter(r => !(NET.host && r.code === NET.code)).sort((a, b) => (a.phase === 'lobby' ? 0 : 1) - (b.phase === 'lobby' ? 0 : 1) || b.seen - a.seen);
  const known = Object.values(guestRooms()).map(x => x.code);
  const row = r => { const run = r.phase && r.phase !== 'lobby', on = r.pl.filter(x => x[2]).length;
    const who = r.pl.map(([nm, ch, o]) => `<span class="${o ? '' : 'off'}">${heroIconMini(ch)}${esc(nm)}</span>`).join(' ');
    const info = run ? `läuft · Akt ${r.act || 1}${r.asc ? ' · A' + r.asc : ''} · nur für die bisherigen Spieler` : `wartet auf Spieler · ${r.pl.length}/4`;
    return `<li class="room"><div class="rinfo"><b>Raum ${esc(r.code)} <small>von ${esc(r.host)}</small></b><span class="rwho">${who}</span><small>${info} · ${on} online</small></div>
      <div class="rbtns"><button class="small" data-a="ljoin" data-v="${esc(r.code)}">${known.includes(r.code) ? 'Beitreten' : 'Beitreten …'}</button></div></li>`; };
  return `<div class="rooms live"><h4><span class="ldot ${LOBBY.room ? 'on' : ''}"></span>Gerade offene Räume</h4>${L.length ? `<ul>${L.map(row).join('')}</ul>` : `<p class="hint">${LOBBY.room ? 'Gerade hostet niemand einen Raum. Die Liste aktualisiert sich von selbst.' : 'Suche offene Räume …'}</p>`}</div>`;
}
function liveRoomsRefresh() { const el = document.getElementById('liverooms'); if (el) el.innerHTML = liveRoomsHTML(); }
function roomsHTML() { // alle offenen Räume/Spielstände dieses Geräts
  const SV = allSaves(), G = guestRooms(), when = t => t ? new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const items = Object.entries(SV).filter(([, x]) => x && x.S && x.S.phase !== 'lobby').map(([k, x]) => ({ k, at: x.at, host: true, x }))
    .concat(Object.entries(G).map(([k, x]) => ({ k, at: x.at, host: false, x }))).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (items.length < 2 && !Object.keys(G).length) return ''; // nur ein Spielstand: der große Knopf reicht
  const row = it => { const x = it.x, S = it.host ? x.S : null;
    const who = it.host ? S.players.map(p => `${heroIconMini(p.ch)}${esc(p.name)}`).join(' ') : (x.names || []).map(n => { const [nm, ch] = n.split('|'); return `${heroIconMini(ch)}${esc(nm)}`; }).join(' ');
    const title = it.host ? (x.mode === 'host' ? `Raum ${esc(x.code)}` : 'Allein') : `Raum ${esc(x.code)} <small>(beigetreten)</small>`;
    const info = it.host ? `Akt ${S.act || 1}${S.asc ? ' · A' + S.asc : ''}${S.playMs ? ' · ⏱ ' + fmtRun(S.playMs) : ''}${S.phase === 'win' ? ' · gewonnen' : S.phase === 'lose' ? ' · verloren' : ''}` : `Akt ${x.act || 1}`;
    return `<li class="room"><div class="rinfo"><b>${title}</b><span class="rwho">${who}</span><small>${info} · ${when(x.at)}</small></div>
      <div class="rbtns"><button class="small" data-a="${it.host ? 'resume' : 'rejoin'}" data-v="${esc(it.k)}">${it.host ? 'Fortsetzen' : 'Beitreten'}</button><button class="small ghost" data-a="delsave" data-v="${esc(it.k)}" aria-label="Entfernen">🗑</button></div></li>`; };
  return `<div class="rooms"><h4>Deine Spielstände</h4><ul>${items.map(row).join('')}</ul></div>`;
}
function heroIconMini(ch) { const c = CHARS[ch]; return c ? `<span class="hdot" style="background:${c.color}" title="${esc(c.label)}"></span>` : ''; }
function viewStart() {
  const SV = allSaves(), sv = Object.values(SV).sort((a, b) => (b.at || 0) - (a.at || 0))[0] || null; const nImg = Object.keys(IMG).length;
  const q = new URLSearchParams(location.search); const room = q.get('room') || '';
  const resume = sv && sv.S && sv.mode !== 'guest' && sv.S.phase !== 'lobby';
  return `${topBar()}<div class="table-bg" aria-hidden="true"></div>
  <main class="start sheetwrap"><div class="sheet">
    <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
    <section class="sleft">
      <div class="ribbon"><span>Turmsturm</span></div>
      ${inkCrest()}
      <p class="sub">Gemeinsam den Turm erklimmen</p>
      ${inkPath()}
      <label class="ink">Dein Name<input id="nm" maxlength="16" value="${esc(GAME.name)}" placeholder="Name"></label>
      ${resume ? `<button class="cardbtn" data-a="resume" data-v="${esc(saveKey(sv))}">${sv.mode === 'host' ? 'Gruppe fortsetzen' : 'Allein fortsetzen'}</button><p class="saveinfo">${saveInfo(sv)}</p>
      <button class="inkbtn" data-a="solo">Neues Spiel allein</button>` : '<button class="cardbtn" data-a="solo">Allein spielen</button>'}
      <div id="liverooms">${liveRoomsHTML()}</div>
      ${roomsHTML()}
      <label class="inkbtn file">Spielstand laden<input type="file" id="savefile" accept=".json,application/json" hidden></label>${GAME.ui.saveMsg ? `<p class="hint">${esc(GAME.ui.saveMsg)}</p>` : ''}
    </section>
    <section class="sright">
    ${IN_ARTIFACT ? '<p class="hint">Testversion in Claude: nur Allein-Modus mit Platzhaltern. Multiplayer und Bild-Import funktionieren erst in der veröffentlichten Version (GitHub Pages).</p>' : `
      <div class="inkbox"><h3>Gruppe hosten</h3><label class="ink">Gruppen-Passwort<input id="hpw" type="password" placeholder="für deine Freunde"></label><button class="cardbtn small" data-a="host">Raum erstellen</button></div>
      <div class="inkbox"><h3>Beitreten</h3><div class="join2"><label class="ink">Raum-Code<input id="jc" maxlength="5" value="${esc(room)}" placeholder="K7Q2M" style="text-transform:uppercase"></label><label class="ink">Passwort<input id="jpw" type="password"></label></div><button class="cardbtn small" data-a="join">Beitreten</button></div>`}
      <p class="imgstate">${nImg ? `Bilder bereit ✓` : 'Noch keine Bilder – Menü ☰ „Bilder importieren“'} · Version ${APP_VERSION}</p>
    </section>
  </div></main>`;
}
function viewWaiting() { if (NET.denied) return `${topBar()}<main class="start"><h2>Raum ${esc(NET.code)}</h2><p>Dieser Raum gehört zu einem laufenden Spielstand mit <b>${esc(NET.denied.join(', '))}</b>.</p><p class="hint">Beitreten können nur diese Spieler – mit genau diesem Namen. Dein Name: ${esc(GAME.name || '–')}</p><button data-a="leave">Zurück</button></main>`;
  return `${topBar()}<main class="start"><h2>Verbinde mit Raum ${esc(NET.code)} …</h2><p>${esc(NET.status)}</p><p class="hint">Falsches Passwort = keine Verbindung.</p><button data-a="leave">Abbrechen</button></main>`; }
function viewLobby() {
  const S = GAME.S; const host = GAME.mode !== 'guest';
  const link = `${location.origin}${location.pathname}?room=${NET.code}`;
  return `${topBar()}<main class="lobby"><h2>Gruppe</h2>
  ${GAME.mode !== 'solo' ? `<div class="box">Raum-Code: <b class="code">${esc(NET.code)}</b><br><small>Link (ohne Passwort): <a href="${link}">${esc(link)}</a></small><br><button data-a="copy" data-v="${esc(link)}">Link kopieren</button></div>` : ''}
  <ul class="plist">${S.players.map(p => `<li><span class="hdot" style="background:${CHARS[p.ch].color}"></span>${esc(p.name)} <small>· ${CHARS[p.ch].label}</small>${p.id === GAME.me ? ' (du)' : ''}${p.online === false ? ' ⚠ offline' : ''}</li>`).join('')}</ul>
  ${heroPicker(S)}
  <div class="box ascpick">
    ${host ? `<button class="ascarr" data-a="ascstep" data-v="-1" ${S.asc <= 0 ? 'disabled' : ''} aria-label="Leichter">◀</button>` : ''}
    <div class="ascmid ${S.asc > ascMax() ? 'locked' : ''}"><b>${S.asc > ascMax() ? '🔒 ' : ''}Ascension ${S.asc}</b><span class="asct">${esc(ASC_TEXT[S.asc])}</span><small>${esc(ASC_DESC[S.asc])}</small>${S.asc > 1 ? `<small class="ascall">Dazu gelten alle Stufen darunter.</small>` : ''}${S.asc > ascMax() ? `<small class="asclock">Gesperrt – wird frei, wenn ${host ? 'du' : 'der Host'} den Akt-3-Boss auf Ascension ${S.asc - 1} besiegt.</small>` : ''}
      <div class="ascdots">${Array.from({ length: 14 }, (_, i) => `<i class="${i < S.asc ? 'on' : i === S.asc ? 'cur' : ''}"></i>`).join('')}</div></div>
    ${host ? `<button class="ascarr" data-a="ascstep" data-v="1" ${S.asc >= 13 ? 'disabled' : ''} aria-label="Schwerer">▶</button>` : ''}
  </div>
  ${host ? `<button class="big" data-a="start" ${S.asc > ascMax() ? 'disabled' : ''}>${S.asc > ascMax() ? '🔒 Stufe gesperrt' : 'Aufstieg starten'}</button>` : '<p>Warte auf den Host …</p>'}
  <button data-a="leave">Verlassen</button></main>`;
}
const HERO_LIST = [
  { ch: 'IC', grp: 'base' }, { ch: 'SB' },
  { ch: 'SI', label: 'Giftklinge', blurb: 'Poison, Shiv, Abwerfen' }, { ch: 'DE', label: 'Automat', blurb: 'Orbs: Lightning, Frost, Dark' },
  { ch: 'WA', label: 'Seherin', blurb: 'Stances Calm/Wrath, Miracle' }, { ch: 'HG', label: 'Ghostflame', blurb: 'Heat-Rad, Ghostflames' },
  { ch: 'GU', label: 'Wächter-Golem', blurb: 'Angriffs-/Defense Mode' }, { ch: 'HE', label: 'Revolverheld', blurb: 'Kammer laden, Schnellfeuer' },
];
function heroPicker(S) {
  const me = S.players.find(p => p.id === GAME.me); if (!me) return '';
  const taken = {}; S.players.forEach(p => { if (p.id !== GAME.me) taken[p.ch] = p.name; });
  const BASE = ['IC', 'SI', 'DE', 'WA'], grp = (t, list) => `<h3 class="hgrp">${t}</h3><div class="heroes tabl">${list.map(h => {
    const cd = CHARS[h.ch], ok = !!cd, sel = me.ch === h.ch, img = IMG['B_' + h.ch];
    const label = cd ? cd.label : h.label;
    return `<button class="hero ${sel ? 'sel' : ''} ${img ? 'img' : ''}" ${ok ? `data-a="hero" data-v="${h.ch}"` : 'disabled'} style="--hc:${cd ? cd.color : '#666'}" aria-label="${esc(label)}">
      ${img ? `<img src="${img}" alt="">` : `<span class="hph">${esc(label)}</span>`}${taken[h.ch] ? `<em>${esc(taken[h.ch])}</em>` : ''}</button>`; }).join('')}</div>`;
  return grp('Grundspiel', BASE.map(ch => HERO_LIST.find(h => h.ch === ch))) + grp('Downfall', HERO_LIST.filter(h => !BASE.includes(h.ch)));
}
const NODE = { enc: ['⚔', 'Kampf'], elite: ['💀', 'Elite'], rest: ['🔥', 'Rast'], boss: ['👑', 'Boss'], event: ['❓', 'Ereignis'], shop: ['💰', 'Händler'], treasure: ['🎁', 'Schatz'] };
// Stiefel-Marker für den Standort der Gruppe (selbst gezeichnet)
const BOOT_SVG = `<svg viewBox="0 0 64 64" aria-label="Standort"><defs><linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a5a2e"/><stop offset=".6" stop-color="#6b3a1c"/><stop offset="1" stop-color="#40220f"/></linearGradient></defs>
  <path d="M20 4h20l1 30c0 4 3 6 8 8l8 3c4 2 5 5 5 9v2H14l-1-7 4-1V4z" fill="url(#bl)" stroke="#2a160a" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M18 4h24v7H18z" fill="#4e2a12" stroke="#2a160a" stroke-width="2"/><path d="M12 56h52v4H12z" fill="#2a1a10"/>
  <rect x="24" y="24" width="12" height="7" rx="1.5" fill="none" stroke="#e8c15a" stroke-width="2.4"/><path d="M30 24v7" stroke="#e8c15a" stroke-width="2"/>
  <path d="M22 14c4 1 12 1 16 0M22 19c4 1 12 1 16 0" stroke="#c78b55" stroke-width="1.4" fill="none" opacity=".7"/></svg>`;
const MAP_ICON = { enc: '👹', elite: '😈', rest: '🔥', boss: '👑', event: '❓', shop: '💰', treasure: '🎁' };
function viewMap() {
  const S = GAME.S, m = S.mapA; if (!m.board) return viewMapOld();
  const MB = MAP_BOARDS[m.board || 1] || MAP_BOARD_1, nx = mapNext(S), bimg = IMG['MAP' + (m.board || 1)], path = m.path || [];
  const byId = Object.fromEntries(m.nodes.map(n => [n.id, n]));
  // ohne Brett-Bild: Wege selbst zeichnen; mit Bild sind sie aufgedruckt – nur der gegangene Weg leuchtet
  const seg = (a, b, cls) => `<line x1="${a.x * 100}" y1="${a.y * 100}" x2="${b.x * 100}" y2="${b.y * 100}" class="${cls}"/>`;
  const lines = bimg ? '' : m.nodes.flatMap(n => n.next.map(id => seg(n, byId[id], ''))).join('');
  const walked = path.slice(1).map((id, k) => seg(byId[path[k]], byId[id], 'walk')).join('');
  const nodes = m.nodes.map(n => {
    const can = nx.includes(n.id), cur = n.id === m.pos, done = path.includes(n.id) && !cur;
    const tok = n.token || !bimg; const ti = IMG['MT_' + n.type];
    const face = tok ? (ti && n.type !== 'boss' ? `<img src="${ti}" alt="">` : `<span class="mic">${MAP_ICON[n.type]}</span>`) : '';
    return `<button class="mn ${tok ? 'tok' : 'printed'} ${can ? 'can' : ''} ${cur ? 'cur' : ''} ${done ? 'done' : ''} ${n.burning ? 'burn' : ''} t-${n.type}" style="left:${n.x * 100}%;top:${n.y * 100}%" ${can ? `data-a="node" data-v="${n.id}"` : 'disabled'} aria-label="${NODE[n.type][1]}" data-k="mn${n.id}">${face}</button>`;
  }).join('');
  const st0 = MB.nodes.find(n => n.id === MB.start), at = m.pos ? byId[m.pos] : { x: st0.x, y: st0.y + 0.045 };
  const pawns = `<div class="pawns boot" style="left:${at.x * 100}%;top:${at.y * 100}%">${BOOT_SVG}</div>`;
  // Vorschläge: jeder Spieler zeigt mit einer gestrichelten Linie in seiner Farbe, wohin er will
  const votes = S.players.length > 1 ? S.players.map((q, i) => [q, i, (m.votes || {})[q.id]]).filter(v => v[2] && byId[v[2]]) : [];
  const voteLines = votes.map(([q, i, id]) => { const t = byId[id], o = (i - (S.players.length - 1) / 2) * 0.9;
    return `<line class="vote" x1="${at.x * 100 + o}" y1="${at.y * 100}" x2="${t.x * 100 + o}" y2="${t.y * 100}" style="stroke:${CHARS[q.ch].color}"/>`; }).join('');
  const voteMarks = Object.entries(votes.reduce((a, [q, i, id]) => ((a[id] = a[id] || []).push(q), a), {})).map(([id, qs]) => `<span class="vmark" style="left:${byId[id].x * 100}%;top:${byId[id].y * 100}%">${qs.map(q => heroIcon(q)).join('')}</span>`).join('');
  const keys = S.keys || {};
  return `${topBar()}<main class="map upright">
  <div class="mapscroll" id="mapscroll"><div class="mrot"><div class="mboard ${bimg ? 'img' : 'drawn'}" style="aspect-ratio:${1 / MB.ratio}">${bimg ? `<img class="mbg" src="${bimg}" alt="">` : ''}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}${walked}${voteLines}</svg>${nodes}${pawns}${voteMarks}${bimg ? S.players.slice(0, 4).map((q, i) => `<span class="mslot" style="left:${EDGE.x * 100}%;top:${EDGE.y[i] * 100}%">${heroIcon(q, true)}</span>`).join('') : ''}</div></div></div>
  <aside class="mside"><div class="mapinfo">${keyTokens(keys)}</div>${me() ? (S.players.length > 1 ? `<div class="tabstack">${[me(), ...S.players.filter(q => q !== me())].map(q => `<div class="tabn">${tableauOf(q, 'mini', q === me() ? '' : q.id)}<div class="tabname">${esc(q.name)}</div></div>`).join('')}</div>` : tableauOf(me(), 'mini')) : ''}
  ${bimg ? '' : '<p class="hint">Spielplan-Bild fehlt – im Menü ☰ „Bilder importieren“ erneut ausführen.</p>'}
  ${myItems()}${deckButton()}</aside></main>`;
}
function initMap(again) { // aktuelle Position in die Mitte scrollen (nach dem Layout, Bilder evtl. noch ladend)
  if (!again) { requestAnimationFrame(() => initMap(true)); setTimeout(() => initMap(true), 350); return; }
  const sc = document.getElementById('mapscroll'); if (!sc) return;
  const tgt = sc.querySelector('.mn.can') || sc.querySelector('.pawns'); if (!tgt) return;
  const key = (GAME.S.mapA.pos || 'start') + ':' + window.innerWidth + ':' + sc.scrollHeight;
  if (!sc.dataset.hooked) { sc.dataset.hooked = 1; sc.addEventListener('scroll', () => { initMap.top = sc.scrollTop; initMap.left = sc.scrollLeft; }, { passive: true }); }
  if (initMap.k === key) { if (initMap.top != null) { sc.scrollTop = initMap.top; sc.scrollLeft = initMap.left || 0; } return; } // gleicher Stand: eigene Scroll-Position behalten
  initMap.k = key;
  const r = tgt.getBoundingClientRect(), rs = sc.getBoundingClientRect();
  sc.scrollTop += r.top - rs.top - rs.height * 0.55; sc.scrollLeft += r.left - rs.left - rs.width * 0.35; initMap.top = sc.scrollTop; initMap.left = sc.scrollLeft;
}
function viewMapOld() { // alte Zufallskarte aus gespeicherten Spielen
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
  <p class="hint">Gespeichertes Spiel mit alter Karte – der echte Spielplan erscheint ab dem nächsten neuen Spiel.</p>
  ${myItems()}${deckButton()}</main>`;
}
function myItems() {
  const p = me(); if (!p || !p.relics) return '';
  const rel = p.relics.map(r => relicHTML(r.id, `data-a="relic" data-v="${r.id}"`, 'mini')).join('');
  const pot = (p.potions || []).map((id, i) => potionHTML(id, `data-a="pot" data-v="${i}"`, 'mini ' + (POTIONS[id].outOfCombat ? 'pick' : ''))).join('');
  return rel || pot ? `<div class="itemrows">${rel ? `<div class="irow">${rel}</div>` : ''}${pot ? `<div class="irow">${pot}</div>` : ''}</div>` : '';
}
function relicHTML(id, attrs, cls) {
  const img = IMG[id]; return `<span class="relic ${cls || ''}" ${attrs || ''} data-id="${id}">${img ? `<img src="${img}">` : `<b>R</b><small>${esc(relicText(id))}</small>`}</span>`;
}
function potionHTML(id, attrs, cls) {
  const img = IMG[id]; return `<span class="potion ${cls || ''}" ${attrs || ''} data-id="${id}">${img ? `<img src="${img}">` : `<b>T</b><small>${esc(potionText(id))}</small>`}</span>`;
}
function partyChips(pickable) {
  return GAME.S.players.map(p => `<span class="chip ${p.id === GAME.me ? 'me' : ''} ${pickable ? 'pick' : ''} ${p.hp <= 0 ? 'dead' : ''} ${p.ready ? 'ready' : ''}" ${pickable ? `data-a="pickp" data-v="${p.id}"` : `data-a="pview" data-v="${p.id}"`} data-k="pc${p.id}">${heroIcon(p)}<span class="pn">${esc(p.name)}</span></span>`).join('');
}
function deckButton() { return deckStack(me()); }
function selfPanel(p) { // eigenes Tableau neben/unter Ereignis- und Belohnungs-Karten
  return `<section class="selfp">${tableauOf(p, 'mini')}<div class="selfr">${myItems()}${deckButton()}</div></section>`;
}

const COACH = [
  ['Leg den Finger auf die Hand und gleite darüber: Die Karte unter dem Finger wird groß.', 'hand'],
  ['Ausspielen: Angriffe auf ein Monster ziehen, alle anderen Karten auf dein Tableau.', 'hand'],
  ['Tränke und Relikte ziehst du genauso auf ihr Ziel. Antippen zeigt, was sie tun.', 'items'],
  ['Die leuchtende Zeile auf der Gegnerkarte zeigt, was das Monster diesen Zug tut. Bist du fertig: Zug beenden.', 'field'],
];
function coachHTML() { const i = LS.get('ts_coach', 0); if (i >= COACH.length) return ''; const [t, at] = COACH[i];
  return `<div class="coach at-${at}"><p>${t}</p><button data-a="coach">${i + 1 < COACH.length ? 'Weiter' : 'Los geht\'s'}</button><button class="skip" data-a="coachoff">Hinweise aus</button><small>${i + 1}/${COACH.length}</small></div>`; }
function cardNeedsMonster(id) { return needsTarget(id) || CARDS[id].t === 'A'; }
function cardIsAoe(id) { const d = CARDS[id]; return d.t === 'A' && !needsTarget(id); } // Flächenangriff: trifft die ganze eigene Reihe
const OWN_ZONE = '.board, .me, .slimes';
function effNeedsTarget(effs) { return (effs || []).some(e => TARGET_KINDS.has(e.k)); }
function itemTarget(kind, id) { return effNeedsTarget(kind === 'pot' ? POTIONS[id].a : (RELICS[id].once || {}).a); }
function itemRows(S, p) { // Relikte und Tränke als Mini-Karten in zwei Reihen
  const free = !p.cb.prompt && !p.ready && !p.cb.queue.length;
  const rel = (p.relics || []).map(r => { const can = free && relicUsable(S, p, r); return relicHTML(r.id, `data-a="relic" data-v="${r.id}" data-k="ri${r.id}"`, 'mini ' + (can ? 'pick' : (RELICS[r.id].once && r.used ? 'used' : ''))); }).join('');
  const pot = (p.potions || []).map((id, i) => potionHTML(id, `data-a="pot" data-v="${i}" data-k="pi${i}"`, 'mini ' + (free && POTIONS[id].a ? 'pick' : ''))).join('');
  const slots = Math.max(0, potionMax(S, p) - (p.potions || []).length);
  return `<div class="itemrows"><div class="irow">${rel}</div><div class="irow">${pot}${'<span class="pslot"></span>'.repeat(slots)}</div></div>`;
}
function pileFace(id) { return IMG[id] ? `<img src="${IMG[id]}" alt="">` : `<span class="pf">${esc(cardTitle(id))}</span>`; }
function pileBack() { return IMG.CARDBACK ? `<img src="${IMG.CARDBACK}" alt="">` : '<span class="pb"></span>'; }
function drawPileHTML(b) { // Nachziehstapel verdeckt (links)
  const nD = b.draw.length;
  return `<div class="piles3 left"><button class="pile drawp ${nD ? '' : 'empty'}" data-a="pile" data-v="draw" data-k="pD" aria-label="Nachziehstapel">${Array.from({ length: nD ? Math.min(8, Math.ceil(nD / 2)) : 0 }, (_, i) => `<span class="lay" style="--i:${i}">${pileBack()}</span>`).join('')}</button></div>`;
}
function discExhHTML(b) { // Ablage: oberste offen · Exhaust: offen mit X (rechts)
  const top = b.disc[b.disc.length - 1], ex = b.exh.slice(-3);
  return `<div class="piles3 right">
    <button class="pile discp ${top != null ? '' : 'empty'}" data-a="pile" data-v="disc" data-k="pX" aria-label="Ablagestapel">${Array.from({ length: Math.min(6, Math.ceil((b.disc.length - 1) / 2)) }, (_, i) => `<span class="lay" style="--i:${i}">${pileFace(b.cards[b.disc[i * 2]])}</span>`).join('')}${top != null ? `<span class="lay face" style="--i:${Math.min(6, Math.ceil((b.disc.length - 1) / 2))}">${pileFace(b.cards[top])}</span>` : ''}</button>
    <button class="pile exhp ${ex.length ? '' : 'empty'}" data-a="pile" data-v="exh" data-k="pE" aria-label="Exhaust">${ex.map((u, i) => `<span class="lay face" style="--i:${i}">${pileFace(b.cards[u])}</span>`).join('')}${ex.length ? '<i class="xmark">✕</i>' : ''}</button>
  </div>`;
}
function viewCombat() {
  const S = GAME.S, cb = S.combat, p = me();
  if (!p || !p.cb) return `${topBar()}<main><p>Zuschauer …</p></main>`;
  const b = p.cb, pr = b.prompt, myRow = S.players.indexOf(p);
  const enemyTile = e => {
    const intent = intentText(currentIntent(S, e));
    const pick = (pr && pr.kind === 'enemy') || (!pr && GAME.ui.sel != null);
    const img = IMG[e.id];
    const onCard = img && HPTRACK[e.id] && !EN[e.id].hpPP; // LP stehen als Würfel auf der Karte
    const useBoard = img && !onCard; // LP auf der HP-Tafel des Spiels
    return `<div class="enemy ${pick ? 'pick' : ''} ${EN[e.id].boss ? 'boss' : ''} ${img ? 'withimg' : ''} ${useBoard ? 'hpb' : ''}" data-a="enemy" data-v="${e.uid}" data-k="e${e.uid}">
      ${pingMarks(S, e)}${img ? `<div class="eimg"><img src="${img}" alt="">${enemyCubes(e)}${intentMark(S, e)}${hpppMark(e, S)}<div class="otok">${statusBadges(e)}</div>${EN[e.id].intent.t === 'cube' && !ENEMY_ROWS[e.id] ? `<div class="ichip">◆ Zeile ${e.cube + 1}</div>` : ''}</div>` : `<div class="eph">${esc(enemyLabel(e.id))}<small>${esc(enemyPassives(e.id).join(' · '))}</small></div>`}
      ${useBoard ? hpBoard(e) : ''}
      ${onCard || useBoard ? '' : `<div class="ebar"><div class="hp"><i style="width:${Math.round(100 * e.hp / e.maxHp)}%"></i><span>${e.hp}/${e.maxHp}</span></div>${img ? '' : statusBadges(e)}</div>`}
      ${img ? '' : `<div class="intent">${intent}</div>`}</div>`;
  };
  const alive = aliveEnemies(S);
  const shared = alive.filter(e => e.all);
  const rows = S.players.map((pl, i) => ({ pl, i, list: alive.filter(e => !e.all && e.row === i) })).sort((a, c) => (c.i === myRow) - (a.i === myRow));
  const slimes = b.slimes.map(s => {
    const pick = pr && pr.kind === 'slime' && pr.only.includes(s.uid);
    return `<div class="slime ${pick ? 'pick' : ''}" data-a="slime" data-v="${s.uid}">${IMG[s.id] ? `<img src="${IMG[s.id]}">` : `<div class="sph">${esc(cardTitle(s.id))}</div>`}<div class="lv">${'●'.repeat(s.lv)}${'○'.repeat((CARDS[s.id].maxLv || 3) - s.lv)}${s.str + s.tmp ? ` 💪${s.str + s.tmp}` : ''}</div></div>`;
  }).join('');
  const nH = b.hand.length, step = Math.min(6, 20 / Math.max(1, nH - 1)), ov = nH <= 3 ? 0.08 : Math.min(0.62, 0.08 + (nH - 3) * 0.085);
  const hand = b.hand.map((u, i) => {
    const id = b.cards[u]; const ok = canPlay(S, p, u); const pickH = pr && (pr.kind === 'hand') && pr.only.includes(u);
    const o = i - (nH - 1) / 2;
    return `<div class="fs" style="--r:${(o * step).toFixed(2)};--y:${(o * o * 1.6 * Math.min(1, 14 / Math.max(1, ((nH - 1) / 2) ** 2 * 1.6))).toFixed(1)};--z:${i}">${cardHTML(id, { cls: `${ok ? 'ok' : 'no'} ${GAME.ui.sel === u ? 'sel' : ''} ${pickH ? 'pick' : ''}`, data: { a: 'card', v: u, id, k: 'h' + u }, cost: CARDS[id].unplayable ? null : cardCost(S, p, u) })}</div>`;
  }).join('');
  let banner = '';
  if (pr) {
    if (pr.kind === 'choice') banner = `<div class="prompt">👉 ${esc(pr.why)}<div class="choices">${pr.opts.map((o, i) => `<button data-a="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div></div>`;
    else if (pr.kind === 'die') banner = `<div class="prompt">👉 ${esc(pr.why)}<div class="choices">${[1, 2, 3, 4, 5, 6].map(i => `<button data-a="ans" data-v="${i}">🎲${i}</button>`).join('')}</div></div>`;
    else if (pr.kind === 'draw') banner = `<div class="prompt">${esc(pr.why)}<div class="choose">${pr.only.map(u => cardHTML(b.cards[u], { data: { a: 'drawpick', v: u } })).join('')}</div></div>`;
    else banner = `<div class="prompt">👉 ${esc(pr.why)}${pr.canStop ? ' <button data-a="stop">Fertig</button>' : ''}</div>`;
  }
  const notReady = S.players.filter(x => !x.ready && x.hp > 0 && x.id !== p.id);
  const waiting = p.ready && notReady.length ? `<div class="waitbar"><span>Warte auf</span>${notReady.map(x => `<span class="wp">${heroIcon(x)}</span>`).join('')}<i class="dots"><b></b><b></b><b></b></i></div>`
    : (!p.ready && S.players.length > 1 && S.players.filter(x => x.ready).length ? `<div class="waitbar mine"><span>${S.players.filter(x => x.ready).map(x => heroIcon(x)).join('')}</span><span>sind fertig – du bist dran</span></div>` : '');
  const hui = heroUI(p);
  return `${topBar(`${dieFace(cb.die)}`)}<main class="combat">
  <div class="cscroll">
  <section class="cfield">
    <div class="field ${aliveEnemies(S).length === 1 ? 'solo' : ''}">
      ${shared.length ? `<div class="row allrow">${edgeStrip(S, S.players.map(x => [x, rowOf(S, x)]))}<div class="elist">${shared.map(enemyTile).join('')}</div></div>` : ''}
      ${rows.map(r => r.list.length || r.i === myRow ? `<div class="row ${r.i === myRow ? 'mine' : 'other'}">${edgeStrip(S, [[r.pl, r.i]])}<div class="elist">${r.list.map(enemyTile).join('') || '<span class="hint">frei</span>'}</div></div>` : '').join('')}
    </div>
  </section>
  <section class="cside">
    ${b.slimes.length ? `<div class="slimes">${slimes}</div>` : ''}
    ${itemRows(S, p)}
    ${b.powers.length || b.shivs || (p.ch === 'HG' && b.flames) ? `<div class="pwrow" aria-label="Aktive Kräfte">${b.powers.map(id => cardHTML(id, { data: { a: 'pwzoom', id } })).join('')}${shivTokens(p, true)}</div>` : ''}
    ${pickWrap(p, pr, boardHTML(p))}${S.players.length > 1 ? `<div class="tabname">${esc(p.name)}</div>` : ''}
    <div class="me">${IMG['B_' + p.ch] ? (hui.imgPanel || '') : `<span class="hpbig">❤ ${p.hp}/${p.maxHp}</span><span class="en">⚡${b.energy}</span>${statusBadges({ block: b.block, str: b.str + b.tmpStr, weak: b.weak, vuln: b.vuln })}${hui.panel || ''}`}${b.powers.length ? `<span class="pw" data-a="powers">✦${b.powers.length}</span>` : ''}</div>
    ${S.players.length > 1 ? `<div class="coboards"><button class="cotog" data-a="coinfo">${LS.get('ts_coinfo', false) ? '▾ Mitspieler-Details ausblenden' : '▸ Hand, Kräfte, Relikte & Tränke der Mitspieler zeigen'}</button>${S.players.filter(q => q !== p).map(q => `<div class="coboard ${q.hp > 0 ? '' : 'dead'} ${q.ready ? 'ready' : ''}">${pickWrap(q, pr, tableauOf(q, '', q.id))}<div class="tabname">${esc(q.name)}${q.ready ? ' <small>✓ fertig</small>' : ''}</div>${LS.get('ts_coinfo', false) ? coInfoHTML(q) : ''}</div>`).join('')}</div>` : ''}
    ${hui.chamber ? `<div class="chamber"><span class="rlab">Kammer</span>${hui.chamber.map(c => { const d = C(c.id); const ok = !pr && !p.ready && !b.queue.length && !d.unplayable && d.t !== 'C' && (d.c === 'X' || cardCost(S, p, c.u) <= b.energy);
      return cardHTML(c.id, { cls: 'mini ' + (ok ? 'ok' : ''), data: { a: 'heroact', v: 'fire:' + c.u, id: c.id, k: 'k' + c.u } }); }).join('')}${Array(Math.max(0, hui.slots - hui.chamber.length)).fill('<span class="cslot">leer</span>').join('')}</div>` : ''}
  </section>
  </div>
  <div class="cnote">${banner}${waiting}${coachHTML()}</div>
  <section class="dock">
    ${drawPileHTML(b)}
    <div class="hand fan" style="--n:${nH}">${hand || '<span class="hint">Keine Karten</span>'}</div>
    <div class="dright">${discExhHTML(b)}<div class="dbtns">${S.undoPid === GAME.me ? '<button class="undo" data-a="undo" aria-label="Letzte Karte zurücknehmen"><svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg></button>' : ''}<button class="end ${GAME.ui.endArm && Date.now() - GAME.ui.endArm < 3000 ? 'arm' : ''}" data-a="end" ${p.ready || pr || b.queue.length ? 'disabled' : ''}>${GAME.ui.endArm && Date.now() - GAME.ui.endArm < 3000 ? 'Wirklich beenden?' : 'Zug beenden'}</button></div></div>
  </section>
  </main>`;
}
function viewTasks() {
  const S = GAME.S, p = me();
  if (!p || !p.tasks.length) return `${topBar()}<main><div class="party">${partyChips()}</div><h2>Warte auf die anderen …</h2>${S.players.map(x => `<div class="hint">${esc(x.name)}: ${x.tasks.length ? x.tasks.length + ' offen' : 'fertig ✓'}</div>`).join('')}${myItems()}</main>`;
  const t = p.tasks[0], u = GAME.ui; let h = '';
  const deckList = (filter, why, only) => `<div class="choose decklist ${why === 'upgrade' ? 'uplist' : ''}">${p.deck.map((id, j) => { const ok = (!only || only.includes(j)) && (!filter || CARDS[id].t === filter) && (why !== 'upgrade' || CARDS[id].up) && !CARDS[id].noRemove; if (!ok) return '';
    if (why === 'upgrade') { const on = u.upSel === j; return `<div class="upwrap ${on ? 'on' : ''}" data-k="up${j}">${cardHTML(on ? CARDS[id].up : id, { cls: on ? 'psel upflip' : '', data: { a: 'uptoggle', v: j, id } })}${on ? '<span class="upbadge">+</span>' : ''}</div>`; } // Antippen: verbesserte Version zeigen
    return cardHTML(id, { data: { a: 'focus', v: 'D:' + j, id } }); }).join('')}</div>`; // Antippen: groß ansehen, Knopf bestätigt
  switch (t.k) {
    case 'option': {
      const evY = t.src && EVENT_Y[t.src] && IMG[t.src] && EVENT_Y[t.src].length === t.opts.length ? EVENT_Y[t.src] : null;
      if (evY) { // Ereigniskarte: Optionen direkt auf der Karte antippen, darunter bestätigen
        const lock = t.pre && !t.preDone, sel = !lock && u.optSel && u.optSel.src === t.src ? u.optSel.i : null;
        const spots = t.opts.map((o, i) => { const taken = t.diff && S.eventTaken && S.eventTaken[i];
          return `<button class="nspot ${sel === i ? 'sel' : ''} ${taken ? 'taken' : ''} ${lock ? 'locked' : ''}" ${taken || lock ? 'disabled' : `data-a="optsel" data-v="${i}"`} style="top:${evY[i][0] * 100}%;height:${(evY[i][1] - evY[i][0]) * 100}%" aria-label="${esc(o.length ? o.map(oocText).join(' · ') : 'Nichts tun')}"></button>`; }).join('');
        if (t.roll) { h = `<h2>${esc(t.title)}</h2><div class="ncard evcard"><img src="${IMG[t.src]}" alt="">${spots}</div>${rollHTML(t)}`; break; }
        h = `<h2>${esc(t.title)}</h2><div class="ncard evcard"><img src="${IMG[t.src]}" alt="">${spots}${preSpot(t)}</div>${revealHTML(t)}
          ${lock ? preHint(t) : sel != null ? `<p class="nsel">${esc(t.opts[sel].length ? t.opts[sel].map(oocText).join(' · ') : 'Nichts tun')}</p>` : `<p class="hint">${t.opts.length > 1 ? 'Option auf der Karte antippen' : 'Karte antippen'}${t.diff ? ' – jeder Spieler wählt eine andere' : ''}</p>`}
          <button class="big" data-a="opt" data-v="${sel}" ${sel == null ? 'disabled' : ''}>Bestätigen</button>`;
        break;
      }
      if (t.src && NEOW_Y[t.src]) { // Neow-Karte: Optionen direkt auf der Karte antippen, darunter bestätigen
        const lock = t.pre && !t.preDone, sel = !lock && u.optSel && u.optSel.src === t.src ? u.optSel.i : null, ys = NEOW_Y[t.src];
        const spots = t.opts.map((o, i) => ys[i] ? `<button class="nspot ${sel === i ? 'sel' : ''} ${lock ? 'locked' : ''}" ${lock ? 'disabled' : `data-a="optsel" data-v="${i}"`} style="top:${ys[i][0] * 100}%;height:${(ys[i][1] - ys[i][0]) * 100}%" aria-label="${esc(o.map(oocText).join(' · '))}">${IMG[t.src] ? '' : esc(o.map(oocText).join(' · '))}</button>` : '').join('');
        h = `<h2>${esc(t.title)}</h2><div class="ncard ${IMG[t.src] ? '' : 'noimg'}">${IMG[t.src] ? `<img src="${IMG[t.src]}" alt="">` : `<div class="nph">Gabe des Herzens<small>${esc(oocText(NEOW_BASE[0]))} · ${esc(oocText(NEOW_BASE[1]))}</small></div>`}${spots}${preSpot(t)}</div>
          ${lock ? preHint(t) : sel != null ? `<p class="nsel">${esc(t.opts[sel].map(oocText).join(' · '))}</p>` : '<p class="hint">Option auf der Karte antippen</p>'}
          <button class="big" data-a="opt" data-v="${sel}" ${sel == null ? 'disabled' : ''}>Bestätigen</button>`;
        break;
      }
      const src = t.src && (IMG[t.src] ? `<img class="evimg" src="${IMG[t.src]}">` : '');
      if (t.roll) { h = `<h2>${esc(t.title)}</h2>${src}${rollHTML(t)}`; break; }
      if (t.pre && !t.preDone) { h = `<h2>${esc(t.title)}</h2>${src}<button class="big" data-a="pre">Belohnung nehmen: ${esc(t.pre.map(oocText).join(' · '))}</button>`; break; }
      h = `<h2>${esc(t.title)}</h2>${src}${revealHTML(t)}<div class="opts">${t.opts.map((o, i) => { const taken = t.diff && S.eventTaken && S.eventTaken[i]; return `<button class="opt" data-a="opt" data-v="${i}" ${taken ? 'disabled' : ''}>${o.length ? esc(o.map(oocText).join(' · ')) : 'Nichts tun'}${taken ? ' (vergeben)' : ''}</button>`; }).join('')}</div>${t.diff ? '<p class="hint">Jeder Spieler wählt eine andere Option.</p>' : ''}`;
      break;
    }
    case 'loot': { // Belohnungen fallen nacheinander herein, antippen zum Nehmen
      const L = { gold: it => [IMG.T_gold ? `<img src="${IMG.T_gold}" alt="">` : '🪙', `${it.n} Gold`], pot: () => ['<span class="lpot">🧪</span>', 'Trank'], card: () => [pileBack(), 'Kartenbelohnung'], relic: () => ['<span class="lrel">🏺</span>', 'Relikt'], rare: () => [pileBack(), 'Seltene Karte'] };
      const fresh = !FX.lootSeen || FX.lootSeen !== t; FX.lootSeen = t; const ld = FX.vicAt ? Math.max(0, 1650 - (performance.now() - FX.vicAt)) : 0; // erst nach dem Sieg-Banner hereinfallen
      h = `<h2 class="loottitle" style="--ld:${fresh ? Math.round(ld) : 0}ms">${esc(t.title || 'Belohnung')}</h2><div class="loot ${fresh ? 'fresh' : ''}" style="--ld:${Math.round(ld)}ms">${t.items.map((it, i) => { const [ic, lab] = L[it.k](it);
        return `<button class="lootit k-${it.k}" data-a="claim" data-v="${i}" style="--d:${i * 180}ms"><span class="lic">${ic}</span><span class="llab">${esc(lab)}</span></button>`; }).join('')}</div>
        <button data-a="lootdone">${t.items.length ? 'Rest liegen lassen' : 'Weiter'}</button>`; break;
    }
    case 'pickCard': { // alle Karten vollständig nebeneinander, die gewählte zusätzlich groß darunter
      const key = JSON.stringify(t.opts) + (p.tasks.length); if (CAR.key !== key) { CAR.key = key; CAR.i0 = -1; } // anfangs ist keine Karte gewählt
      const si = CAR.i0 >= 0 ? Math.min(CAR.i0, t.opts.length - 1) : -1; CAR.i = si;
      h = `<h2>${esc(t.title || 'Karte wählen')}</h2>${t.opts.length ? `<div class="pickgrid n${t.opts.length}">${t.opts.map((id, i) => cardHTML(id, { cls: i === si ? 'psel' : '', data: { a: 'carfocus', v: i, id } })).join('')}</div>
      ${si >= 0 ? `<div class="pickbig">${cardHTML(t.opts[si], { data: { a: 'cartake', id: t.opts[si] } })}${glossFor(cardLines(t.opts[si]).join(' ')) ? `<div class="pickgl">${glossFor(cardLines(t.opts[si]).join(' '))}</div>` : ''}</div>
      <button class="big" data-a="cartake">Diese Karte nehmen</button>` : '<p class="hint">Karte antippen zum Auswählen</p>'}` : ''}${t.noSkip ? '' : '<button data-a="skip">Überspringen</button>'}`; break;
    }
    case 'pickRelic': h = `<h2>${t.treasure ? 'Schatz' : esc(t.title || 'Relikt')}</h2><div class="choose">${t.opts.map(id => relicHTML(id, `data-a="take" data-v="${id}"`, 'big')).join('')}</div><button data-a="skip">Nicht nehmen${t.treasure ? ' (Saphir-Schlüssel, wenn alle verzichten)' : ''}</button>`; break;
    case 'pickPotion': h = `<h2>Trank</h2><div class="choose">${t.opts.map(id => potionHTML(id, '', 'big')).join('')}</div><button class="big" data-a="take">Nehmen</button> <button data-a="skip">Überspringen</button>`; break;
    case 'potionFull': h = `<h2>Kein Platz für den Trank</h2><div class="choose">${potionHTML(t.id, '', 'big')}</div><p>Gegen welchen tauschen?</p><div class="choose">${p.potions.map((id, i) => potionHTML(id, `data-a="swap" data-v="${i}"`, 'big')).join('')}</div><button data-a="skip">Verwerfen</button>`; break;
    case 'pickBossRelic': h = `<h2>Boss-Relikt</h2><div class="choose">${S.bossOffer.map(id => relicHTML(id, `data-a="take" data-v="${id}"`, 'big')).join('')}</div><button data-a="skip">Keins</button>`; break;
    case 'pickDeck': { if (t.why !== 'upgrade' || (u.upSel != null && !(p.deck[u.upSel] && CARDS[p.deck[u.upSel]].up))) u.upSel = t.why === 'upgrade' ? null : u.upSel;
      h = `<h2>${esc(t.title)}</h2>${t.why === 'upgrade' ? '<p class="hint">Karte antippen: verbesserte Version ansehen, nochmal antippen: zurück.</p>' : ''}${deckList(t.filter, t.why, t.only)}${t.why === 'upgrade' ? `<button class="big" data-a="upgo" ${u.upSel == null ? 'disabled' : ''}>Verbessern</button>` : ''}<button data-a="skip">Überspringen</button>`; break; }
    case 'rest': h = `<h2>Rast</h2>${tableauOf(p, 'mini')}<button class="big" data-a="heal" ${relicPas(p, 'noRest') ? 'disabled' : ''}>Ausruhen <span class="hpgain">${Array.from({ length: 3 + relicPas(p, 'restHeal') }, () => `<img src="${CUBE('hp')}" alt="">`).join('')}</span></button><button data-a="smith" ${relicPas(p, 'noSmith') ? 'disabled' : ''}>Schmieden: Karte verbessern</button><button data-a="nothing">Nichts tun (Rubin-Schlüssel, wenn alle verzichten)</button>`; break;
    case 'shop': { // Händler-Tafel aus dem Mod: oben 3 Relikte (links im Angebot −1), unten 3 Tränke, rechts Karte entfernen und Kartenpreise
      const S2 = S.shop, rem = S.asc >= 8 ? REMOVE_PRICE_A8 : REMOVE_PRICE, X = [[0.028, 0.242], [0.272, 0.485], [0.515, 0.728]];
      const slot = (x, y, inner) => `<div class="sslot" style="left:${x[0] * 100}%;width:${(x[1] - x[0]) * 100}%;top:${y[0] * 100}%;height:${(y[1] - y[0]) * 100}%">${inner}</div>`;
      const rel = S2.relics.map((id, i) => slot(X[i], [0.041, 0.471], id ? `${relicHTML(id, `data-a="focus" data-v="R:${id}"`, 'big')}<span class="sprice ${p.gold < relicPrice(S, i, id) ? 'poor' : ''}">${priceCoin(relicPrice(S, i, id))}</span>` : '')).join('');
      const pot = S2.potions.map((id, i) => slot(X[i], [0.526, 0.959], id ? `${potionHTML(id, `data-a="focus" data-v="P:${id}"`, 'big')}<span class="sprice ${p.gold < POTIONS[id].p ? 'poor' : ''}">${priceCoin(POTIONS[id].p)}</span>` : '')).join('');
      const remSpot = `<button class="sremove ${t.removed ? 'done' : ''} ${u.shopRem ? 'on' : ''}" style="left:75.8%;width:21.4%;top:4.1%;height:43%" ${t.removed || p.gold < rem ? 'disabled' : 'data-a="shopremopen"'} aria-label="Karte entfernen">${t.removed ? '<span>erledigt</span>' : ''}</button>`;
      const board = IMG.SHOPBOARD ? `<div class="shopboard"><img src="${IMG.SHOPBOARD}" alt="">${rel}${pot}${remSpot}</div>`
        : `<h3>Relikte</h3><div class="choose">${S2.relics.map((id, i) => id ? `<div class="buy">${relicHTML(id, `data-a="focus" data-v="R:${id}"`, 'big')}${priceCoin(relicPrice(S, i, id))}</div>` : '').join('')}</div>
           <h3>Tränke</h3><div class="choose">${S2.potions.map(id => id ? `<div class="buy">${potionHTML(id, `data-a="focus" data-v="P:${id}"`, 'big')}${priceCoin(POTIONS[id].p)}</div>` : '').join('')}</div>
           <button ${t.removed || p.gold < rem ? 'disabled' : 'data-a="shopremopen"'}>Karte entfernen (${rem} Gold)${t.removed ? ' – erledigt' : ''}</button>`;
      const others = S.players.filter(q => q !== p);
      h = `<h2>Händler</h2><div class="purse">${coinTokens(p.gold, 'big')}</div>${board}
      ${u.shopRem && !t.removed ? `<h3>Karte entfernen für ${rem} Gold</h3><div class="choose decklist">${p.deck.map((id, j) => CARDS[id].noRemove ? '' : cardHTML(id, { data: { a: 'focus', v: 'D:' + j, id } })).join('')}</div>` : ''}
      <h3>Deine Karten</h3><div class="choose shopcards">${t.cards.map(id => `<div class="buy r-${cardRarity(id)}">${cardHTML(id, { data: { a: 'focus', v: 'C:' + id } })}<span class="sprice ${p.gold < cardPrice(id) ? 'poor' : ''}">${priceCoin(cardPrice(id))}</span></div>`).join('') || '<p class="hint">Alles gekauft.</p>'}</div>
      ${others.length ? `<h3>Gold geben</h3><p class="hint">Mitspieler dürfen deine Käufe mitbezahlen – und du ihre.</p><div class="givegold">${others.map(q => `<button data-a="givegold" data-v="${esc(q.id)}" ${p.gold < 1 ? 'disabled' : ''}>${heroIcon(q)} +1 an ${esc(q.name)}</button>`).join('')}</div>` : ''}
      <button class="big" data-a="leave">Weiter</button>`;
      break;
    }
    default: h = `<button data-a="skip">Weiter</button>`;
  }
  const selfK = ['option', 'loot', 'pickCard', 'pickRelic', 'pickPotion', 'potionFull', 'pickBossRelic'].includes(t.k); /* Ereignisse & Belohnungen: eigenes Tableau mit Werten, Tokens, Relikten, Tränken und Deck */
  return `${topBar()}<main class="tasks ${selfK ? 'withself' : ''}"><div class="party">${partyChips()}</div><div class="tmain">${h}</div>${selfK ? selfPanel(p) : myItems()}</main>`;
}
/* Ascension-Stufen werden pro Gerät freigeschaltet: Sieg über den Akt-3-Boss auf Stufe n schaltet n+1 frei */
const FINAL_ACT = 3;
function ascMax() { try { return Math.max(0, Math.min(13, +localStorage.getItem('ts_ascmax') || 0)); } catch (e) { return 0; } }
function ascUnlock(S) { // gibt die neu freigeschaltete Stufe zurück (oder 0)
  if (S.phase !== 'win' || (S.act || 1) < FINAL_ACT) return 0;
  const n = Math.min(13, S.asc + 1); if (n <= ascMax()) return 0;
  try { localStorage.setItem('ts_ascmax', n); } catch (e) {} return n;
}
function viewEnd() {
  const S = GAME.S; const win = S.phase === 'win';
  const unl = win ? ascUnlock(S) : 0; if (unl) viewEnd.unl = unl;
  return `${topBar()}<main class="start"><h1>${win ? '🏆 Der Turm ist bezwungen!' : '💀 Gefallen'}</h1>${!win ? `<p>Akt ${S.act || 1}</p>` : ''}<p>Räume: ${S.roomCount || 0} · Ascension ${S.asc} · Spielzeit ${fmtRun(S.playMs || 0)}</p>${win && viewEnd.unl ? `<p class="ascnew">🔓 Ascension ${viewEnd.unl} freigeschaltet!</p>` : win && (S.act || 1) < FINAL_ACT ? `<p><small>Neue Ascension-Stufen gibt es für den Sieg über den Akt-3-Boss.</small></p>` : ''}<div class="party">${partyChips()}</div>
  ${GAME.mode !== 'guest' ? '<button class="big" data-a="again">Neue Runde</button>' : ''}<button data-a="leave">Hauptmenü</button></main>`;
}
function viewOverlay() {
  const u = GAME.ui;
  if (u.ping) { const h = pingMenuHTML(); if (h) return h; }
  if (u.lz && GAME.S && GAME.S.phase === 'combat') return `<div class="ov lzov" data-a="close"><div class="lzbox"></div><p class="hint">Tippen zum Schließen</p></div>`; else u.lz = null;
  if (u.focus) { const h = focusHTML(); if (h) return h; }
  if (u.zoom) {
    const z = u.zoom, k = z.slice(0, 2), id = z.slice(2);
    if (k === 'R:' || k === 'P:') {
      const S = GAME.S, p = me(); let btn = '';
      const inC = p && S && S.phase === 'combat';
      if (k === 'R:' && inC) { const r = (p.relics || []).find(x => x.id === id); if (r && relicUsable(S, p, r)) btn = `<p class="hint">Zum Benutzen ${itemTarget('relic', id) ? 'auf ein Monster' : 'aufs Tableau'} ziehen</p>`; }
      if (k === 'P:' && p && u.zoomPot != null && p.potions[u.zoomPot] === id) {
        if (inC && POTIONS[id].a) btn = `<p class="hint">Zum Trinken ${itemTarget('pot', id) ? 'auf ein Monster' : 'aufs Tableau'} ziehen</p>`;
        else if (!inC && POTIONS[id].outOfCombat) btn = `<button class="big" data-a="potout" data-v="${u.zoomPot}">Trinken</button>`;
      }
      return `<div class="ov zoomov" data-a="close">${IMG[id] ? `<img class="zoomimg pop" src="${IMG[id]}">` : `<p class="ztext">${esc(k === 'R:' ? relicText(id) : potionText(id))}</p>`}${btn}</div>`;
    }
    if (k === 'E:') return `<div class="ov" data-a="close">${enemyZoom(id)}</div>`;
    return `<div class="ov zcard" data-a="close">${cardHTML(z, { cls: 'zoom' })}<div class="zside">${IMG[z] ? '' : `<p class="hint">${esc(cardLines(z).join(' · '))}</p>`}${u.zoomHint ? `<p class="zhint">${esc(u.zoomHint)}</p>` : ''}<div class="gloss">${glossFor(cardLines(z).join(' '))}</div></div></div>`;
  }
  if (u.panel === 'log' && GAME.S) return logHTML(GAME.S);
  if (u.pview && GAME.S) { const q = GAME.S.players.find(x => x.id === u.pview); if (!q) { u.pview = null; return ''; }
    const b = q.cb; const hand = b ? `<h4>Hand (${b.hand.length})</h4><div class="ohand open">${b.hand.map(u => cardHTML(b.cards[u], { cls: 'mini' })).join('') || '<span class="hint">leer</span>'}</div>` : '';
    const pw = b && b.powers.length ? `<h4>Kräfte</h4><div class="ohand open">${b.powers.map(id => cardHTML(id, { cls: 'mini' })).join('')}</div>` : '';
    return `<div class="ov scroll" data-a="close"><div class="panel pview"><h3>${heroIcon(q, true)} ${esc(q.name)}</h3>${tableauOf(q, '', 'pv')}${hand}${pw}<h4>Relikte & Tränke</h4><div class="ritems">${(q.relics || []).map(r => relicHTML(r.id, '', 'mini')).join('')}${(q.potions || []).map(id => potionHTML(id, '', 'mini')).join('')}</div>${coinTokens(q.gold)}</div></div>`; }
  if (u.pile) {
    const p = me(), b = p && p.cb; if (!b) { u.pile = null; return ''; }
    const T = { draw: 'Nachziehstapel (ungeordnet)', disc: 'Ablagestapel', exh: 'Exhaust' };
    const ids = u.pile === 'draw' ? b.draw.map(x => b.cards[x]).sort() : (u.pile === 'disc' ? b.disc : b.exh).slice().reverse().map(x => b.cards[x]);
    return `<div class="ov scroll" data-a="close"><h3>${T[u.pile]} (${ids.length})</h3><div class="choose ${u.pile === 'exh' ? 'exhed' : ''}">${ids.map(id => `<div class="pcwrap">${cardHTML(id)}${u.pile === 'exh' ? '<i class="xmark">✕</i>' : ''}</div>`).join('') || '<p class="hint">leer</p>'}</div></div>`;
  }
  if (u.deck) {
    const p = me(); if (!p) return '';
    const list = p.cb ? Object.values(p.cb.cards) : p.deck;
    return `<div class="ov scroll" data-a="close"><h3>Dein Deck (${p.deck.length})</h3><div class="choose decklist">${p.deck.map(id => cardHTML(id)).join('')}</div>${p.cb && p.cb.powers.length ? `<h3>Aktive Kräfte</h3><div class="choose decklist">${p.cb.powers.map(id => cardHTML(id)).join('')}</div>` : ''}</div>`;
  }
  if (u.panel === 'seat' && u.seatFrom) {
    return `<div class="ov scroll"><div class="panel"><h3>Welcher Held bist du?</h3><p class="hint">Dieser Spielstand stammt von einem anderen Gerät. Wähle deinen Platz; die anderen übernehmen ihre Plätze beim Beitreten mit demselben Namen.</p>
      <div class="seats">${u.seatFrom.S.players.map(q => `<button class="opt" data-a="seat" data-v="${esc(q.id)}">${heroIcon(q)} ${esc(q.name)} <small>· ${CHARS[q.ch].label}</small></button>`).join('')}</div><button data-a="close">Abbrechen</button></div></div>`;
  }
  if (u.panel === 'report') {
    return `<div class="ov scroll"><div class="panel report"><h3>🐞 Fehler melden</h3>
      <p class="hint">Was ist passiert, und was hättest du erwartet? Das Ticket enthält automatisch den Spielstand, die letzten Aktionen und Fehlermeldungen – damit lässt sich der Fehler nachstellen.</p>
      <textarea id="reptext" rows="5" placeholder="z. B. Dagger Throw: nach dem Ausspielen konnte ich keine Karte abwerfen …">${esc(u.repText || '')}</textarea>
      <div class="repbtns"><button class="big" data-a="repgh" ${u.repBusy ? 'disabled' : ''}>Ticket auf GitHub öffnen</button></div>
      <p class="hint">Öffnet sich im Standardbrowser. Dort bist du bei GitHub angemeldet – nur noch auf „Create“ tippen. Spielstand und letzte Aktionen stehen schon im Ticket.</p>
      ${u.repMsg ? `<p class="status">${esc(u.repMsg)}</p>` : ''}<p class="hint">Version ${APP_VERSION} · ${REPORT.errs.length} Fehlermeldung(en) seit dem Start</p><button data-a="close">Schließen</button></div></div>`;
  }
  if (u.panel === 'menu') {
    const cfg = importCfg(); const net = LS.get('ts_net', {});
    return `<div class="ov scroll"><div class="panel"><h3>Menü <small class="ver">Version ${APP_VERSION}</small></h3>
    <h4>Bilder aus dem TTS-Mod</h4><p class="hint">Lädt die Kartenbilder direkt von Steam auf dein Gerät (ca. 55 MB Download, WLAN empfohlen). Die App selbst enthält keine Bilder.</p>
    ${IN_ARTIFACT ? '<p class="hint">Hier nicht verfügbar (Testversion in Claude).</p>' : ''}<button data-a="import" ${IN_ARTIFACT || IMPP.on ? 'disabled' : ''}>${IMPP.on ? 'Import läuft …' : 'Bilder importieren'}</button> <button data-a="importmiss" ${IN_ARTIFACT || IMPP.on ? 'disabled' : ''}>Nur fehlende nachladen</button> <label class="file">Mod-Datei wählen<input type="file" id="modfile" accept=".bson,.json"></label> <button data-a="clearimg">Bilder löschen</button>
    ${impHTML()}
    <p class="status">${esc(u.importMsg || (Object.keys(IMG).length ? Object.keys(IMG).length + ' Bilder gespeichert' : 'Keine Bilder – Platzhalter aktiv'))}</p>
    <h4>Anzeige</h4><label class="chk"><input type="checkbox" data-a="coinfo" ${LS.get('ts_coinfo', false) ? 'checked' : ''}> Mitspieler: Hand, Kräfte, Relikte und Tränke unter ihrem Tableau zeigen</label>
    <h4>Spielstand</h4><p class="hint">Wird nach jeder Aktion automatisch gespeichert.${LS.get('ts_save', null) ? ' Zuletzt: ' + saveInfo(LS.get('ts_save', null)) : ''}</p>
    <button data-a="savedl">Herunterladen</button> <label class="file btn">Laden …<input type="file" id="savefile" accept=".json,application/json" hidden></label>${GAME.ui.saveMsg ? `<p class="status">${esc(GAME.ui.saveMsg)}</p>` : ''}
    <h4>Erweitert</h4><label>Steam-Worker-URL (optional)<input id="cfgworker" value="${esc(cfg.worker || '')}" placeholder="https://…workers.dev"></label>
    <label>TURN-API-URL (optional)<input id="cfgturn" value="${esc(net.api || '')}" placeholder="https://…/turn"></label><button data-a="savecfg">Speichern</button>
    <h4>Einstellungen</h4><div class="toggles">${[['sound', 'Sound'], ['vib', 'Vibration'], ['full', 'Vollbild'], ['fast', 'Schnelle Animationen']].map(([k, l]) => `<button class="tog ${SET[k] ? 'on' : ''}" data-a="set" data-v="${k}"><i></i>${l}</button>`).join('')}<button data-a="coachreset">Einsteiger-Hinweise wieder zeigen</button></div>
    ${GAME.S ? '<h4>Spiel</h4><button data-a="leave">Spiel verlassen</button>' : ''}
    <p><button data-a="close">Schließen</button></p></div></div>`;
  }
  return '';
}
function enemyZoom(id) { return `<div class="ezoom">${IMG[id] ? `<img src="${IMG[id]}">` : ''}<h3>${esc(enemyLabel(id))}</h3><p>${esc(enemyPassives(id).join(' · '))}</p></div>`; }

/* ---------- Eingaben ---------- */
// Ziehen: Karten, Tränke und Relikte auf Gegner (Ziel) oder aufs Tableau (ohne Ziel) loslassen.
// Angriffe/Karten mit Ziel gehen nur per Ziehen auf ein Monster.
const DRAG = { el: null, u: null, x0: 0, y0: 0, ghost: null, on: false, justEnded: false };
document.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  const S = GAME.S, p = me(); if (!S || S.phase !== 'combat' || !p || !p.cb || p.cb.prompt || p.ready || p.cb.queue.length) return;
  const sv = e.target.closest('#app .shivtok[data-shiv], #app .shivtok[data-flame]'); if (sv) { Object.assign(DRAG, { el: sv, kind: sv.dataset.flame ? 'flame' : 'shiv', u: null, x0: e.clientX, y0: e.clientY, on: false, pid: e.pointerId }); return; }
  const it = e.target.closest('.irow .pick[data-a="pot"], .irow .pick[data-a="relic"]');
  if (it) Object.assign(DRAG, { el: it, kind: it.dataset.a === 'pot' ? 'pot' : 'relic', u: it.dataset.v, x0: e.clientX, y0: e.clientY, on: false, pid: e.pointerId });
});
function dragNeedsTarget() {
  const p = me(); if (DRAG.kind === 'shiv' || DRAG.kind === 'flame') return true; if (DRAG.kind === 'card') return cardNeedsMonster(p.cb.cards[DRAG.u]);
  return DRAG.kind === 'pot' ? itemTarget('pot', p.potions[+DRAG.u]) : itemTarget('relic', DRAG.u);
}
document.addEventListener('pointermove', e => {
  if (DRAG.el == null || e.pointerId !== DRAG.pid) return;
  const dx = e.clientX - DRAG.x0, dy = e.clientY - DRAG.y0;
  if (!DRAG.on) {
    if (Math.abs(dx) + Math.abs(dy) < 10) return;
    if (DRAG.kind === 'card' && dy > Math.abs(dx)) { DRAG.el = null; return; } // nach unten = abbrechen
    DRAG.on = true; clearTimeout(pressTimer);
    const r = DRAG.el.getBoundingClientRect(), g = DRAG.el.cloneNode(true); g.className += ' dragghost';
    Object.assign(g.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' });
    DRAG.r = r; DRAG.ghost = g; document.body.appendChild(g); DRAG.el.classList.add('dragging');
    DRAG.tgt = dragNeedsTarget(); DRAG.aoe = DRAG.kind === 'card' && cardIsAoe(me().cb.cards[DRAG.u]); document.body.classList.add(DRAG.tgt ? 'drag-enemy' : 'drag-board'); if (DRAG.aoe) document.body.classList.add('drag-aoe');
  }
  e.preventDefault();
  const sc = DRAG.kind === 'card' ? .85 : DRAG.kind === 'shiv' || DRAG.kind === 'flame' ? 1.3 : 1.6;
  DRAG.ghost.style.transform = `translate(${dx}px,${dy}px) scale(${sc}) rotate(${Math.max(-12, Math.min(12, dx / 12))}deg)`;
  const under = document.elementFromPoint(e.clientX, e.clientY);
  document.querySelectorAll('.droph').forEach(x => x.classList.remove('droph'));
  const hit = under && (DRAG.tgt ? (under.closest('.enemy') || (DRAG.aoe && (under.closest('.row.mine') || under.closest('.row.allrow') || under.closest('.field')))) : under.closest(OWN_ZONE));
  if (hit && DRAG.aoe) document.querySelectorAll('#app .row.mine .enemy, #app .row.allrow .enemy').forEach(x => x.classList.add('droph')); // ganze Reihe leuchtet
  else if (hit) hit.classList.add('droph');
  const hk = hit && DRAG.tgt ? (hit.dataset.k || 'row') : null; if (hk !== DRAG.pvk) { DRAG.pvk = hk; dragPreview(hk ? (hit.classList.contains('enemy') ? hit : document.querySelector('#app .row.mine .enemy, #app .row.allrow .enemy')) : null); }
}, { passive: false });
function endDrag(e) {
  if (DRAG.el == null) return; const was = DRAG.on, u = DRAG.u, kind = DRAG.kind;
  document.body.classList.remove('drag-enemy', 'drag-board', 'drag-aoe'); document.querySelectorAll('.droph').forEach(x => x.classList.remove('droph'));
  if (DRAG.el) DRAG.el.classList.remove('dragging'); DRAG.pvk = null; dragPreview(null);
  const g = DRAG.ghost; DRAG.el = null; DRAG.ghost = null; DRAG.on = false;
  if (!was) return;
  DRAG.justEnded = true; setTimeout(() => DRAG.justEnded = false, 50);
  const under = e && e.type === 'pointerup' ? document.elementFromPoint(e.clientX, e.clientY) : null;
  let en = DRAG.tgt && under && under.closest('.enemy'), bd = !DRAG.tgt && under && under.closest(OWN_ZONE);
  if (!en && DRAG.aoe && under && (under.closest('.row.mine') || under.closest('.row.allrow') || under.closest('.field'))) en = document.querySelector('#app .row.mine .enemy, #app .row.allrow .enemy'); // Flächenangriff auf die Reihe
  const target = en ? +en.dataset.v : null;
  if (en || bd) {
    if (g) { g.style.transition = 'transform .18s ease-in, opacity .18s'; g.style.opacity = '0'; g.style.transform += ' scale(.4)'; setTimeout(() => g.remove(), 200); }
    sfx('card'); vib(12);
    const tp = bd && bd.closest('.board[data-pid]') ? bd.closest('.board[data-pid]').dataset.pid : null;
    if (kind === 'shiv') GAME.dispatch({ t: 'shiv', target });
    else if (kind === 'flame') GAME.dispatch({ t: 'hero', a: 'flame', v: target });
    else if (kind === 'card') GAME.dispatch(Object.assign({ t: 'play', u, target }, tp ? { tp } : {}));
    else if (kind === 'pot') GAME.dispatch(Object.assign({ t: 'potion', i: +u, target }, tp ? { tp } : {}));
    else GAME.dispatch({ t: 'relic', id: u, target });
    return;
  }
  if (g) { g.style.transition = 'transform .25s ease-out'; g.style.transform = ''; setTimeout(() => g.remove(), 260); sfx('deny'); } // zurück
}
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('#app')) e.preventDefault(); });
document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
/* ---------- Hand wie in der Handy-Version: gleiten = groß ansehen, antippen = wählen, hochziehen = ausspielen ---------- */
const HAND = { on: false, mode: null, focus: null, pid: null, x0: 0, y0: 0, ghost: null, justEnded: false };
function handEl() { return document.querySelector('#app .hand.fan'); }
function handSlots() { return [...document.querySelectorAll('#app .hand.fan .fs')]; }
function fsUid(fs) { const c = fs && fs.querySelector('.card[data-a="card"]'); return c ? +c.dataset.v : null; }
function slotAt(x) { const h = handEl(); if (!h) return null; const hr = h.getBoundingClientRect(); let best = null, bd = 1e9;
  handSlots().forEach(fs => { const cx = fs.classList.contains('peek') && fs._cx != null ? fs._cx : (r => r.left + r.width / 2)(fs.querySelector('.card').getBoundingClientRect()), d = Math.abs(cx - x); if (d < bd) { bd = d; best = fs; } }); return best; }
function slotAtSticky(x) { /* Fokus wechselt erst, wenn der Finger deutlich näher an der Nachbarkarte ist */
  const cand = slotAt(x), cur = HAND.peekFs; if (!cand || !cur || cand === cur || !cur.isConnected) return cand;
  const cx = fs => fs.classList.contains('peek') && fs._cx != null ? fs._cx : (r => r.left + r.width / 2)(fs.querySelector('.card').getBoundingClientRect());
  const a = cx(cur), c = cx(cand), H = Math.abs(c - a) * 0.35; return Math.abs(x - c) + H < Math.abs(x - a) ? cand : cur; }
function handTip(fs) { // Stichwort-Erklärungen neben der angehobenen Karte
  let t = document.getElementById('peektip'); const uid = fsUid(fs), p = me();
  if (!fs || uid == null || !p || !p.cb) { if (t) t.remove(); return; }
  const g = glossFor(cardLines(p.cb.cards[uid]).join(' ')); if (!g) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('div'); t.id = 'peektip'; document.body.appendChild(t); }
  t.innerHTML = g; const r = fs.querySelector('.card').getBoundingClientRect(), W = window.innerWidth, left = r.left + r.width / 2 < W / 2;
  t.style.top = Math.max(50, r.top) + 'px'; t.style.left = left ? Math.min(W - 170, r.right + 6) + 'px' : ''; t.style.right = left ? '' : Math.min(W - 170, W - r.left + 6) + 'px';
}
function setPeek(fs, quiet) { if (HAND.peekFs === fs) return; if (fs && !fs.classList.contains('peek')) { const r = fs.querySelector('.card').getBoundingClientRect(); fs._cx = r.left + r.width / 2; } HAND.peekFs = fs; handSlots().forEach(x => { x.classList.toggle('peek', x === fs); if (x !== fs) x.style.removeProperty('--px'); });
  if (fs) { const h = handEl(), hr = h.getBoundingClientRect(), cx = hr.left + fs.offsetLeft - (fs.offsetParent === h ? 0 : h.offsetLeft) + fs.offsetWidth / 2, hw = fs.offsetWidth * 1.95 / 2, W = window.innerWidth; // nie über den Rand
    const dx = cx - hw < 4 ? 4 - (cx - hw) : cx + hw > W - 4 ? W - 4 - (cx + hw) : 0; fs.style.setProperty('--px', '0px'); if (dx) fs.style.setProperty('--px', (dx / 1.95).toFixed(1) + 'px'); } HAND.focus = fsUid(fs); if (fs && !quiet) sfx('draw'); requestAnimationFrame(() => handTip(fs)); }
function aimArrow(x0, y0, x1, y1) {
  let a = document.getElementById('aimarrow');
  if (x0 == null) { if (a) a.remove(); return; }
  if (!a) { a = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); a.id = 'aimarrow'; a.innerHTML = '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 3 5z" fill="#ffd35a"/></marker></defs><path class="ab"/><path class="af" marker-end="url(#ah)"/>'; document.body.appendChild(a); }
  const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - Math.abs(x1 - x0) * 0.25 - 40, d = `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`;
  a.querySelector('.ab').setAttribute('d', d); a.querySelector('.af').setAttribute('d', d);
}
function handCanAct() { const S = GAME.S, p = me(); return S && S.phase === 'combat' && p && p.cb && !p.cb.prompt && !p.ready && !p.cb.queue.length; }
document.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  const u = GAME.ui;
  // Antippen außerhalb von Hand/Monstern legt eine gewählte Karte zurück
  if (u.sel != null && !e.target.closest('#app .hand, #app .enemy, #app .row.mine, #app .row.allrow, .ov')) { u.sel = null; render(); }
  const h = e.target.closest('#app .hand.fan');
  if (!h && HAND.keep != null && !e.target.closest('#hzoom')) { HAND.keep = null; HAND.peekFs = undefined; setPeek(null, true); }
  if (!h || !handCanAct() || !handSlots().length) return;
  // liegt der Finger auf der bereits großen Karte, bleibt genau diese im Fokus
  const prevPeek = HAND.peekFs && HAND.peekFs.isConnected && HAND.peekFs.classList.contains('peek') ? HAND.peekFs : null;
  const onPeek = prevPeek && (() => { const r = prevPeek.querySelector('.card').getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; })();
  Object.assign(HAND, { on: true, mode: 'peek', pid: e.pointerId, x0: e.clientX, y0: e.clientY, moved: 0, t0: Date.now(), glide: false });
  if (onPeek) { HAND.peekFs = prevPeek; HAND.focus = fsUid(prevPeek); } else { HAND.peekFs = null; setPeek(slotAt(e.clientX)); }
  e.preventDefault();
});
function handStartDrag(e) {
  const fs = HAND.peekFs, uid = fsUid(fs), p = me(); if (uid == null || !canPlay(GAME.S, p, uid)) return false;
  const card = fs.querySelector('.card'), r = card.getBoundingClientRect(), g = card.cloneNode(true);
  const bw = card.offsetWidth, bh = card.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2; // unskalierte Kartengröße
  g.className += ' handghost'; Object.assign(g.style, { width: bw + 'px', height: bh + 'px', left: (cx - bw / 2) + 'px', top: (cy - bh / 2) + 'px', transform: `scale(${(r.width / bw).toFixed(3)})` }); document.body.appendChild(g);
  HAND.s0 = r.width / bw; HAND.gx0 = e.clientX; HAND.gy0 = e.clientY;
  fs.classList.add('lifted'); setPeek(null); handTip(null); HAND.keep = null; if (GAME.ui.sel != null && GAME.ui.sel !== uid) { GAME.ui.sel = null; handSlots().forEach(x => x.classList.remove('sel')); document.querySelectorAll('#app .prompt [data-a=unsel]').forEach(x => x.closest('.prompt').remove()); }
  const id = p.cb.cards[uid];
  Object.assign(HAND, { mode: 'drag', uid, ghost: g, gw: r.width, gh: r.height, tgt: cardNeedsMonster(id), aoe: cardIsAoe(id), pl: cardTakesPlayer(id) });
  Object.assign(DRAG, { on: true, kind: 'card', u: uid, tgt: HAND.tgt, aoe: HAND.aoe }); // für Scry/Leuchten
  { const sc = document.querySelector('#app .cscroll'); if (sc) { const z = HAND.tgt ? (document.querySelector('#app .row.mine .enemy') ? document.querySelector('#app .row.mine') : document.querySelector('#app .row.allrow')) : document.querySelector('#app .cside .board') || document.querySelector('#app .cside');
    const dh = parseFloat(getComputedStyle(sc.closest('main') || sc).getPropertyValue('--dockh')) || 0; /* Hand liegt über dem unteren Feldrand */
    if (z) { const zr = z.getBoundingClientRect(), s0 = sc.getBoundingClientRect(), sr = { top: s0.top, bottom: s0.bottom - dh }; if (zr.top < sr.top || zr.bottom > sr.bottom) sc.scrollBy({ top: zr.top < sr.top ? zr.top - sr.top - 6 : Math.min(zr.top - sr.top - 6, zr.bottom - sr.bottom + 6), behavior: 'smooth' }); }
    clearInterval(HAND.edge); HAND.edge = setInterval(() => { if (!HAND.on) return clearInterval(HAND.edge); const r0 = sc.getBoundingClientRect(), r = { top: r0.top, bottom: r0.bottom - dh }, y = HAND.ly; if (y == null) return; if (y < r.top + 50) sc.scrollBy(0, -14); else if (y > r.bottom - 40 && y < r.bottom + 10) sc.scrollBy(0, 14); }, 30); } }
  if (HAND.aoe) document.body.classList.add('drag-aoe'); document.body.classList.add(HAND.tgt ? 'drag-enemy' : 'drag-board'); if (!HAND.tgt && !HAND.pl) document.body.classList.add('drag-self'); if (navigator.vibrate) vib(6);
  return true;
}
const PLAYER_TGT = ['blockAny', 'strAnyDie', 'cleanseAny', 'strAny', 'drawAny', 'energyAny']; // nur diese Effekte dürfen einen Mitspieler treffen
function cardTakesPlayer(id) { const s = JSON.stringify((CARDS[id] || {}).e || []); return PLAYER_TGT.some(k => s.includes(`"k":"${k}"`)); }
function handTarget(x, y) { // Monster (bzw. bei Flächenangriff die Reihe) oder für andere Karten der eigene Bereich
  const under = document.elementFromPoint(x, y); if (!under) return null;
  if (!HAND.tgt) { const bd = under.closest('#app .cside .board[data-pid]'); if (bd) return bd.dataset.pid === GAME.me || HAND.pl ? bd : null; /* fremdes Tableau nur für Karten mit Spielerziel (Defend & Co. nur auf sich selbst) */ return under.closest('#app .cside') ? (document.querySelector(`#app .cside .board[data-pid="${GAME.me}"]`) || under.closest('#app .cside')) : null; }
  const en = under.closest('#app .enemy'); if (en) return en;
  if (HAND.aoe && (under.closest('#app .row.mine') || under.closest('#app .row.allrow') || under.closest('#app .field'))) return document.querySelector('#app .row.mine .enemy, #app .row.allrow .enemy');
  return null;
}
document.addEventListener('pointermove', e => {
  if (!HAND.on || e.pointerId !== HAND.pid) return; e.preventDefault();
  const h = handEl(); const top = h ? h.getBoundingClientRect().top : window.innerHeight * .75;
  HAND.ly = e.clientY; HAND.moved = Math.max(HAND.moved || 0, Math.abs(e.clientX - HAND.x0), Math.abs(e.clientY - HAND.y0));
  if (HAND.mode === 'peek') {
    const up = HAND.y0 - e.clientY, side = Math.abs(e.clientX - HAND.x0);
    if (up > 18 && handStartDrag(e)) { } // Hochziehen spielt die fokussierte Karte – kein Fokuswechsel
    else { if (!HAND.glide && side > 14 && up < 10) HAND.glide = true; // nur klar waagerechtes Gleiten wechselt den Fokus
      if (HAND.glide) setPeek(slotAtSticky(e.clientX)); return; }
  }
  const g = HAND.ghost; if (!g) return;
  const t = Math.max(0, Math.min(1, (HAND.gy0 - e.clientY) / 170)), sc = HAND.s0 + (1 - HAND.s0) * t; // beim Hochziehen gleichmäßig kleiner skalieren
  g.style.transform = `translate(${e.clientX - HAND.gx0}px, ${e.clientY - HAND.gy0}px) scale(${sc.toFixed(3)})`;
  const hit = handTarget(e.clientX, e.clientY);
  document.querySelectorAll('.droph').forEach(x => x.classList.remove('droph'));
  if (hit && HAND.aoe) document.querySelectorAll('#app .row.mine .enemy, #app .row.allrow .enemy').forEach(x => x.classList.add('droph')); else if (hit) hit.classList.add('droph');
  g.classList.toggle('ready', !!hit);
  const k = hit && HAND.tgt ? hit.dataset.k : null; if (k !== HAND.pvk) { HAND.pvk = k; dragPreview(k ? hit : null); }
}, { passive: false });
function handEnd(e) {
  if (!HAND.on || (e && e.pointerId !== HAND.pid)) return;
  const mode = HAND.mode, uid = HAND.uid, focus = HAND.focus, g = HAND.ghost, u = GAME.ui, p = me();
  clearInterval(HAND.edge); HAND.ly = null; HAND.on = false; HAND.mode = null; HAND.ghost = null; HAND.pvk = null; HAND.justEnded = true; setTimeout(() => HAND.justEnded = false, 60);
  aimArrow(); handTip(null); dragPreview(null); Object.assign(DRAG, { on: false, kind: null });
  document.querySelectorAll('.droph').forEach(x => x.classList.remove('droph')); document.body.classList.remove('drag-enemy', 'drag-board', 'drag-aoe', 'drag-self');
  const top = handEl() ? handEl().getBoundingClientRect().top : window.innerHeight * .75;
  const x = e && e.clientX, y = e && e.clientY;
  if (mode === 'peek') { // zuletzt fokussierte Karte bleibt groß; Doppeltipp zeigt sie bildschirmfüllend
    handTip(null); HAND.keep = focus;
    const tap = e && e.type === 'pointerup' && focus != null && (HAND.moved || 0) < 12 && Date.now() - HAND.t0 < 450;
    const pr = p && p.cb && p.cb.prompt; if (tap && pr && pr.kind === 'hand') { HAND.keep = null; openFocus('hand', 'H:' + focus); return; } // Abfrage „Karte aus der Hand wählen“: Antippen zeigt die Karte groß, Knopf bestätigt
    if (tap && HAND.lastTap && HAND.lastTap.u === focus && Date.now() - HAND.lastTap.t < 380) { HAND.lastTap = null; handZoom(me().cb.hand.indexOf(focus)); }
    else HAND.lastTap = tap ? { u: focus, t: Date.now() } : null;
    return; }
  let play = false, target = null;
  let tp = null; if (e && e.type === 'pointerup' && mode === 'drag') { const hit = handTarget(x, y); if (hit) { play = true; target = HAND.tgt ? +hit.dataset.v : null; tp = !HAND.tgt && hit.dataset && hit.dataset.pid || null; } }
  if (play) { if (g) { g.style.transition = 'transform .16s ease-in, opacity .16s'; g.style.opacity = '0'; setTimeout(() => g.remove(), 170); } u.sel = null; sfx('card'); vib(12); GAME.dispatch(Object.assign({ t: 'play', u: uid, target }, tp ? { tp } : {})); return; }
  if (g) { g.style.transition = 'transform .22s ease-out'; g.style.transform = `scale(${HAND.s0.toFixed(3)})`; setTimeout(() => { g.remove(); handSlots().forEach(x => x.classList.remove('lifted')); }, 230); sfx('deny'); }
}
document.addEventListener('pointerup', handEnd);
document.addEventListener('pointercancel', handEnd);
/* Handkarte groß: Tipp öffnet, Tipp schließt, Wischen links/rechts blättert */
/* Fokus: Karte/Relikt/Trank groß · Tipp schließt · Wischen blättert · Knopf bestätigt (Shop, Hand-Abfrage, Deck-Auswahl) */
const FOCUS = { swiped: false };
function focusItems() {
  const u = GAME.ui, S = GAME.S, p = me(), f = u.focus; if (!f || !p || !S) return [];
  const t = p.tasks && p.tasks[0];
  if (f.set === 'hand') { const b = p.cb, pr = b && b.prompt; if (!b) return [];
    return b.hand.map(x => ({ key: 'H:' + x, k: 'C', id: b.cards[x], btn: pr && pr.kind === 'hand' ? { label: pr.why || 'Wählen', dis: !pr.only.includes(x), act: { t: 'answer', v: x } } : null })); }
  if (f.set === 'shop' && t && t.k === 'shop') { const S2 = S.shop, out = [], rem = S.asc >= 8 ? REMOVE_PRICE_A8 : REMOVE_PRICE;
    t.cards.forEach(id => { const pr = cardPrice(id); out.push({ key: 'C:' + id, k: 'C', id, btn: { label: `Kaufen · ${pr} Gold`, dis: p.gold < pr, act: { t: 'buyCard', id }, sfx: 'coin' } }); });
    S2.relics.forEach((id, i) => { if (!id) return; const pr = relicPrice(S, i, id); out.push({ key: 'R:' + id, k: 'R', id, btn: { label: `Kaufen · ${pr} Gold`, dis: p.gold < pr, act: { t: 'buyRelic', id }, sfx: 'coin' } }); });
    S2.potions.forEach(id => { if (!id) return; const pr = POTIONS[id].p; out.push({ key: 'P:' + id, k: 'P', id, btn: { label: `Kaufen · ${pr} Gold`, dis: p.gold < pr, act: { t: 'buyPotion', id }, sfx: 'coin' } }); });
    if (u.shopRem && !t.removed) p.deck.forEach((id, j) => { if (!CARDS[id].noRemove) out.push({ key: 'D:' + j, k: 'C', id, btn: { label: `Entfernen · ${rem} Gold`, dis: p.gold < rem, act: { t: 'remove', j }, sfx: 'deny' } }); });
    return f.key && f.key[0] === 'D' ? out.filter(x => x.key[0] === 'D') : out.filter(x => x.key[0] !== 'D'); }
  if (f.set === 'deck' && t && t.k === 'pickDeck') { const lbl = { remove: 'Entfernen', transform: 'Verwandeln', dup: 'Kopieren', duplicate: 'Kopieren' }[t.why] || 'Wählen';
    return p.deck.map((id, j) => ({ j, id })).filter(({ id, j }) => (!t.only || t.only.includes(j)) && (!t.filter || CARDS[id].t === t.filter) && !CARDS[id].noRemove)
      .map(({ id, j }) => ({ key: 'D:' + j, k: 'C', id, btn: { label: lbl, act: { t: 'deck', j }, sfx: t.why === 'remove' ? 'deny' : 'card' } })); }
  return [];
}
function openFocus(set, key) { const u = GAME.ui; u.focus = { set, key, fresh: true }; const L = focusItems(); u.focus.i = Math.max(0, L.findIndex(x => x.key === key)); u.focus.dir = 0; sfx('flip'); render(); }
function focusHTML() {
  const u = GAME.ui, L = focusItems(); if (!L.length) { u.focus = null; return ''; }
  const f = u.focus; f.i = Math.max(0, Math.min(L.length - 1, f.i)); const it = L[f.i], n = L.length;
  const body = it.k === 'C' ? cardHTML(it.id) : it.k === 'R' ? relicHTML(it.id, '', 'big') : potionHTML(it.id, '', 'big');
  const txt = it.k === 'C' ? glossFor(cardLines(it.id).join(' ')) : esc(it.k === 'R' ? relicText(it.id) : potionText(it.id));
  const anim = f.dir > 0 ? 'in-r' : f.dir < 0 ? 'in-l' : f.fresh ? 'in' : ''; const fresh = f.fresh; f.fresh = false; f.dir = 0; /* Animation nur beim Öffnen/Blättern, nicht bei jedem Neuzeichnen */
  return `<div class="ov fov ${fresh ? 'fresh' : ''}" data-a="fclose"><div class="hzc fk-${it.k} ${anim}">${body}</div>${txt ? `<div class="hzg">${txt}</div>` : ''}
    ${n > 1 ? `<div class="hznav"><span class="${f.i > 0 ? '' : 'off'}">‹</span><b>${f.i + 1} / ${n}</b><span class="${f.i < n - 1 ? '' : 'off'}">›</span></div>` : ''}
    ${it.btn ? `<button class="big fgo" data-a="fgo" ${it.btn.dis ? 'disabled' : ''}>${esc(it.btn.label)}${it.btn.dis && /Gold/.test(it.btn.label) ? ' – zu wenig Gold' : it.btn.dis ? ' – nicht möglich' : ''}</button>` : ''}
    <small class="hzhelp">Wischen zum Blättern · Tippen zum Schließen</small></div>`;
}
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.fov')) { FOCUS.x = e.clientX; FOCUS.y = e.clientY; FOCUS.swiped = false; } }, true);
document.addEventListener('pointerup', e => { const ov = e.target.closest && e.target.closest('.fov'); if (!ov || FOCUS.x == null) return;
  const dx = e.clientX - FOCUS.x, dy = e.clientY - FOCUS.y; FOCUS.x = null; const u = GAME.ui;
  if (u.focus && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { FOCUS.swiped = true; setTimeout(() => FOCUS.swiped = false, 350); const n = focusItems().length, j = u.focus.i + (dx < 0 ? 1 : -1);
    if (j >= 0 && j < n) { u.focus.i = j; u.focus.dir = dx < 0 ? 1 : -1; sfx('flip'); render(); } else { const c = ov.querySelector('.hzc'); if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } } } }, true);
function handZoom(i, dir) {
  const p = me(); let ov = document.getElementById('hzoom');
  if (!p || !p.cb || i == null || i < 0 || i >= p.cb.hand.length) { if (ov) ov.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.id = 'hzoom'; document.body.appendChild(ov);
    ov.addEventListener('pointerdown', e => { ov._x = e.clientX; ov._y = e.clientY; e.preventDefault(); });
    ov.addEventListener('pointerup', e => { const dx = e.clientX - (ov._x ?? e.clientX), dy = e.clientY - (ov._y ?? e.clientY), n = me().cb.hand.length;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { const j = ov._i + (dx < 0 ? 1 : -1); if (j >= 0 && j < n) { sfx('flip'); handZoom(j, dx < 0 ? 1 : -1); } else { ov.querySelector('.hzc').classList.add('bump'); setTimeout(() => ov.querySelector('.hzc') && ov.querySelector('.hzc').classList.remove('bump'), 250); } }
      else handZoom(null); });
  }
  ov._i = i; const u = p.cb.hand[i], id = p.cb.cards[u], g = glossFor(cardLines(id).join(' ')), n = p.cb.hand.length;
  ov.innerHTML = `<div class="hzc ${dir > 0 ? 'in-r' : dir < 0 ? 'in-l' : 'in'}">${cardHTML(id)}</div>${g ? `<div class="hzg">${g}</div>` : ''}
    <div class="hznav"><span class="${i > 0 ? '' : 'off'}">‹</span><b>${i + 1} / ${n}</b><span class="${i < n - 1 ? '' : 'off'}">›</span></div><small class="hzhelp">Wischen zum Blättern · Tippen zum Schließen</small>`;
}
let pressTimer = null, longPressed = false;
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card,.enemy,.relic,.potion'); longPressed = false; clearTimeout(pressTimer); if (c && c.closest('.hand')) return;
  if (!c) return;
  pressTimer = setTimeout(() => { longPressed = true;
    if (c.classList.contains('enemy') && c.dataset.v && GAME.S && GAME.S.phase === 'combat' && me() && me().cb) { const r = c.getBoundingClientRect(); GAME.ui.ping = { uid: +c.dataset.v, x: Math.round(e.clientX || r.left + r.width / 2), y: Math.round(e.clientY || r.top + r.height / 2) }; vib(15); sfx('flip'); render(); return; } // Ping-Menü
    const id = (c.classList.contains('relic') ? 'R:' + c.dataset.id : c.classList.contains('potion') ? 'P:' + c.dataset.id : null) || c.dataset.id || (c.classList.contains('enemy') ? 'E:' + aliveEnemies(GAME.S).find(x => String(x.uid) === c.dataset.v).id : null); if (id) { GAME.ui.zoom = id; render(); } }, 480);
});
['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, ev => { if (t !== 'pointermove' || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 6) clearTimeout(pressTimer); }));
document.addEventListener('contextmenu', e => { if (e.target.closest('.card,.enemy')) e.preventDefault(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'ascr') { GAME.dispatch({ t: 'asc', v: +e.target.value }); return; }
  if (e.target.id === 'savefile' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; loadSaveFile(f); return; }
  if (e.target.id === 'modfile' && e.target.files[0]) { const buf = await e.target.files[0].arrayBuffer(); doImport(buf); }
});
document.addEventListener('click', e => {
  if (DRAG.justEnded) return;
  if (longPressed) { longPressed = false; return; }
  const t = e.target.closest('[data-a]');
  if (!t) { const bd = e.target.closest('#app .board[data-pid]'); if (bd && GAME.S && GAME.S.phase === 'combat' && GAME.ui.sel == null) { GAME.ui.lz = `.board[data-pid="${bd.dataset.pid}"]`; sfx('flip'); render(); } return; } // Tippen aufs Tableau: groß mit allen Markern
  const a = t.dataset.a, v = t.dataset.v, S = GAME.S, p = me(), u = GAME.ui;
  const num = x => (isNaN(+x) ? x : +x);
  switch (a) {
    case 'solo': saveName(); startSolo(); break;
    case 'host': { saveName(); const pw = $('#hpw').value.trim(); if (pw.length < 4) return alert('Bitte ein Passwort mit mind. 4 Zeichen wählen.'); startHost(pw); break; }
    case 'join': { saveName(); const c = $('#jc').value.trim(), pw = $('#jpw').value.trim(); if (c.length !== 5) return alert('Code hat 5 Zeichen.'); startGuest(c, pw); break; }
    case 'resume': resume(v || undefined); break;
    case 'ljoin': { saveName(); const r = Object.values(guestRooms()).find(x => x.code === v);
      if (r && r.pw) { startGuest(v, r.pw); break; } // Passwort von früher bekannt
      const jc = $('#jc'), jp = $('#jpw'); if (jc) { jc.value = v; const box = jc.closest('.inkbox'); if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); } if (jp) jp.focus(); }
      break; }
    case 'rejoin': { const r = guestRooms()[v]; if (!r) break; saveName(); startGuest(r.code, r.pw); break; }
    case 'delsave': { const k = v; if (!confirm(k[0] === 'G' ? 'Raum aus der Liste entfernen?' : 'Diesen Spielstand wirklich löschen? Das lässt sich nicht rückgängig machen.')) break;
      if (k[0] === 'G') { const r = guestRooms(); delete r[k]; LS.set('ts_rooms', r); } else { const m = allSaves(); const was = m[k]; delete m[k]; LS.set('ts_saves', m); const cur = LS.get('ts_save', null); if (cur && was && cur.at === was.at) localStorage.removeItem('ts_save'); }
      render(); break; }
    case 'savedl': downloadSave(); break;
    case 'seat': { const sv = u.seatFrom; if (!sv) break; sv.S = replacePid(sv.S, v, GAME.me); startFromSave(sv); break; }
    case 'copy': navigator.clipboard && navigator.clipboard.writeText(v); t.textContent = 'Kopiert ✓'; break;
    case 'start': if (GAME.S.asc > ascMax()) return; GAME.dispatch({ t: 'start' }); break;
    case 'node': { if (FX.walking) break; const n = GAME.S.mapA.nodes.find(x => x.id === v), pw = document.querySelector('#app .pawns');
      const agreed = GAME.S.players.filter(x => x.hp > 0 && x.id !== GAME.me).every(x => (GAME.S.mapA.votes || {})[x.id] === v); // erst laufen, wenn alle dasselbe Feld wollen
      if (!n || !pw || FX.reduce || !agreed) { sfx('card'); GAME.dispatch({ t: 'node', id: v }); break; }
      FX.walking = true; const a = { l: parseFloat(pw.style.left), t: parseFloat(pw.style.top) }, b = { l: n.x * 100, t: n.y * 100 }, N = 6, kf = [];
      for (let i = 0; i <= N; i++) { const f = i / N; kf.push({ left: (a.l + (b.l - a.l) * f) + '%', top: (a.t + (b.t - a.t) * f) + '%', transform: i % 2 ? 'translate(-50%,-112%) rotate(-10deg)' : 'translate(-50%,-90%) rotate(4deg)', offset: f }); }
      kf[N].transform = 'translate(-50%,-90%) rotate(0)';
      pw.animate(kf, { duration: 1000, easing: 'linear', fill: 'forwards' });
      [0, 330, 660].forEach(t => setTimeout(() => sfx('step'), t + 140)); vib(10);
      const tgt = document.querySelector(`#app [data-k="mn${v}"]`); if (tgt) tgt.classList.add('arrive');
      setTimeout(() => { FX.walking = false; GAME.dispatch({ t: 'node', id: v }); }, 1150); break; }
    case 'opt': u.optSel = null; GAME.dispatch({ t: 'opt', i: +v }); break;
    case 'optsel': { const tk = me().tasks[0]; u.optSel = { src: tk && tk.src, i: +v }; render(); break; }
    case 'deckpick': GAME.dispatch({ t: 'deck', j: +v }); break;
    case 'uptoggle': u.upSel = u.upSel === +v ? null : +v; sfx('flip'); render(); break;
    case 'upgo': if (u.upSel != null) { const j = u.upSel; u.upSel = null; sfx('gain'); GAME.dispatch({ t: 'deck', j }); } break;
    case 'swap': GAME.dispatch({ t: 'swap', i: +v }); break;
    case 'smith': GAME.dispatch({ t: 'smith' }); break;
    case 'nothing': GAME.dispatch({ t: 'nothing' }); break;
    case 'leave': if (S && S.phase === 'tasks') GAME.dispatch({ t: 'leave' }); else { u.panel = null; leaveGame(); } break;
    case 'focus': { const t0 = p && p.tasks && p.tasks[0]; openFocus(t0 && t0.k === 'shop' ? 'shop' : 'deck', v); break; }
    case 'fclose': if (FOCUS.swiped || e.target.closest('button')) return; u.focus = null; render(); break;
    case 'fgo': { const it = focusItems()[u.focus ? u.focus.i : -1]; u.focus = null; if (!it || !it.btn || it.btn.dis) { render(); break; } sfx(it.btn.sfx || 'card'); GAME.dispatch(it.btn.act); break; }
    case 'buycard': GAME.dispatch({ t: 'buyCard', id: v }); break;
    case 'buyrelic': GAME.dispatch({ t: 'buyRelic', id: v }); break;
    case 'buypot': GAME.dispatch({ t: 'buyPotion', id: v }); break;
    case 'shopremove': GAME.dispatch({ t: 'remove', j: +v }); break;
    case 'relic': u.zoom = 'R:' + v; render(); break;
    case 'pot': u.zoom = 'P:' + p.potions[+v]; u.zoomPot = +v; render(); break;
    case 'userelic': u.zoom = null; GAME.dispatch({ t: 'relic', id: v }); break;
    case 'usepot': u.zoom = null; GAME.dispatch({ t: 'potion', i: +v }); break;
    case 'potout': { u.zoom = null; GAME.dispatch({ t: 'potionOut', i: +v }); break; }
    case 'card': {
      const uid = +v; const b = p.cb;
      if (b.prompt && b.prompt.kind === 'hand') { openFocus('hand', 'H:' + uid); return; }
      if (HAND.justEnded) return; // Hand-Gesten erledigen Auswahl und Ausspielen
      u.zoom = b.cards[uid]; render(); return;
    }
    case 'pingk': { const pg = u.ping; u.ping = null; if (!pg) break; if (v === 'look') { const en = aliveEnemies(GAME.S).find(x => x.uid === pg.uid); if (en) u.zoom = 'E:' + en.id; render(); break; } GAME.dispatch({ t: 'ping', uid: pg.uid, k: v }); break; }
    case 'pclose': if (e.target.closest('button')) return; u.ping = null; render(); break;
    case 'enemy': {
      const uid = +v; const b = p && p.cb; if (!b) return;
      if (b.prompt && b.prompt.kind === 'enemy') GAME.dispatch({ t: 'answer', v: uid });
      else if (u.sel != null && p.cb.hand.includes(u.sel) && cardNeedsMonster(p.cb.cards[u.sel])) { const sel = u.sel; u.sel = null; sfx('card'); vib(12); GAME.dispatch({ t: 'play', u: sel, target: uid }); }
      else if (u.sel == null) { u.lz = `.enemy[data-v="${uid}"]`; sfx('flip'); render(); } // Tippen: Monsterkarte groß mit allen Markern
      break;
    }
    case 'slime': if (p.cb.prompt && p.cb.prompt.kind === 'slime') GAME.dispatch({ t: 'answer', v: +v }); else { u.zoom = p.cb.slimes.find(s => s.uid === +v).id; render(); } break;
    case 'drawpick': GAME.dispatch({ t: 'answer', v: +v }); break;
    case 'ans': GAME.dispatch({ t: 'answer', v: +v }); break;
    case 'heroact': { const [ha, hv] = String(v).split(':'); GAME.dispatch({ t: 'hero', a: ha, v: hv }); break; }
    case 'hero': GAME.ch = v; LS.set('ts_ch', v); GAME.dispatch({ t: 'char', v }); break;
    case 'pickp': if (p.cb && p.cb.prompt && p.cb.prompt.kind === 'player') GAME.dispatch({ t: 'answer', v }); break;
    case 'stop': GAME.dispatch({ t: 'answer', v: 'stop' }); break;
    case 'ascstep': { const n = Math.max(0, Math.min(13, GAME.S.asc + +v)); if (n !== GAME.S.asc) { sfx('clack'); vib(8); GAME.dispatch({ t: 'asc', v: n }); } break; }
    case 'pwzoom': u.zoom = t.dataset.id; sfx('flip'); render(); break;
    case 'unsel': u.sel = null; render(); break;
    case 'end': { const p = me(), b = p && p.cb; const left = b && b.energy > 0 && b.hand.some(x => canPlay(GAME.S, p, x));
      if (left && !(u.endArm && Date.now() - u.endArm < 3000)) { u.endArm = Date.now(); vib(15); render(); setTimeout(() => { if (u.endArm && Date.now() - u.endArm >= 3000) { u.endArm = null; render(); } }, 3100); break; }
      u.endArm = null; sfx('end'); vib(25); GAME.dispatch({ t: 'end' }); break; }
    case 'undo': GAME.dispatch({ t: 'undo' }); break;
    case 'coach': LS.set('ts_coach', LS.get('ts_coach', 0) + 1); render(); break;
    case 'coachoff': LS.set('ts_coach', 99); render(); break;
    case 'coachreset': LS.set('ts_coach', 0); u.panel = null; render(); break;
    case 'pview': u.pview = v; render(); break;
    case 'coinfo': LS.set('ts_coinfo', !LS.get('ts_coinfo', false)); render(); break;
    case 'set': setSet(v, !SET[v]); if (v === 'full' && SET.full) goFull(); if (v === 'sound' && SET.sound) sfx('coin'); render(); break;
    case 'take': GAME.dispatch({ t: 'take', id: v }); break;
    case 'carfocus': { CAR.i0 = +v; sfx('flip'); render(); break; }
    case 'carfocusOLD': { const car = document.getElementById('car'); const sl = car && car.children[+v]; if (sl && +v !== CAR.i) sl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); break; }
    case 'pre': sfx('coin'); GAME.dispatch({ t: 'pre' }); break;
    case 'rollok': GAME.dispatch({ t: 'rollok' }); break;
    case 'repgh': githubReport(); break;
    case 'shopremopen': u.shopRem = !u.shopRem; render(); break;
    case 'givegold': sfx('coin'); GAME.dispatch({ t: 'giveGold', to: v, n: 1 }); break;
    case 'claim': { const el = e.target.closest('.lootit'); if (el && el.classList.contains('k-gold')) fxCoinBurst(el); else sfx('flip'); if (el) { el.classList.add('taken'); setTimeout(() => GAME.dispatch({ t: 'claim', i: +v }), el.classList.contains('k-gold') ? 450 : 220); } else GAME.dispatch({ t: 'claim', i: +v }); break; }
    case 'lootdone': GAME.dispatch({ t: 'lootdone' }); break;
    case 'cartake': { const t = me().tasks[0]; if (t && CAR.i0 >= 0 && t.opts[CAR.i] != null) { CAR.i = null; GAME.dispatch({ t: 'take', id: t.opts[CAR.i0] }); } break; }
    case 'skip': GAME.dispatch({ t: 'skip' }); break;
    case 'heal': GAME.dispatch({ t: 'heal' }); break;
    case 'again': GAME.dispatch({ t: 'again' }); break;
    case 'deck': u.deck = true; render(); break;
    case 'pile': u.pile = v; render(); break;
    case 'powers': u.deck = true; render(); break;
    case 'panel': u.panel = v; render(); break;
    case 'close': if (e.target.closest('.panel') && e.target !== t) return; u.zoom = null; u.lz = null; u.zoomHint = null; u.deck = false; u.pile = null; u.panel = null; u.pview = null; render(); break;
    case 'import': if (!IMPP.on) doImport(); break;
    case 'importmiss': if (!IMPP.on) doImport(null, true); break;
    case 'clearimg': clearImages().then(() => { u.importMsg = 'Bilder gelöscht'; render(); }); break;
    case 'savecfg': { const c = importCfg(); c.worker = $('#cfgworker').value.trim(); localStorage.setItem(IMPORT_CFG_KEY, JSON.stringify(c)); const n = LS.get('ts_net', {}); n.api = $('#cfgturn').value.trim(); LS.set('ts_net', n); u.importMsg = 'Gespeichert'; render(); break; }
  }
});
function saveName() { const el = $('#nm'); if (el) { GAME.name = el.value.trim().slice(0, 16); LS.set('ts_name', GAME.name); } }
const fmtKB = b => Math.round(b / 1024).toLocaleString('de-DE') + ' KB';
function impText(P) {
  const s = Math.max(0.5, (Date.now() - P.t0) / 1000), rate = P.bytes / s;
  const now = Date.now(), H = impText.h = P.on ? (impText.h || []) : []; // Restzeit aus den letzten ~20 s schätzen
  if (P.on && (!H.length || now - H[H.length - 1][0] > 1000)) { H.push([now, P.frac]); if (H.length > 20) H.shift(); }
  const o = H[0], eta = P.on && o && now - o[0] > 3000 && P.frac > o[1] ? Math.round((now - o[0]) / 1000 * (1 - P.frac) / (P.frac - o[1])) : null;
  const cur = P.on && P.curTot ? ` · Datei ${fmtKB(P.cur)} / ${fmtKB(P.curTot)}` : '';
  return { a: `${Math.floor(P.frac * 100)} %`, b: `${fmtKB(P.bytes)} übertragen · ${fmtKB(rate)}/s` + (eta != null ? ` · noch ca. ${eta < 60 ? eta + ' s' : Math.ceil(eta / 60) + ' min'}` : ''),
    c: P.on ? `${P.step}${cur} · ${P.imgs} Bilder` : `${P.imgs} Bilder in ${Math.round(s)} s` };
}
function impHTML() {
  if (!IMPP.on && !IMPP.t0) return '';
  const t = impText(IMPP);
  return `<div class="impbox ${IMPP.on ? 'on' : 'done'}"><div class="impbar"><i style="width:${(IMPP.frac * 100).toFixed(1)}%"></i><b class="impa">${t.a}</b></div><div class="impb">${t.b}</div><div class="impc">${t.c}</div></div>`;
}
let impRaf = 0;
impTick = P => { if (impRaf) return; impRaf = requestAnimationFrame(() => { impRaf = 0; const box = document.querySelector('.impbox');
  if (!box) { if (GAME.ui.panel === 'menu') render(); return; }
  const t = impText(P); box.className = 'impbox ' + (P.on ? 'on' : 'done'); box.querySelector('.impbar i').style.width = (P.frac * 100).toFixed(1) + '%';
  box.querySelector('.impa').textContent = t.a; box.querySelector('.impb').textContent = t.b; box.querySelector('.impc').textContent = t.c; }); };
async function doImport(buf, onlyMissing) {
  IMPP.onlyMissing = !!onlyMissing;
  const u = GAME.ui; const st = m => { u.importMsg = m; if (u.panel === 'menu') { const s = document.querySelector('.panel .status'); if (s) s.textContent = m; } };
  if (u.panel === 'menu') render(); // Balken einblenden, Knopf sperren
  try { await runImport(st, buf); } catch (e) { st('Fehler: ' + e.message); console.error(e); }
  render();
}

/* ---------- Start ---------- */
loadStoredImages().then(render).then(() => retrimStoredTokens()).then(n => { if (n) render(); }).then(() => retrimStoredCards()).then(n => { if (n) render(); }).then(() => classifyRarity()).then(n => { if (n) render(); });
render();
setTimeout(() => { try { lobbyStart(); } catch (e) { } }, 600); // Vorraum: offene Räume sehen bzw. den eigenen melden
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });


/* ---------- Animationen & Effekte ---------- */
function fxVals() { // vergleichbare Werte aus dem Spielzustand
  const S = GAME.S; if (!S || S.phase !== 'combat' || !S.combat) return null;
  const v = { round: S.combat.round, die: S.combat.die, e: {}, p: {} };
  S.combat.enemies.forEach(e => { v.e[e.uid] = { hp: e.hp, block: e.block || 0, dead: e.hp <= 0 || !!e.gone, poison: e.poison || 0, weak: e.weak || 0, vuln: e.vuln || 0, str: e.str || 0 }; });
  S.players.forEach(p => { v.p[p.id] = { hp: p.hp, block: p.cb ? p.cb.block : 0, energy: p.cb ? p.cb.energy : 0, weak: p.cb ? p.cb.weak || 0 : 0, vuln: p.cb ? p.cb.vuln || 0 : 0, str: p.cb ? p.cb.str || 0 : 0, poison: p.cb ? p.cb.poison || 0 : 0 }; });
  return v;
}
function fxSnap() {
  if (FX.reduce || !GAME.S || GAME.S.phase !== 'combat') return null;
  const r = {}; document.querySelectorAll('#app [data-k]').forEach(el => { const rc = el.getBoundingClientRect(); if (rc.width === 0 && rc.height === 0) return; if (el.closest('.ov')) return; const h = el._held && el._held.an.playState === 'paused' ? el._held : null; r[el.dataset.k] = { rect: rc, html: el.outerHTML, pos: h ? h.pos : el.dataset.pos, loc: el.hasAttribute('data-flip') ? (h ? h.loc : flipLoc(el, rc)) : null }; }); // verdeckte/ausgeblendete Elemente nicht (sonst gleiten Würfel nach dem Schließen von Overlays)
  return { rects: r, vals: FX.prev };
}
function fxLayer() { let l = document.getElementById('fx'); if (!l) { l = document.createElement('div'); l.id = 'fx'; document.body.appendChild(l); } return l; }
function fxFloat(target, text, cls, icon) { // schwebende Zahl (mit Marker-Bild) über einem Element
  const el = typeof target === 'string' ? document.querySelector(`#app [data-k="${target}"]`) : target; if (!el) return;
  const r = el.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'fxnum ' + (cls || ''); f.textContent = text;
  const ic = icon || (/blk/.test(cls || '') && IMG.T_block) || (/gold/.test(cls || '') && IMG.T_gold); if (ic) { const im = document.createElement('img'); im.src = ic; f.appendChild(im); }
  f.style.left = (r.left + r.width / 2 + (Math.random() * 24 - 12)) + 'px'; f.style.top = (r.top + r.height * 0.35) + 'px';
  fxLayer().appendChild(f); setTimeout(() => f.remove(), 1100);
}
function fxGhost(old, cls, ms) { // Kopie eines verschwundenen Elements an alter Stelle
  const g = document.createElement('div'); g.className = 'fxghost ' + cls; g.innerHTML = old.html;
  Object.assign(g.style, { left: old.rect.left + 'px', top: old.rect.top + 'px', width: old.rect.width + 'px', height: old.rect.height + 'px' });
  fxLayer().appendChild(g); setTimeout(() => g.remove(), ms || 700);
}
function fxClass(key, cls, ms) { const el = document.querySelector(`#app [data-k="${key}"]`); if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 500); }
function fxBanner(text) { const b = document.createElement('div'); b.className = 'fxbanner'; b.textContent = text; fxLayer().appendChild(b); setTimeout(() => b.remove(), 1300); }
function fillLiveZoom() { // vergrößerte Live-Kopie von Tableau bzw. Monsterkarte, mit allen Würfeln und Markern
  const box = document.querySelector('#app .lzbox'); if (!box) return;
  const src = [...document.querySelectorAll('#app ' + GAME.ui.lz)].find(x => !x.closest('.ov')); const r = src && src.getBoundingClientRect();
  if (!src || !r.width) { GAME.ui.lz = null; box.closest('.ov').remove(); return; }
  const cl = src.cloneNode(true); [cl, ...cl.querySelectorAll('*')].forEach(x => { ['data-k', 'data-flip', 'data-a', 'data-v', 'id'].forEach(at => x.removeAttribute(at)); x.classList.remove('hit', 'pinged', 'lunge', 'act', 'blocked', 'drag-self', 'tgt', 'hov', 'pulse'); });
  cl.querySelectorAll('.pvw').forEach(x => x.remove());
  const sc = Math.min(window.innerWidth * 0.94 / r.width, (window.innerHeight - 90) * 0.92 / r.height, 4);
  Object.assign(cl.style, { width: r.width + 'px', height: r.height + 'px', margin: 0, position: 'absolute', left: 0, top: 0, transform: `scale(${sc})`, transformOrigin: '0 0', flex: 'none', maxWidth: 'none', maxHeight: 'none' });
  Object.assign(box.style, { width: r.width * sc + 'px', height: r.height * sc + 'px' }); box.innerHTML = ''; box.appendChild(cl);
}
function flipBox(el) { return el.parentElement && el.parentElement.closest('[data-k]'); } // Tableau bzw. Monsterkarte, auf der der Würfel liegt
function flipLoc(el, rc) { const bx = flipBox(el); if (!bx) return null; const br = bx.getBoundingClientRect(); if (!br.width || !br.height) return null; return [(rc.left - br.left) / br.width, (rc.top - br.top) / br.height]; } // Lage relativ zum Tableau (unabhängig von Scrollen und Layout)
function fxPlay(snap) {
  const had = FX.prev, now = fxVals(); const prev = snap && snap.vals; FX.prev = now;
  const first = !FX.booted; FX.booted = true;
  if (now && !had) { if (!first) fxDieRoll(now.die); FX.cbStart = performance.now(); FX.cbActed = false; } // Kampfbeginn: erster Wurf (nicht beim Fortsetzen)
  if (!snap || !now) return;
  const newRound = prev && now.round !== prev.round;
  const dieJob = () => { if (prev && (newRound || now.die !== prev.die)) setTimeout(() => fxDieRoll(now.die, newRound ? 'Neue Runde' : null), 0); }; // Würfel vor dem Nachziehen einreihen
  const old = snap.rects;
  const hurts = (GAME.S.ev || []).filter(e => e.t === 'hurt' && e.pid === GAME.me && e.n > (FX.evSeen || 0)); // Treffer der Monster gegen mich (werden gleich nacheinander gezeigt)
  // 1) Würfel gleiten – nur wenn sich ihr Wert ändert. Erst Energie, dann Anzeige (Schaden, Block, Gift …), dann Leben/Schild
  const grpA = [], grpC = [];
  document.querySelectorAll('#app [data-flip]').forEach(el => {
    const o = old[el.dataset.k]; if (!o) return; const cube = el.classList.contains('cube');
    if (cube && el.dataset.pos != null && o.pos === el.dataset.pos) return; // gleicher Wert: nie bewegen, egal ob gescrollt oder das Layout sich verschiebt
    if (cube && !fxLive()) return; // Aufbau: Würfel stehen sofort auf ihren Feldern
    const n = el.getBoundingClientRect(), bx = flipBox(el), ob = bx && old[bx.dataset.k];
    let dx, dy;
    if (o.loc && bx && ob) { const br = bx.getBoundingClientRect(); dx = o.loc[0] * br.width - (n.left - br.left); dy = o.loc[1] * br.height - (n.top - br.top); } // auf dem Tableau gemessen
    else if (cube) return; else { dx = o.rect.left - n.left; dy = o.rect.top - n.top; }
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    let base = getComputedStyle(el).transform; if (base === 'none') base = '';
    const kf = [{ transform: `translate(${dx}px,${dy}px) ${base}` }, { transform: base || 'none' }];
    if (!cube) { el.animate(kf, { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' }); return; }
    const step = Math.max(8, n.width * 0.95), dur = Math.min(1800, Math.max(450, Math.hypot(dx, dy) / step * 230)) * FXS();
    const an = el.animate(kf, { duration: dur, easing: 'cubic-bezier(.3,.4,.35,1)', fill: 'backwards' }); an.pause(); // wartet auf der alten Stelle, bis es dran ist
    el._held = { an, pos: o.pos, loc: o.loc };
    (/^cE/.test(el.dataset.k) ? grpA : grpC).push([an, dur]);
  });
  const run = (g) => { if (!g.length) return; let m = 0; g.forEach(([an, d]) => { if (an.playState !== 'paused') return; try { an.play(); } catch (e) { } m = Math.max(m, d); }); if (m > 60 && GAME.S && GAME.S.phase === 'combat') sfxSlide(m / 1000); };
  const span = g => g.reduce((m, x) => Math.max(m, x[1]), 0) / FXS();
  const floats = () => fxValueFloats(prev, now, old, newRound, hurts);
  if (hurts.length) { // Monsterzug: Angriffe → Gesamtschaden/geblockt → Würfel → neue Runde (Würfelwurf, Energie)
    fxqLater(() => { floats(); setTimeout(() => run(grpC), 650 * FXS()); }, 650 + span(grpC) * 0.7);
    dieJob(); fxqLater(() => run(grpA), span(grpA) * 0.8);
  } else { // Karte gespielt: Energie → Anzeige → Leben/Schild
    dieJob();
    fxqLater(() => run(grpA), grpA.length ? span(grpA) * 0.85 : 0);
    fxqLater(() => floats(), fxHasFloats(prev, now, newRound) ? 620 : 0);
    fxqLater(() => run(grpC), span(grpC) * 0.6);
  }
  // 2) Handkarten: neu gezogene fächern ein, ausgespielte fliegen weg
  const handNow = [...document.querySelectorAll('#app .hand [data-k^="h"]')];
  const drawnNow = handNow.filter(el => !old[el.dataset.k]);
  if (drawnNow.length) { drawnNow.forEach(el => el.classList.add('pre'));
    fxqLater(() => drawnNow.forEach((el, k) => { el.classList.remove('pre'); el.style.animationDelay = (k * 110 * FXS()) + 'ms'; el.classList.add('drawn'); el.addEventListener('animationend', () => el.classList.remove('drawn'), { once: true }); setTimeout(() => sfx('draw'), k * 110); }), drawnNow.length * 110 + 450); }
  const gone = Object.keys(old).filter(key => /^h\d+$/.test(key) && !document.querySelector(`#app [data-k="${key}"]`));
  gone.forEach((key, i) => fxGhost(old[key], gone.length <= 2 ? 'played' : 'discarded', 650));
}
function fxHasFloats(prev, now, newRound) { if (!prev) return false;
  for (const uid in now.e) { const a = prev.e[uid], b = now.e[uid]; if (!a) continue; if (a.hp !== b.hp || b.block > a.block || (!newRound && b.block < a.block) || (b.dead && !a.dead) || ST_FX.some(k => (b[k] || 0) > (a[k] || 0))) return true; }
  const m = now.p[GAME.me], pm = prev.p[GAME.me]; return !!(m && pm && (m.hp !== pm.hp || m.block > pm.block || ST_FX.some(k => (m[k] || 0) > (pm[k] || 0)))); }
const ST_FX = ['poison', 'weak', 'vuln', 'str'];
const ST_NAME = { poison: 'Gift', weak: 'Schwach', vuln: 'Verwundbar', str: 'Stärke' };
function fxValueFloats(prev, now, old, newRound, hurts) { // Gesamtwerte als Symbol + Zahl, bevor die Würfel losgehen
  if (!prev || !now) return;
  // Gegner: Treffer, Block, Statusmarker, Tod
  for (const uid in now.e) {
    const a = prev.e[uid], b = now.e[uid]; if (!a) continue; const key = 'e' + uid;
    if (b.hp < a.hp) { fxFloat(key, '−' + (a.hp - b.hp), 'dmg big'); fxClass(key, 'hit', 450); sfx('hit'); vib(18); }
    if (b.hp > a.hp) fxFloat(key, '+' + (b.hp - a.hp), 'heal');
    if (b.block > a.block) { fxFloat(key, '+' + (b.block - a.block), 'blk'); sfx('block'); }
    if (b.block < a.block && !b.dead && !newRound) { fxFloat(key, '−' + (a.block - b.block), 'blk'); sfx('shield'); if (b.hp === a.hp) { fxClass(key, 'blocked', 450); vib(10); } } // Schild hat (teilweise) abgefangen
    ST_FX.forEach((k, i) => { const d = (b[k] || 0) - (a[k] || 0); if (d > 0 && !b.dead) setTimeout(() => fxFloat(key, '+' + d, 'st', IMG['T_' + k]), 90 * (i + 1)); });
    if (b.dead && !a.dead && old[key]) fxGhost(old[key], 'dying', 800);
  }
  // Eigene Werte
  const mine = now.p[GAME.me], pm = prev.p[GAME.me]; if (!mine || !pm) return;
  if (hurts && hurts.length) { // Summe aller Treffer dieses Monsterzugs
    const dmg = hurts.reduce((t, e) => t + (e.dmg || 0), 0), blk = hurts.reduce((t, e) => t + (e.blk || 0), 0);
    if (blk) { fxFloat('board', '−' + blk, 'blk big'); sfx('shield'); }
    if (dmg) { setTimeout(() => fxFloat('board', '−' + dmg, 'dmg big'), blk ? 160 : 0); vib([40, 30, 60]); } else if (blk) fxClass('cB', 'pulse', 500);
    const other = (pm.hp - mine.hp) - dmg; if (other > 0) setTimeout(() => fxFloat('board', '−' + other, 'dmg'), 320);
  } else {
    if (mine.hp < pm.hp) { fxFloat('board', '−' + (pm.hp - mine.hp), 'dmg big'); document.body.classList.remove('hurt'); void document.body.offsetWidth; document.body.classList.add('hurt'); setTimeout(() => document.body.classList.remove('hurt'), 600); }
  }
  if (mine.hp > pm.hp) fxFloat('board', '+' + (mine.hp - pm.hp), 'heal');
  if (mine.block > pm.block) fxFloat('cB', '+' + (mine.block - pm.block), 'blk');
  ST_FX.forEach((k, i) => { const d = (mine[k] || 0) - (pm[k] || 0); if (d > 0) setTimeout(() => fxFloat('board', '+' + d, 'st', IMG['T_' + k]), 90 * (i + 1)); });
}


/* ---------- Belohnungs-Karussell: eine Karte groß, Nachbarn halb verdeckt, seitlich wischen ---------- */
function initCarousel() { if (!document.querySelector('.pickgrid')) CAR.key = null; }


/* ---------- Monster immer ganz zeigen: Karten verkleinern statt abschneiden ---------- */
const TOK_K = 0.2;
/* ---------- Rand des Spielplans (Kreise für die Helden) ---------- */
const EDGE = { x: 0.888, y: [0.244, 0.464, 0.679, 0.896], d: 0.134, x0: 0.8, x1: 0.985, band: [0.29, 0.42] };
const EDGE_ART = {};
function edgeArt(act) { // Ausschnitte aus dem Spielplan: Steinstreifen (kachelbar) und die vier Kreise
  const key = 'MAP' + act, src = IMG[key]; if (!src) return null;
  const c = EDGE_ART[act]; if (c && c.src === src) return c.ready ? c : null;
  EDGE_ART[act] = { src, ready: false };
  const im = new Image(); im.onload = () => { try {
    const W = im.naturalWidth, H = im.naturalHeight, sx = EDGE.x0 * W, sw = (EDGE.x1 - EDGE.x0) * W, out = 96, k = out / sw;
    const by0 = EDGE.band[0] * H, bh = (EDGE.band[1] - EDGE.band[0]) * H, th = Math.round(bh * k);
    const t = document.createElement('canvas'); t.width = out; t.height = th * 2; const g = t.getContext('2d');
    g.drawImage(im, sx, by0, sw, bh, 0, 0, out, th); g.save(); g.translate(0, th * 2); g.scale(1, -1); g.drawImage(im, sx, by0, sw, bh, 0, 0, out, th); g.restore(); // gespiegelt → nahtlos
    const circ = EDGE.y.map(y => { const cv = document.createElement('canvas'); cv.width = cv.height = out; cv.getContext('2d').drawImage(im, sx, y * H - sw / 2, sw, sw, 0, 0, out, out); return cv.toDataURL('image/jpeg', 0.85); });
    Object.assign(EDGE_ART[act], { ready: true, tile: t.toDataURL('image/jpeg', 0.85), circ, ratio: th * 2 / out }); render();
  } catch (e) { console.warn('Rand', e); } };
  im.src = src; return null;
}
const PRE_Y = { '58_13': [0.655, 0.73] }; // Vorab-Belohnung auf der Karte (Neow: Band über den Optionen)
function preY(src) { return PRE_Y[src] || (/^3081_/.test(src) ? [0.632, 0.703] : /^39_/.test(src) ? [0.59, 0.668] : null); }
function preSpot(t) { if (!t.pre || t.preDone) return ''; const y = preY(t.src); if (!y) return '';
  return `<button class="nspot npre" data-a="pre" style="top:${y[0] * 100}%;height:${(y[1] - y[0]) * 100}%" aria-label="${esc(t.pre.map(oocText).join(' · '))}">${IMG[t.src] ? '' : esc(t.pre.map(oocText).join(' · '))}</button>`; }
function preHint(t) { return `<p class="hint">Zuerst die Belohnung antippen: ${esc(t.pre.map(oocText).join(' · '))}</p>${preY(t.src) ? '' : `<button class="big" data-a="pre">Belohnung nehmen</button>`}`; }
function rollHTML(t) { // Würfelergebnis auf der Ereigniskarte, Folgen erst nach „Weiter“
  const p = me(), o = resolveRolls(GAME.S, p, t.opts[t.roll.i], t.roll.d), txt = o.length ? o.map(oocText).join(' · ') : 'Nichts passiert';
  return `<div class="rollres"><span class="rdie">${dieFace(t.roll.d).replace('data-k="die"', '')}</span><div><b>${t.roll.party ? 'Gruppe würfelt' : 'Gewürfelt'}: ${t.roll.d}</b><p>${esc(txt)}</p></div></div><button class="big" data-a="rollok">Weiter</button>`; }
function revealHTML(t) { // vom Ereignis sofort aufgedeckte Karten/Relikte
  const p = me(); if (!p) return '';
  if (t.rev && t.rev.length) return `<div class="evrev"><h4>Aufgedeckt</h4><div class="pickgrid n${Math.min(4, t.rev.length)}">${t.rev.map(j => p.deck[j] ? cardHTML(p.deck[j], { data: { id: p.deck[j] } }) : '').join('')}</div></div>`;
  if (t.revRelics && GAME.S.evRelics) return `<div class="evrev"><h4>Aufgedeckt für die Gruppe</h4><div class="choose">${GAME.S.evRelics.map(id => relicHTML(id, '', 'big')).join('')}</div></div>`;
  return ''; }
function pickWrap(q, pr, html) { const ok = pr && pr.kind === 'player' && q.hp > 0 && !(pr.notSelf && q.id === GAME.me); return ok ? `<div class="ppick" data-a="pickp" data-v="${q.id}">${html}</div>` : html; }
function coInfoHTML(q) { // Mitspieler-Details direkt unter seinem Tableau (wie die Spieleransicht beim Antippen des Symbols)
  const b = q.cb; if (!b) return '';
  const row = (lbl, html) => html ? `<div class="corow"><span class="rlab">${lbl}</span><div class="cocards">${html}</div></div>` : '';
  return `<div class="coinfo" data-a="pview" data-v="${q.id}">${row(`Hand ${b.hand.length}`, b.hand.map(x => cardHTML(b.cards[x], { cls: 'mini' })).join('') || '<span class="hint">leer</span>')}${row('Kräfte', b.powers.map(id => cardHTML(id, { cls: 'mini' })).join(''))}${row('Relikte · Tränke', (q.relics || []).map(r => relicHTML(r.id, '', 'mini')).join('') + (q.potions || []).map(id => potionHTML(id, '', 'mini')).join(''))}</div>`;
}
/* ---------- Pings auf Monstern ---------- */
const PINGS = { help: ['🆘', 'Hilfe'], atk: ['⚔️', 'Angriff'], vuln: ['', 'Verwundbar'], weak: ['', 'Schwach'], poison: ['', 'Gift'] };
function pingIcon(k) { const t = { vuln: 'vuln', weak: 'weak', poison: 'poison' }[k]; return t && IMG['T_' + t] ? `<img src="${IMG['T_' + t]}" alt="">` : (PINGS[k][0] || { vuln: '💔', weak: '🗡️', poison: '☠️' }[k]); }
function pingMarks(S, e) { const L = (S.combat && S.combat.pings || []).filter(x => x.uid === e.uid); if (!L.length) return '';
  return `<div class="pings">${L.map(x => { const q = S.players.find(p => p.id === x.pid) || {}; const col = (CHARS[q.ch] || {}).color || '#f3d27a';
    return `<span class="ping k-${x.k}" style="--pc:${col}" title="${esc((q.name || '') + ': ' + PINGS[x.k][1])}"><i>${pingIcon(x.k)}</i><b>${esc((q.name || '?').slice(0, 8))}</b></span>`; }).join('')}</div>`; }
function pingMenuHTML() {
  const pg = GAME.ui.ping, S = GAME.S; if (!pg || !S || !S.combat || !aliveEnemies(S).some(x => x.uid === pg.uid)) { GAME.ui.ping = null; return ''; }
  const mine = (S.combat.pings || []).some(x => x.uid === pg.uid && x.pid === GAME.me);
  const opts = ['help', 'atk', 'vuln', 'weak', 'poison'].map(k => [k, pingIcon(k), PINGS[k][1]]).concat([['look', '🔍', 'Ansehen']], mine ? [['clear', '✕', 'Entfernen']] : []);
  const W = window.innerWidth, H = window.innerHeight, R = 92, cx = Math.max(R + 34, Math.min(W - R - 34, pg.x)), cy = Math.max(R + 60, Math.min(H - R - 40, pg.y));
  const btns = opts.map(([k, ic, lb], i) => { const a = -Math.PI / 2 + (i - (opts.length - 1) / 2) * (Math.PI * 1.55 / Math.max(1, opts.length - 1)) * 1.0, x = cx + R * Math.cos(a) * 1.15, y = cy + R * Math.sin(a) + 30;
    return `<button class="pbtn k-${k}" data-a="pingk" data-v="${k}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><i>${ic}</i><span>${lb}</span></button>`; }).join('');
  return `<div class="ov pingov" data-a="pclose"><span class="pcenter" style="left:${cx}px;top:${cy + 30}px"></span>${btns}</div>`;
}
function edgeStrip(S, list) { // linker Rand einer Kampfreihe: Stück vom Spielplan-Rand mit dem Kreis des Helden
  const art = edgeArt(S.act || 1);
  const pr = me() && me().cb && me().cb.prompt, pick = q => pr && pr.kind === 'player' && q.hp > 0 && !(pr.notSelf && q.id === GAME.me);
  const slots = list.map(([q, i]) => `<span class="rslot ${pick(q) ? 'pickable' : ''} ${q.id === GAME.me ? 'mine' : ''}" data-a="${pick(q) ? 'pickp' : 'pview'}" data-v="${q.id}" style="${art ? `background-image:url(${art.circ[i % 4]})` : ''}">${heroIcon(q, true)}</span>`).join('');
  return `<div class="rstrip ${art ? 'art' : ''}" style="${art ? `background-image:url(${art.tile})` : ''}">${slots}</div>`;
}
function fitField() {
  const W = window.innerWidth, land = W > window.innerHeight && W >= 560;
  document.querySelectorAll('#app .cfield .elist').forEach(l => {
    const ens = [...l.querySelectorAll(':scope > .enemy')]; if (!ens.length) return;
    const n = ens.length, gap = 6, avail = l.clientWidth - 2, cols = land ? Math.min(n, 3) : Math.min(n, 2);
    const boss = ens.some(e => e.classList.contains('boss'));
    const cap = land ? 240 : n === 1 ? Math.min(W * (boss ? 0.72 : 0.64), boss ? 300 : 260) : 230;
    const C = land ? 3 : 2, w = Math.max(60, Math.min(land ? 240 : 230, (avail - gap * (C - 1)) / C)); // feste Größe, unabhängig von der Anzahl
    ens.forEach(e => { const im = e.querySelector('.eimg img'), ar = im && im.naturalWidth ? im.naturalHeight / im.naturalWidth : (e.classList.contains('boss') ? 0.69 : 1.4);
      const tok = (cw0, a) => e.style.setProperty('--tok', (TOK_K * (a < 1 ? cw0 * a / 1.4 : cw0)).toFixed(1) + 'px'); // Marker ≈ 1/5 der Kartenbreite wie am Tisch (Querformat: nach Höhe)
      if (!e.classList.contains('hpb')) { e.style.width = w.toFixed(1) + 'px'; e.style.removeProperty('--cw'); tok(w, ar); return; }
      const k = ar * 402 / 1323; // Breite der HP-Tafel je Kartenbreite (gleiche Höhe wie die Karte)
      const wide = e.classList.contains('boss') || ar < 1; // Querformat-Karten (Bosse, Boss-Beschwörungen) doppelt breit
      const cw = wide ? Math.min(2 * w + gap, (avail - 4) / (1 + k)) : Math.min(w, (avail - 4) / (1 + k));
      tok(cw, ar); e.style.setProperty('--cw', cw.toFixed(1) + 'px'); e.style.width = (cw * (1 + k) + 3).toFixed(1) + 'px';
      if (im && !im.naturalWidth) im.addEventListener('load', () => requestAnimationFrame(fitField), { once: true }); });
  });
}
window.addEventListener('resize', () => requestAnimationFrame(fitField));

/* ---------- Sieg & Erhalt-Animationen ---------- */
function fxMine() { const p = me(); if (!p || !p.deck) return null; return { deck: p.deck.slice(), relics: (p.relics || []).map(r => r.id), pots: (p.potions || []).slice(), gold: p.gold, maxHp: p.maxHp }; }
function fxMinus(a, b) { const c = {}; b.forEach(x => c[x] = (c[x] || 0) + 1); return a.filter(x => c[x] ? (c[x]--, false) : true); }
function fxPhase() {
  const S = GAME.S, ph = S ? S.phase : null, mine = fxMine();
  const prevPh = FX.ph, prev = FX.mine; FX.ph = ph; FX.mine = mine;
  if (FX.reduce || !S || !prevPh || prevPh === 'lobby') return;
  if (prevPh === 'combat' && ph !== 'combat' && ph !== 'lose') fxVictory(ph === 'win');
  if (!prev || !mine) return;
  const delay = 0;
  let cards = fxMinus(mine.deck, prev.deck), gone = fxMinus(prev.deck, mine.deck); const rels = fxMinus(mine.relics, prev.relics), pots = fxMinus(mine.pots, prev.pots);
  const ups = []; gone = gone.filter(id => { const u = CARDS[id] && CARDS[id].up, k = u ? cards.indexOf(u) : -1; if (k < 0) return true; cards.splice(k, 1); ups.push(u); return false; }); // Verbesserung ≠ Entfernen
  gone.forEach(id => fxq(() => fxRemove(id), 1500));
  const items = [...ups.map(id => ['up', id]), ...cards.map(id => ['card', id]), ...rels.map(id => ['relic', id]), ...pots.map(id => ['pot', id])];
  items.forEach(([k, id]) => fxq(() => fxGain(k, id), 1250));
  if (mine.gold > prev.gold) fxq(() => fxFloat(document.querySelector(`#app .board[data-pid="${GAME.me}"]`) || document.querySelector('#app header'), '+' + (mine.gold - prev.gold), 'gold big', IMG.T_gold) || sfx('coin'), 650);
  if (mine.maxHp > prev.maxHp) fxq(() => fxFloat(document.querySelector(`#app .board[data-pid="${GAME.me}"]`) || document.querySelector('#app header'), '+' + (mine.maxHp - prev.maxHp), 'heal big'), 650);
}
function fxCoinBurst(el) { // Münzen springen aus der Belohnung nach oben
  const r = el.getBoundingClientRect(), L = fxLayer(); sfx('coin'); setTimeout(() => sfx('coin'), 140); vib(15);
  for (let i = 0; i < 9; i++) { const c = document.createElement('div'); c.className = 'fxcoin'; if (IMG.T_gold) c.innerHTML = `<img src="${IMG.T_gold}" alt="">`;
    c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.top + r.height / 2) + 'px'; c.style.setProperty('--dx', ((Math.random() - .5) * 220).toFixed(0) + 'px'); c.style.setProperty('--dy', (-120 - Math.random() * 260).toFixed(0) + 'px'); c.style.animationDelay = (i * 35) + 'ms';
    L.appendChild(c); setTimeout(() => c.remove(), 1200); } }
function fxVictory(final) { FX.vicAt = performance.now(); fxq(() => fxVictoryNow(final), final ? 2500 : 1700); }
function fxVictoryNow(final) {
  const v = document.createElement('div'); v.className = 'fxwin' + (final ? ' final' : '');
  v.innerHTML = `<div class="rays"></div><div class="wtxt">${final ? 'Akt geschafft!' : 'Sieg!'}</div>${Array.from({ length: final ? 40 : 24 }, (_, i) => `<i style="--a:${(i * 137.5) % 360}deg;--d:${0.6 + (i % 5) * 0.12}s;--r:${90 + (i * 37) % 120}px"></i>`).join('')}`;
  fxLayer().appendChild(v); setTimeout(() => v.remove(), final ? 2600 : 1800); sfx('win'); vib([30, 40, 30, 40, 80]);
}
function fxGain(kind, id) { // Gewinn erscheint groß in der Mitte und wandert verkleinert an seinen Platz
  const isCard = kind === 'card' || kind === 'up';
  const html = isCard ? cardHTML(id) : kind === 'relic' ? relicHTML(id, '', 'big') : potionHTML(id, '', 'big');
  const g = document.createElement('div'); g.className = 'fxgain k-' + kind; g.innerHTML = `${html}<span class="glbl">${kind === 'up' ? '⬆ Verbessert' : kind === 'card' ? '+ Karte' : kind === 'relic' ? '+ Relikt' : '+ Trank'}</span>`;
  fxLayer().appendChild(g); sfx('gain');
  const dest = isCard ? document.querySelector('#app [data-a="deck"]') : document.querySelector(`#app .${kind === 'relic' ? 'relic' : 'potion'}[data-id="${id}"]`) || document.querySelector('#app .itemrows, #app .items, #app .chip.me');
  const W = window.innerWidth, H = window.innerHeight, gr = g.getBoundingClientRect(), cx = W / 2, cy = H * 0.45;
  const item = g.firstElementChild, ir = item.getBoundingClientRect(); // Karte selbst (ohne Beschriftung)
  let tx = 0, ty = H * 0.45, ts = 0.25;
  if (dest) { const r = dest.getBoundingClientRect(); tx = r.left + r.width / 2 - cx; ty = r.top + r.height / 2 - cy; ts = Math.max(0.08, Math.min(1, Math.min(r.width / ir.width, r.height / ir.height))); }
  const lbl = g.querySelector('.glbl');
  g.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.06)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
  setTimeout(() => {
    if (lbl) lbl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
    g.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${ts})` }], { duration: 560, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    setTimeout(() => { g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' }); setTimeout(() => g.remove(), 95);
      if (dest) { dest.classList.remove('gotit'); void dest.offsetWidth; dest.classList.add('gotit'); } }, 560);
  }, 950);
}
function fxAutoPlay(id, ex, pid) { // Karte kommt vom Nachziehstapel, wird groß gezeigt und ausgespielt (oder exhausted)
  const who = pid !== GAME.me ? ((GAME.S.players.find(q => q.id === pid) || {}).name || '') + ': ' : '';
  const g = document.createElement('div'); g.className = 'fxgain fxauto' + (ex ? ' fxrem' : ''); g.innerHTML = `${cardHTML(id)}<span class="glbl">${esc(who)}${ex ? '✕ Oberste Karte – exhausted' : '▶ Oberste Karte gespielt'}</span>`;
  fxLayer().appendChild(g); sfx('draw');
  const src = document.querySelector('#app .pile.drawp'), W = window.innerWidth, H = window.innerHeight;
  let fx = 0, fy = H * 0.4; if (src && pid === GAME.me) { const r = src.getBoundingClientRect(); fx = r.left + r.width / 2 - W / 2; fy = r.top + r.height / 2 - H * 0.45; }
  g.animate([{ transform: `translate(calc(-50% + ${fx}px), calc(-50% + ${fy}px)) scale(.2) rotateY(90deg)`, opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.05)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.2,1.1,.4,1)', fill: 'forwards' });
  const out = () => { g.animate(ex ? [{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'brightness(2) blur(6px)' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => g.remove(), 400); };
  setTimeout(() => { const pr = me() && me().cb && me().cb.prompt; if (ex || pid !== GAME.me || !pr) return out();
    g.classList.add('fxwait'); g.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(.42)' }], { duration: 300, easing: 'ease-out', fill: 'forwards' }); /* wartet auf Zielwahl: klein oben sichtbar */
    const iv = setInterval(() => { const q = me() && me().cb && me().cb.prompt; if (!q || !document.body.contains(g)) { clearInterval(iv); out(); } }, 200); }, 1100);
}
function fxRemove(id) { // Karte kommt aus dem Deck hervor, wird kurz gezeigt und verbrennt
  const g = document.createElement('div'); g.className = 'fxgain fxrem'; g.innerHTML = `${cardHTML(id)}<span class="glbl">✕ Entfernt</span>`;
  fxLayer().appendChild(g); sfx('flip'); vib(15);
  const src = document.querySelector('#app [data-a="deck"]'), W = window.innerWidth, H = window.innerHeight;
  let dx = 0, dy = H * 0.4; if (src) { const r = src.getBoundingClientRect(); dx = r.left + r.width / 2 - W / 2; dy = r.top + r.height / 2 - H * 0.45; }
  g.animate([{ transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.15)`, opacity: .3 }, { transform: 'translate(-50%,-50%) scale(1.05)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'forwards' });
  setTimeout(() => { sfx('hurt'); g.classList.add('burn');
    g.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1, filter: 'brightness(1) blur(0)' }, { transform: 'translate(-50%,-50%) scale(1.04)', opacity: 1, filter: 'brightness(1.8) sepia(1) hue-rotate(-25deg) saturate(3) blur(0)', offset: .35 }, { transform: 'translate(-50%,-62%) scale(.9)', opacity: 0, filter: 'brightness(2.5) sepia(1) hue-rotate(-30deg) saturate(4) blur(6px)' }], { duration: 620, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => g.remove(), 640); }, 520 + 600);
}

/* ---------- Aufdecken: Karten drehen sich von der Rückseite auf ---------- */
function fxReveal() { // Karten/Monster/Belohnungen drehen sich auf – auch über Neuzeichnen hinweg ohne Abbruch
  if (IMG.CARDBACK && FX.back !== IMG.CARDBACK) { FX.back = IMG.CARDBACK; document.documentElement.style.setProperty('--cardback', `url("${IMG.CARDBACK}")`); }
  if (FX.reduce) return; if (!(FX.rv instanceof Map)) FX.rv = new Map();
  const t = me() && me().tasks && me().tasks[0], tk = t ? (t.k || '') + JSON.stringify(t.opts || t.src || '') : GAME.S && GAME.S.phase;
  const els = [...document.querySelectorAll('#app .pickgrid .card, #app .ncard, #app .evimg, #app .prompt .choose .card, #app .choose:not(.decklist) .card, #app .choose .relic, #app .choose .potion, #app .buy .card, #app .buy .relic, #app .buy .potion, #app .cfield .enemy')];
  const keyOf = (el, i) => tk + '|' + (el.dataset.k && /^e\d/.test(el.dataset.k) ? el.dataset.k : i + '|' + (el.dataset.id || ''));
  const now = performance.now(), DUR = 700, fresh = [], freshEn = [];
  const apply = (el, r, at) => { const left = r.start + r.delay - at; if (left + DUR <= 0) return; const c = el.tagName === 'IMG' ? 'reveal-img' : 'reveal';
    el.classList.remove('pre'); el.style.animationDelay = left + 'ms'; el.classList.add(c); el.addEventListener('animationend', () => { el.classList.remove(c); el.style.animationDelay = ''; }, { once: true }); };
  els.forEach((el, i) => { const k = keyOf(el, i), r = FX.rv.get(k);
    if (!r) { const rec = { start: null, delay: 0 }; FX.rv.set(k, rec); if (el.classList.contains('enemy')) freshEn.push([k, rec]); else { fresh.push([k, rec]); el.classList.add('pre'); } }
    else if (r.start == null) el.classList.add('pre'); // wartet noch in der Animations-Warteschlange
    else apply(el, r, now); });
  const run = list => { const at = performance.now(); list.forEach(([k, r], j) => { r.start = at; r.delay = j * 150; setTimeout(() => sfx('flip'), r.delay + 220); });
    [...document.querySelectorAll('#app .pickgrid .card, #app .ncard, #app .evimg, #app .prompt .choose .card, #app .choose:not(.decklist) .card, #app .choose .relic, #app .choose .potion, #app .buy .card, #app .buy .relic, #app .buy .potion, #app .cfield .enemy')]
      .forEach((el, i) => { const r = FX.rv.get(keyOf(el, i)); if (r && list.some(x => x[1] === r)) apply(el, r, at); }); };
  if (freshEn.length) run(freshEn); // Monster sofort, nicht hinter dem Würfel
  if (fresh.length) fxqLater(() => run(fresh), fresh.length * 150 + 600);
  if (FX.rv.size > 400) FX.rv = new Map([...FX.rv].slice(-200));
}
