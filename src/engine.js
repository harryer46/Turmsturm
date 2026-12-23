/* Erweiterungspunkte für Helden-Module: EXT = eigene Effektarten, HOOKS = Auslöser */
const EXT = {}; const HOOKS = {};
function hook(name, S, p, ...a) { const h = p && HOOKS[p.ch]; return h && h[name] ? h[name](S, p, ...a) : undefined; }
function hookAll(name, S, ...a) { for (const ch in HOOKS) if (HOOKS[ch][name]) HOOKS[ch][name](S, ...a); }
/* =====================================================================
   SPIEL-ENGINE (läuft nur beim Host; Gäste schicken Aktionen)
   Zustand S ist reines JSON → kann komplett übers Netz geschickt werden.
   ===================================================================== */
'use strict';
const VERSION = 1;
const MAX_LV = 3;

/* ---------- Zufall (seedbar, im Zustand gespeichert) ---------- */
function rnd(S) { let t = (S.rng = (S.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function pick(S, arr) { return arr[Math.floor(rnd(S) * arr.length)]; }
function shuffle(S, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
const C = id => CARDS[id];
function log(S, msg) { S.log.push(msg); if (S.log.length > 40) S.log.shift(); }

/* ---------- Neues Spiel ---------- */
function newGame(seed) {
  return { v: VERSION, rng: seed | 0, phase: 'lobby', players: [], act: 1, floor: 0, map: [], log: [], combat: null, uid: 1, stamp: 0, asc: 0, keys: {} };
}
function replacePid(S, from, to) { // Spieler-Kennung austauschen (Platz übernehmen: anderes Gerät, geladener Spielstand)
  if (!from || !to || from === to) return S; return JSON.parse(JSON.stringify(S).split('"' + from + '"').join('"' + to + '"')); }
function addPlayer(S, id, name, ch) {
  if (S.players.find(p => p.id === id)) return;
  if (S.players.length >= 4 || S.phase !== 'lobby') return;
  ch = CHARS[ch] ? ch : 'SB'; const cd = CHARS[ch];
  S.players.push({ id, name: String(name || 'Spieler').slice(0, 16), ch, hp: cd.hp, maxHp: cd.hp, gold: 0, deck: cd.starter.slice(), rewardPile: [], rarePile: [], ready: false, online: true });
}
function startRun(S) {
  if (S.phase !== 'lobby' || !S.players.length) return;
  S.players.forEach(p => { const cd = CHARS[p.ch]; p.rewardPile = shuffle(S, cd.reward.slice()); p.rarePile = shuffle(S, cd.rare.slice()); });
  S.map = makeMap(S); S.floor = 0; S.phase = 'map';
  log(S, 'Der Aufstieg beginnt.');
}
function makeMap(S) {
  const m = [{ opts: ['first'] }];
  for (let f = 1; f < 9; f++) {
    const pool = f === 4 || f === 7 ? ['rest', 'enc', 'elite'] : f === 8 ? ['rest', 'rest'] : ['enc', 'enc', 'elite', 'rest', 'enc'];
    const o = shuffle(S, pool.slice()).slice(0, f === 8 ? 1 : 2 + (rnd(S) < 0.4 ? 1 : 0));
    m.push({ opts: [...new Set(o)] });
  }
  m.push({ opts: ['boss'] });
  return m;
}

/* ---------- Kampf aufbauen ---------- */
function mkEnemy(S, id, row, allRows) {
  const d = EN[id]; const n = S.players.length;
  const hp = d.hpPP ? d.hpPP[Math.min(3, n - 1)] : d.hp;
  return { uid: S.uid++, id, row, all: !!allRows, hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, cube: 0, curl: false, gone: false, wrath: false, enraged: false, mode: d.intent && d.intent.modes ? d.intent.rows[0].m : null };
}
function summonId(S, list) { // Beschwörungsstapel: jede Karte nur einmal gleichzeitig im Kampf (besiegte kehren erst nach dem Kampf zurück)
  const used = new Set((S.combat ? S.combat.enemies : []).map(e => e.id)), free = list.filter(x => !used.has(x)); return free.length ? pick(S, free) : null; }
function summonInto(S, name, row) {
  const cb = S.combat; const solo = S.players.length === 1;
  if (name === 'grem3') { for (let i = 0; i < (solo ? 2 : 3); i++) { const id = summonId(S, SUMMON.grem); if (id) cb.enemies.push(mkEnemy(S, id, row)); } return; }
  if (name === 'sentries') { let k = 0; while (cb.enemies.filter(e => e.row === row && !e.gone).length < 3) { const L = k++ % 2 === 0 ? SUMMON.sentryB : SUMMON.sentryA; const id = summonId(S, L) || summonId(S, L === SUMMON.sentryA ? SUMMON.sentryB : SUMMON.sentryA) || L[0]; cb.enemies.push(mkEnemy(S, id, row)); } return; } // Stapel-Kopien zuerst, notfalls doppelt (sonst fehlte bei 4 Spielern einer)
  if (SUMMON[name]) { const id = summonId(S, SUMMON[name]); if (!id) return null; const x = mkEnemy(S, id, row); cb.enemies.push(x); return x; }
}
function startCombat(S, kind) {
  const n = S.players.length;
  const cb = S.combat = { kind, round: 0, die: 1, enemies: [], next: [], over: false };
  if (kind === 'first') S.firstDone = true;
  if (kind === 'bossA1') cb.enemies.push(mkEnemy(S, pick(S, bossPool(S, ACT1, false)), 0, true)); // Gedankenblüte: zufälliger Akt-1-Boss
  else if (kind === 'boss') { const A = actPool(S), id = S.bossId || (S.bossId = pick(S, bossPool(S, A, S.asc >= 10))); cb.enemies.push(mkEnemy(S, id, 0, true)); } // Vanilla-/Downfall-Bosse je nach Helden
  else if (kind === 'elite') {
    const A = actPool(S), id = drawFrom(S, 'elite' + S.act, S.asc >= 12 && A.eliteA12 ? A.eliteA12 : S.asc >= 1 && A.eliteA1 ? A.eliteA1 : A.elite, 1)[0]; cb.src = { key: 'elite' + S.act, ids: [id] };
    if (EN[id].perRow) for (let r = 0; r < n; r++) { cb.enemies.push(mkEnemy(S, id, r)); (EN[id].summon || []).forEach(s => summonInto(S, s, r)); }
    else { cb.enemies.push(mkEnemy(S, id, 0, true)); for (let r = 0; r < n; r++) (EN[id].summonPP || []).forEach(s => summonInto(S, s, r)); }
  } else {
    const A = actPool(S), deck = kind === 'first' ? shuffle(S, ACT1.first.slice()) : drawFrom(S, 'enc' + S.act, S.asc >= 7 && A.encA7 ? A.encA7 : A.enc, n); if (kind !== 'first') cb.src = { key: 'enc' + S.act, ids: deck.slice() };
    for (let r = 0; r < n; r++) { const id = deck[r % deck.length]; cb.enemies.push(mkEnemy(S, id, r)); (EN[id].summon || []).forEach(s => summonInto(S, s, r)); }
  }
  S.players.forEach((p, i) => {
    const cd = CHARS[p.ch];
    p.cb = { cards: {}, draw: [], hand: [], disc: [], exh: [], powers: [], slimes: [], energy: cd.energy, block: 0, str: 0, tmpStr: 0, weak: 0, vuln: 0, queue: [], prompt: null, f: {}, cf: {}, cubes: 0, lostHp: false };
    (p.relics || []).forEach(r => { r.used = false; });
    p.deck.forEach(id => { const u = S.uid++; p.cb.cards[u] = id; p.cb.draw.push(u); });
    shuffle(S, p.cb.draw);
    if (cd.buddy) p.cb.slimes.push({ uid: S.uid++, id: cd.buddy, lv: 1, str: 0, tmp: 0, buddy: 1 });
    hook('startCombat', S, p);
    if (cd.start) queue(S, p, cd.start, {});
    p.ready = false;
  });
  if (S.burning) cb.enemies.forEach(e => { if (EN[e.id].elite) { e.hp = e.maxHp = Math.ceil(e.maxHp * 1.25); } }), S.emeraldTry = true;
  // Relikte zu Kampfbeginn
  S.players.forEach(p => (p.relics || []).forEach(r => { const R = RELICS[r.id]; if (R.start) queue(S, p, R.start, {}); if (R.bossStart && kind === 'boss') queue(S, p, R.bossStart, {}); }));
  // Start-Effekte der Gegner (vor dem Ziehen)
  cb.enemies.forEach(e => (EN[e.id].start || []).forEach(ef => enemyEffect(S, e, ef)));
  S.phase = 'combat';
  startRound(S);
}
function startRound(S) {
  if (S.combat) S.combat.pings = []; // Pings gelten für eine Runde
  const cb = S.combat; cb.round++; cb.die = 1 + Math.floor(rnd(S) * 6);
  // verzögerte Beschwörungen
  cb.next.forEach(s => { if (s.name[0] === '@') { const x = mkEnemy(S, s.name.slice(1), 0, true); x.str = Math.min(8, s.str || 0); if ((EN[x.id].pas || {}).rebirth) x.str = Math.min(8, Math.max(0, ...S.players.map(p => p.cb ? p.cb.powers.length : 0))); cb.enemies.push(x); } else { const x = summonInto(S, s.name, s.row); if (x && s.str) x.str = Math.min(8, s.str); } }); cb.next = []; /* Wiedergeburt: Strength = meiste Kräfte eines Spielers */
  // Nachwachsen: tote Dunkelwesen kommen mit 4 LP zurück · Unendliche Klingen: je Reihe 1 tote Klinge zurück
  if (cb.round > 1 && aliveEnemies(S).some(x => (EN[x.id].pas || {}).regrow)) cb.enemies.forEach(x => { if (x.gone && !x.left && (EN[x.id].pas || {}).regrow) { x.gone = false; x.dead = false; x.hp = Math.min(4, x.maxHp); x.block = 0; } });
  if (aliveEnemies(S).some(x => (EN[x.id].pas || {}).infiniteBlades)) S.players.forEach((p) => { const i = rowOf(S, p); const sv = cb.enemies.find(x => x.gone && !x.left && x.row === i && (EN[x.id].pas || {}).shiv); if (sv) { sv.gone = false; sv.dead = false; sv.hp = sv.maxHp; } });
  cb.enemies.forEach(e => { if (!e.gone && e.wrath && EN[e.id].pas && EN[e.id].pas.indignation) e.vuln = Math.min(3, e.vuln + 1); });
  S.players.forEach(p => {
    if (p.hp <= 0 || !p.cb || S.phase !== 'combat') return;
    const b = p.cb; const leftover = b.energy;
    if (!b.keepBlock && !hasPw(p, 'barricade')) b.block = 0; b.keepBlock = false;
    b.energy = CHARS[p.ch].energy + (relicPas(p, 'keepEnergy') && cb.round > 1 ? leftover : 0); b.energy = Math.min(6, b.energy);
    b.f = { strCmd: {} }; b.tmpStr = 0; b.attacksPlayed = 0; b.retainedLast = b.retainedNow || false; b.retainedNow = false; p.ready = false;
    hook('beforeDraw', S, p);
    drawCards(S, p, 5);
    hook('startRound', S, p);
    (p.relics || []).forEach(r => { const R = RELICS[r.id];
      if (R.turn) queue(S, p, R.turn, {});
      if (R.die && R.die[cb.die]) queue(S, p, R.die[cb.die], {});
    });
    // Kräfte zu Rundenbeginn
    b.powers.forEach(id => { const pw = C(id).pw || {};
      if (pw.startCmd) queue(S, p, [{ k: 'cmd', n: 1 }], {});
      if (pw.startGrow) queue(S, p, [{ k: 'grow', n: 1 }], {});
      if (pw.crush) queue(S, p, [{ k: 'crush', n: pw.crush, pid: id }], {});
      if (pw.startStr) queue(S, p, [{ k: 'str', n: pw.startStr }], {});
      if (pw.noBlockTurns) { const c = pwCube(p, id); if (c >= pw.noBlockTurns) exhaustPower(S, p, id); } // Panic Button: Würfel, bei 2 exhausten
      if (pw.mayhem) queue(S, p, [{ k: 'mayhemPlay', n: 1 }], {});
    });
    pump(S, p);
  });
  log(S, `Runde ${cb.round} · Würfel: ${cb.die}`);
}
function drawCards(S, p, n) {
  const b = p.cb;
  for (let i = 0; i < n; i++) {
    if (!b.draw.length) { const keep = b.disc.filter(u => (b.resolving || []).includes(u)), pool = b.disc.filter(u => !keep.includes(u)); if (!pool.length) break; b.draw = shuffle(S, pool); b.disc = keep; /* die gerade gespielte Karte bleibt liegen */ b.cf.shuffled = true; hook('onShuffle', S, p); b.powers.forEach(id => { if (C(id).pw.shuffleStr) b.str = Math.min(8, b.str + 1); }); }
    if (b.f.noDraw && b.f.drawLock) break;
    const u = b.draw.pop(); b.hand.push(u);
    if (b.cards[u] === 'X_SLIMED' && b.energy >= 1 && S.combat && aliveEnemies(S).some(x => (EN[x.id].pas || {}).voidSlime)) { b.energy--; b.hand.pop(); exhaust(S, p, u); continue; } // Leere: gezogenen Schleim sofort für 1 Energie exhausten
    if (b.cards[u] === 'X_BURN' && S.combat && aliveEnemies(S).some(x => (EN[x.id].pas || {}).fireBreath)) n++; // Feueratem: weitere Karte ziehen
    const t = C(b.cards[u]).t;
    if (t === 'X' || t === 'C') { const n1 = pwSum(p, 'onStatusDraw'), n2 = pwSum(p, 'onStatusRow');
      if (t === 'X' && n1) drawCards(S, p, n1);
      if (n2 && p.cb.queue) p.cb.queue.push({ e: { k: 'aoeRow', n: n2 }, ctx: {} }); }
  }
}

/* ---------- Effekt-Warteschlange (mit Auswahl-Abfragen) ---------- */
function queue(S, p, effs, ctx, after) { const c = Object.assign({}, ctx); const items = effs.map(e => ({ e, ctx: c }));
  if (after) { const i = p.cb.queue.indexOf(p.cb.cur); p.cb.queue.splice(i < 0 ? 0 : i + 1, 0, ...items); } else p.cb.queue.push(...items); }
function pump(S, p) {
  const b = p.cb; if (!b) return; let guard = 0;
  while (b.queue.length && !b.prompt && guard++ < 200) {
    const it = b.queue[0]; b.cur = it;
    if (it.e.if && !condition(S, p, it.e.if, it.ctx)) { b.queue.splice(b.queue.indexOf(it), 1); continue; }
    const done = doEffect(S, p, it);
    if (done) { const i = b.queue.indexOf(it); if (i >= 0) b.queue.splice(i, 1); }
    if (S.phase !== 'combat' || (S.combat && checkEnd(S))) return;
  }
  if (!b.queue.length && !b.prompt && b.endPending) finishTurn(S, p);
}
function condition(S, p, c, ctx) {
  const hand = p.cb.hand.filter(u => u !== ctx.src).map(u => C(p.cb.cards[u]));
  if (c === 'retainInHand') return hand.some(x => x.retain);
  if (c === 'tackleInHand') return hand.some(x => x.tackle);
  if (c === 'noBlock') return !p.cb.block;
  if (c === 'hp5') return p.hp >= 5;
  if (c === 'hp4') return p.hp <= 4;
  if (c === 'hand2') return p.cb.hand.length <= 2;
  if (c === 'retainedLast') return p.cb.retainedLast;
  if (c === 'noAttackInHand') return !hand.some(x => x.t === 'A');
  return true;
}
function ask(p, it, prompt) { if (it.ans !== undefined) return false; p.cb.prompt = prompt; return true; }
function aliveEnemies(S) { return S.combat.enemies.filter(e => !e.gone && e.hp > 0); }
function rowEnemies(S, row) { return aliveEnemies(S).filter(e => e.all || e.row === row); }
function rowOf(S, p) { const m = S.combat && S.combat.rowMap; return m && m[p.id] != null ? m[p.id] : S.players.indexOf(p); } // Reihen können getauscht werden (Swift Strike)
function ctxPlayer(S, ctx) { const t = ctx && ctx.tp != null && S.players.find(x => x.id === ctx.tp); return t && t.hp > 0 && t.cb ? t : null; } // auf ein Tableau gezogen
function slimeLvMax(s) { return C(s.id).maxLv || MAX_LV; }

function doEffect(S, p, it) {
  const e = it.e, b = p.cb, ctx = it.ctx;
  switch (e.k) {
    case 'dmg': case 'hits': {
      const hits = e.k === 'hits' ? e.n : [e.n];
      let tgt = ctx.target != null ? aliveEnemies(S).find(x => x.uid === ctx.target) : null;
      if (!tgt) { const al = aliveEnemies(S); if (al.length === 1) tgt = al[0]; else if (al.length) { if (ask(p, it, { kind: 'enemy', why: 'Ziel wählen' })) return false; tgt = al.find(x => x.uid === it.ans); ctx.target = it.ans; } }
      if (tgt) attack(S, p, tgt, hits, Object.assign(ctx, { strMult: e.strMult, onKill: e.onKill }));
      return true;
    }
    case 'aoe': case 'aoeHits': { const hits = e.k === 'aoeHits' ? e.n : [e.n]; rowEnemies(S, rowOf(S, p)).forEach(t => attack(S, p, t, hits, ctx, true)); consumeAttackTokens(S, p, ctx); return true; }
    case 'dmgPerSlime': it.e = { k: 'dmg', n: e.n * b.slimes.length }; return doEffect(S, p, it);
    case 'block': addBlock(S, p, e.n + (ctx.src != null ? pwSum(p, 'blockBonus') + (hook('blockBonus', S, p, ctx) || 0) : 0)); return true;
    case 'blockPerSlime': addBlock(S, p, e.n * b.slimes.length); return true;
    case 'blockX': addBlock(S, p, Math.max(0, ...b.slimes.map(s => s.lv)) + e.n); return true;
    case 'blockAny': {
      const al = S.players.filter(x => x.hp > 0);
      if (al.length === 1) { addBlock(S, al[0], e.n); return true; }
      { const t = ctxPlayer(S, ctx); if (t) { addBlock(S, t, e.n); return true; } }
      if (ask(p, it, { kind: 'player', why: `${e.n} Block an Spieler` })) return false;
      addBlock(S, S.players.find(x => x.id === it.ans) || p, e.n); return true;
    }
    case 'draw': drawCards(S, p, e.n); return true;
    case 'energy': b.energy = Math.min(6, b.energy + e.n); return true;
    case 'weak': case 'vuln': {
      let tgt = ctx.target != null ? aliveEnemies(S).find(x => x.uid === ctx.target) : null;
      if (!tgt) { const al = aliveEnemies(S); if (al.length === 1) tgt = al[0]; else if (al.length) { if (ask(p, it, { kind: 'enemy', why: e.k === 'weak' ? 'Weak: Ziel' : 'Vulnerable: Ziel' })) return false; tgt = al.find(x => x.uid === it.ans); ctx.target = it.ans; } }
      if (tgt && !(e.k === 'weak' && ((EN[tgt.id].pas || {}).illusory || tgt.divinity))) { tgt[e.k] = Math.min(3, tgt[e.k] + e.n); tokenPlaced(S, p, tgt); } return true;
    }
    case 'aoeWeak': rowEnemies(S, rowOf(S, p)).forEach(t => { if (!(EN[t.id].pas || {}).illusory) { t.weak = Math.min(3, t.weak + e.n); tokenPlaced(S, p, t); } }); return true;
    case 'grow': case 'growCmd': {
      if (!b.slimes.length) return true;
      it.left = it.left == null ? (e.k === 'grow' ? e.n : 1) : it.left;
      const ok = b.slimes.filter(s => s.lv < slimeLvMax(s));
      if (!ok.length) return true;
      if (ask(p, it, { kind: 'slime', why: 'Schleim wachsen lassen', only: ok.map(s => s.uid) })) return false;
      const s = b.slimes.find(x => x.uid === it.ans); it.ans = undefined;
      if (s) growSlime(S, p, s, e.k === 'growCmd');
      it.left--; return it.left <= 0;
    }
    case 'growUpTo': case 'cmdUpTo': case 'cmdX': {
      it.picked = it.picked || [];
      let max = e.n; if (e.k === 'cmdX') max = (ctx.x || 0) + e.n;
      const pool = b.slimes.filter(s => !it.picked.includes(s.uid) && (e.k !== 'growUpTo' || s.lv < slimeLvMax(s)));
      if (it.picked.length >= max || !pool.length) return true;
      if (ask(p, it, { kind: 'slime', why: (e.k === 'growUpTo' ? 'Wachsen' : 'Command') + ` (${it.picked.length + 1}/${max})`, only: pool.map(s => s.uid), canStop: it.picked.length > 0 || e.k !== 'cmdX' })) return false;
      const ans = it.ans; it.ans = undefined;
      if (ans === 'stop') return true;
      const s = b.slimes.find(x => x.uid === ans); if (!s) return true;
      it.picked.push(ans);
      if (e.k === 'growUpTo') growSlime(S, p, s); else commandSlime(S, p, s);
      return false; // weiter fragen (Command läuft vorher, da vorne eingereiht)
    }
    case 'cmd': {
      it.left = it.left == null ? e.n : it.left;
      if (!b.slimes.length || it.left <= 0) return true;
      if (ask(p, it, { kind: 'slime', why: 'Command: Schleim wählen', only: b.slimes.map(s => s.uid) })) return false;
      const s = b.slimes.find(x => x.uid === it.ans); it.ans = undefined; it.left--;
      if (s) commandSlime(S, p, s);
      return false;
    }
    case 'cmdThis': { const s = b.slimes.find(x => x.uid === e.n); if (s) commandSlime(S, p, s); return true; }
    case 'cmdAll': { b.slimes.slice().reverse().forEach(s => commandSlime(S, p, s)); return true; }
    case 'cmdOneX': {
      const x = b.hand.filter(u => u !== ctx.src && C(b.cards[u]).retain).length;
      if (!b.slimes.length || !x) return true;
      if (ask(p, it, { kind: 'slime', why: `Command ${x}× an einen Schleim`, only: b.slimes.map(s => s.uid) })) return false;
      const s = b.slimes.find(q => q.uid === it.ans); if (s) for (let i = 0; i < x; i++) commandSlime(S, p, s); return true;
    }
    case 'slimeStr': case 'slimeStrTempCmd': {
      if (!b.slimes.length) return true;
      if (ask(p, it, { kind: 'slime', why: 'Schleim stärken', only: b.slimes.map(s => s.uid) })) return false;
      const s = b.slimes.find(q => q.uid === it.ans); if (!s) return true;
      if (e.k === 'slimeStr') s.str += e.n; else { s.tmp += e.n; commandSlime(S, p, s); }
      if (C(s.id).pas && C(s.id).pas.onStrCmd && !b.f.strCmd[s.uid]) { b.f.strCmd[s.uid] = 1; commandSlime(S, p, s); }
      return true;
    }
    case 'exhaustHand': {
      const opts = b.hand.filter(u => u !== ctx.src);
      if (!opts.length) return true;
      if (ask(p, it, { kind: 'hand', why: 'Karte aus der Hand exhausten', only: opts })) return false;
      const u = it.ans; if (!b.hand.includes(u)) return true;
      const cost = C(b.cards[u]).c; b.hand = b.hand.filter(x => x !== u); exhaust(S, p, u);
      if ((cost === 'X' ? 0 : cost) >= 2) queue2front(p, e.hi, ctx);
      return true;
    }
    case 'nextAttackFree': S.combat.freeAttack = true; return true;
    case 'discountNext': b.f.discount = e.n; return true;
    case 'slimeTap': {
      if (!b.slimes.length) return true;
      if (ask(p, it, { kind: 'slime', why: 'Schleim anzapfen', only: b.slimes.map(s => s.uid) })) return false;
      const s = b.slimes.find(q => q.uid === it.ans); if (s) { drawCards(S, p, s.lv); b.energy = Math.min(6, b.energy + s.lv); } return true;
    }
    case 'overexert': {
      if (!it.drawn) { drawCards(S, p, e.n); it.drawn = 1; }
      const opts = b.hand.filter(u => u !== ctx.src && !C(b.cards[u]).unplayable && C(b.cards[u]).t !== 'T');
      if (!opts.length) return true;
      if (ask(p, it, { kind: 'hand', why: 'Karte gratis spielen', only: opts })) return false;
      playCard(S, p, it.ans, null, { free: true, twiceIfAttack: true, nested: true }); return true;
    }
    case 'replicate': {
      const opts = b.draw.filter(u => C(b.cards[u]).t === 'L');
      if (!opts.length) return true;
      if (ask(p, it, { kind: 'draw', why: 'Schleim aus dem Nachziehstapel', only: opts })) return false;
      const u = it.ans; b.draw = b.draw.filter(x => x !== u); b.hand.push(u);
      playCard(S, p, u, null, { free: true, growAfter: e.n > 0, nested: true }); shuffle(S, b.draw); return true;
    }
    case 'heal': p.hp = Math.min(p.maxHp, p.hp + e.n); return true;
    case 'gold': if (!relicPas(p, 'noGold')) p.gold += e.n; return true;
    case 'loseHp': hurtPlayer(S, p, e.n, true); return true;
    case 'maxHp': p.maxHp += e.n; p.hp = Math.min(p.maxHp, p.hp + Math.max(0, e.n)); return true;
    case 'str': b.str = Math.min(8, b.str + e.n); return true;
    case 'tempStr': case 'tempStrAttack': b.tmpStr += e.n; return true;
    case 'blockAll': S.players.forEach(x => x.cb && addBlock(S, x, S.players.length === 1 ? 3 : e.n)); return true;
    case '_resolved': b.resolving = (b.resolving || []).filter(x => x !== e.n); return true;
    case 'capLoss': b.capLoss = true; return true;
    case 'panicBlock': b.f.panicGrant = 1; addBlock(S, p, e.n); b.f.panicGrant = 0; return true;
    case 'invincibleAsk': { const id = b.powers.find(x => C(x).pw.invincible); if (!id) return true; // Invincible: am Zugende freiwillig exhausten
      if (ask(p, it, { kind: 'choice', why: 'Invincible exhausten und diese Runde keine LP verlieren?', opts: ['Ja', 'Nein'] })) return false;
      if (+it.ans === 0) { exhaustPower(S, p, id); b.noLoss = true; } return true; }
    case 'mayhemPlay': { drawCards(S, p, 1); const u = b.hand[b.hand.length - 1]; if (u == null) return true; const d = C(b.cards[u]); // Mayhem: gezogene Karte sofort gratis spielen
      if (d.unplayable || d.t === 'X' || d.t === 'C') return true; playCard(S, p, u, null, { free: true, nested: true }); return true; }
    case 'nextAttackTwice': b.f.twiceA = true; return true;
    case 'nextSkillTwice': b.f.twiceS = true; return true;
    case 'nextAttackFreeSelf': b.f.freeA = true; return true;
    case 'nextFree': b.f.free = true; return true;
    case 'nextCostOne': b.f.costOne = true; return true;
    case 'keepBlock': b.keepBlock = true; return true;
    case 'retainAll': b.f.retainAll = true; return true;
    case 'cubes': b.cubes += e.n; return true;
    case 'selfDaze': addStatus(S, p, 'X_DAZE', e.n, 'disc'); return true;
    case 'selfWeak': b.weak = Math.min(3, b.weak + e.n); return true;
    case 'selfDmg': hurtPlayer(S, p, e.n); return true;
    case 'loseBlock': b.block = Math.max(0, b.block - e.n); return true;
    case 'cleanse': b.weak = 0; b.vuln = 0; return true;
    case 'cleanseAny': { const t = pickPlayer(S, p, it, 'Weak/Vulnerable entfernen bei …'); if (!t) return false; t.cb.weak = 0; t.cb.vuln = 0; return true; } // „von einem beliebigen Spieler“
    case 'strAny': { const t = pickPlayer(S, p, it, `+${e.n} 💪 an Spieler`); if (!t) return false; t.cb.str = Math.min(8, t.cb.str + e.n); return true; }
    case 'swapRow': { const others = S.players.filter(x => x !== p && x.hp > 0 && x.cb); if (!others.length) return true; // „Du darfst mit einem anderen Spieler die Reihe tauschen“
      if (ask(p, it, { kind: 'player', why: 'Reihe tauschen mit … (optional)', canStop: true, notSelf: true })) return false;
      const q = it.ans === 'stop' ? null : S.players.find(x => x.id === it.ans && x !== p); if (!q) return true;
      const m = S.combat.rowMap = S.combat.rowMap || {}; const r1 = rowOf(S, p), r2 = rowOf(S, q); m[p.id] = r2; m[q.id] = r1; log(S, `${p.name} tauscht die Reihe mit ${q.name}.`); return true; }
    case 'cleanseAll': S.players.forEach(x => { if (x.cb) { x.cb.weak = 0; x.cb.vuln = 0; } }); return true;
    case 'drawPerExhaust': drawCards(S, p, b.exh.length); return true;
    case 'drawTo': drawCards(S, p, Math.max(0, e.n - b.hand.length)); return true;
    case 'allDraw': S.players.forEach(x => x.cb && drawCards(S, x, S.players.length === 1 ? e.n * 2 : e.n)); return true;
    case 'blockPerAttackInHand': addBlock(S, p, e.n * b.hand.filter(u => u !== ctx.src && C(b.cards[u]).t === 'A').length); return true;
    case 'blockPerAttacker': addBlock(S, p, e.n * rowEnemies(S, rowOf(S, p)).filter(x => currentIntent(S, x).some(f => f.k === 'dmg' || f.k === 'aoe' || f.k === 'aoeHits')).length); return true;
    case 'dmgGold': it.e = { k: 'dmg', n: e.n + (p.gold >= 7 ? 5 : 0) }; return doEffect(S, p, it);
    case 'dmgGoldAll': it.e = { k: 'dmg', n: p.gold }; return doEffect(S, p, it);
    case 'dmgPerSkillInHand': it.e = { k: 'dmg', n: e.n * b.hand.filter(u => C(b.cards[u]).t === 'S').length }; return doEffect(S, p, it);
    case 'dmgPerExhaust': it.e = { k: 'dmg', n: e.n * b.exh.length }; return doEffect(S, p, it);
    case 'dmgPerOtherInHand': it.e = { k: 'dmg', n: e.n + b.hand.filter(u => u !== ctx.src).length }; return doEffect(S, p, it);
    case 'aoeRow': {
      const rows = [...new Set(aliveEnemies(S).map(x => x.all ? -1 : x.row))];
      let row = rows.length === 1 ? rows[0] : null;
      if (row == null) { if (ask(p, it, { kind: 'enemy', why: 'Reihe wählen (Gegner antippen)' })) return false; const t = aliveEnemies(S).find(x => x.uid === it.ans); row = t ? (t.all ? -1 : t.row) : -1; }
      aliveEnemies(S).filter(x => x.all || x.row === row).forEach(t => damageEnemy(S, p, t, e.n, false)); return true;
    }
    case 'byDie': { const d = S.combat.die; queue2front(p, e.r[d <= 2 ? 12 : d <= 4 ? 34 : 56], ctx); return true; }
    case 'setDie': { if (ask(p, it, { kind: 'die', why: 'Würfel auf welche Zahl?' })) return false; S.combat.die = Math.max(1, Math.min(6, +it.ans || 1)); return true; }
    case 'discardN': { it.left = it.left == null ? e.n : it.left; if (!b.hand.length || it.left <= 0) return true; if (ask(p, it, { kind: 'hand', why: `Karte abwerfen (${it.left})`, only: b.hand.slice() })) return false; const u = it.ans; it.ans = undefined; b.hand = b.hand.filter(x => x !== u); b.disc.push(u); discarded(S, p, u); it.left--; return it.left <= 0; }
    case 'exhaustHandOpt': {
      it.left = it.left == null ? e.n : it.left; const opts = b.hand.filter(u => u !== ctx.src);
      if (!opts.length || it.left <= 0) return true;
      if (ask(p, it, { kind: 'hand', why: `Karte exhausten (optional, noch ${it.left})`, only: opts, canStop: true })) return false;
      const u = it.ans; it.ans = undefined; if (u === 'stop') return true;
      b.hand = b.hand.filter(x => x !== u); exhaust(S, p, u); it.left--; if (e.then) queue2front(p, e.then, ctx);
      return it.left <= 0;
    }
    case 'exhaustStatusDraw': { const bad = b.hand.filter(u => ['X', 'C'].includes(C(b.cards[u]).t)); b.hand = b.hand.filter(u => !bad.includes(u)); bad.forEach(u => exhaust(S, p, u)); drawCards(S, p, bad.length); return true; }
    case 'exhaustToHand': case 'discardToHand': {
      const src = e.k === 'exhaustToHand' ? b.exh : b.disc; if (!src.length) return true;
      if (ask(p, it, { kind: 'draw', why: e.k === 'exhaustToHand' ? 'Karte aus dem Exhaust-Stapel' : 'Karte aus dem Ablagestapel', only: src.slice() })) return false;
      const u = it.ans; const arr = e.k === 'exhaustToHand' ? 'exh' : 'disc'; b[arr] = b[arr].filter(x => x !== u); b.hand.push(u); b.free0 = (b.free0 || []).concat(u); return true;
    }
    case 'exhaustToDiscard': { for (let i = 0; i < e.n && b.exh.length; i++) b.disc.push(b.exh.pop()); return true; }
    case 'exhaustTopDraw': { for (let i = 0; i < e.n; i++) { if (!b.draw.length) break; exhaust(S, p, b.draw.pop()); } return true; }
    case 'handToTop': { if (!b.hand.length) return true; if (ask(p, it, { kind: 'hand', why: 'Karte oben auf den Nachziehstapel', only: b.hand.slice() })) return false; b.hand = b.hand.filter(x => x !== it.ans); b.draw.push(it.ans); return true; }
    case 'scry': case 'scryTake': {
      const top = b.draw.slice(-e.n).reverse();
      if (!top.length) return true;
      const only = e.k === 'scryTake' ? top.filter(u => C(b.cards[u]).t === e.type) : top;
      if (!only.length) return true;
      if (ask(p, it, { kind: 'draw', why: e.k === 'scry' ? 'Scry: Karte abwerfen (optional)' : 'Karte auf die Hand nehmen', only, canStop: true })) return false;
      if (it.ans !== 'stop') { b.draw = b.draw.filter(x => x !== it.ans); if (e.k === 'scry') { b.disc.push(it.ans); hook('onScryDiscard', S, p, it.ans); } else b.hand.push(it.ans); if (e.k === 'scry' && e.n > 1) { it.e = Object.assign({}, e, { n: e.n - 1 }); it.ans = undefined; return doEffect(S, p, it); } }
      if (e.k === 'scry') hook('onScry', S, p);
      return true;
    }
    case 'playTop': { for (let i = 0; i < e.n; i++) { if (!b.draw.length) break; const u = b.draw.pop(); b.hand.push(u); evPush(S, { t: 'autoplay', pid: p.id, c: b.cards[u], ex: !!C(b.cards[u]).unplayable }); if (!C(b.cards[u]).unplayable) playCard(S, p, u, null, { free: true, nested: true }); } return true; }
    case 'transformHand': { if (!b.hand.length) return true; if (ask(p, it, { kind: 'hand', why: 'Karte verwandeln', only: b.hand.slice() })) return false; let nw = drawReward(S, p, 1)[0]; if (nw) (b.borrowed = b.borrowed || []).push(nw); else nw = pick(S, CHARS[p.ch].reward.filter(x => !C(x).ticket)); b.cards[it.ans] = nw; return true; } // oberste Belohnungskarte, nach dem Kampf zurück unter den Stapel
    case 'potion': gainPotion(S, p, e.n); return true;
    case 'discardPotion': backTo(S, 'pot', [p.potions.pop()]); return true;
    case 'hpFloor': return true;
    case 'noop': return true;
    case 'exhaustCard': if (b.hand.includes(e.n)) { b.hand = b.hand.filter(x => x !== e.n); exhaust(S, p, e.n); } else if (b.disc.includes(e.n)) { b.disc = b.disc.filter(x => x !== e.n); exhaust(S, p, e.n); } return true;
    case 'topCard': if (b.hand.includes(e.n)) { b.hand = b.hand.filter(x => x !== e.n); b.draw.push(e.n); } return true;
    case 'exhaustPick': { it.left = it.left == null ? e.n : it.left; const opts = b.hand.filter(u => u !== ctx.src);
      if (!opts.length || it.left <= 0) return true;
      if (ask(p, it, { kind: 'hand', why: `Karte exhausten (${it.left})`, only: opts })) return false;
      const u = it.ans; it.ans = undefined; if (b.hand.includes(u)) { b.hand = b.hand.filter(x => x !== u); exhaust(S, p, u); } it.left--; return it.left <= 0; }
    case 'selfToTop': { const u = ctx.src; if (b.disc.includes(u)) { b.disc = b.disc.filter(x => x !== u); b.draw.push(u); } return true; }
    case 'discToTop': { if (!b.disc.length) return true; if (ask(p, it, { kind: 'draw', why: 'Karte aus dem Ablagestapel oben auf den Nachziehstapel', only: b.disc.slice() })) return false; b.disc = b.disc.filter(x => x !== it.ans); b.draw.push(it.ans); return true; }
    case 'dmgBlock': it.e = { k: 'dmg', n: b.block }; return doEffect(S, p, it);
    case 'dmgPerStrike': it.e = { k: 'dmg', n: e.n + (e.per || 1) * b.hand.filter(u => u !== ctx.src && C(b.cards[u]).strike).length }; return doEffect(S, p, it);
    case 'flameBarrier': rowEnemies(S, rowOf(S, p)).forEach(t => { const k = currentIntent(S, t).filter(f => f.k === 'dmg' || f.k === 'aoe' || f.k === 'aoeHits').reduce((a, f) => a + (Array.isArray(f.n) ? f.n.length : 1), 0); if (k) damageEnemy(S, p, t, e.n * k, false); }); return true;
    case 'noDraw': b.f.noDraw = true; b.f.drawLock = true; return true;
    case 'strAnyDie': { if (S.combat.die > (e.max || 3)) return true; const al = S.players.filter(x => x.hp > 0 && x.cb);
      let tp = al.length === 1 ? al[0] : ctxPlayer(S, ctx); if (!tp) { if (ask(p, it, { kind: 'player', why: `+${e.n} 💪 an Spieler` })) return false; tp = S.players.find(x => x.id === it.ans) || p; }
      tp.cb.str = Math.min(8, tp.cb.str + e.n); return true; }
    case 'aoeX': { const n = (ctx.x || 0) + e.n; if (n > 0) { it.e = { k: 'aoeHits', n: Array(n).fill(1) }; return doEffect(S, p, it); } return true; }
    case 'dazeDraw': addStatus(S, p, 'X_DAZE', e.n, 'draw'); return true;
    case 'aoeVuln': rowEnemies(S, rowOf(S, p)).forEach(t => { t.vuln = Math.min(3, t.vuln + e.n); tokenPlaced(S, p, t); }); return true;
    case 'fiendFire': { const hand = b.hand.filter(u => u !== ctx.src); b.hand = b.hand.filter(u => u === ctx.src); hand.forEach(u => exhaust(S, p, u)); if (hand.length) { it.e = { k: 'hits', n: Array(hand.length).fill(e.n) }; return doEffect(S, p, it); } return true; }
    case 'exhume': { const src = b.exh.filter(u => u !== ctx.src); if (!src.length) return true; if (ask(p, it, { kind: 'draw', why: 'Karte aus dem Exhaust-Stapel auf die Hand', only: src })) return false; b.exh = b.exh.filter(x => x !== it.ans); b.hand.push(it.ans); return true; }
    case 'doubleStr': b.str = Math.min(8, b.str * 2); return true;
    case 'doubleBlock': b.f.cap20 = true; addBlock(S, p, b.block); return true;
    case 'secondWind': { const bad = b.hand.filter(u => u !== ctx.src && C(b.cards[u]).t !== 'A'); b.hand = b.hand.filter(u => !bad.includes(u)); bad.forEach(u => exhaust(S, p, u)); addBlock(S, p, e.n * bad.length); return true; }
    case 'playTopExhaust': { if (!b.draw.length) { if (!b.disc.length) return true; b.draw = shuffle(S, b.disc); b.disc = []; } const u = b.draw.pop(); b.hand.push(u); const d = C(b.cards[u]);
      const unp = d.unplayable || d.t === 'X' || d.t === 'C' || d.t === 'T'; evPush(S, { t: 'autoplay', pid: p.id, c: b.cards[u], ex: unp }); // sichtbar machen, welche Karte oben lag
      if (unp) { b.hand = b.hand.filter(x => x !== u); exhaust(S, p, u); return true; }
      playCard(S, p, u, null, { free: true, nested: true, exhaust: d.t !== 'P' }); return true; }
    case 'choose': { if (ask(p, it, { kind: 'choice', why: 'Wähle eine Variante', opts: e.opts.map(o => o.map(descEff).join(' + ')) })) return false; queue2front(p, e.opts[+it.ans] || e.opts[0], ctx); return true; }
    case 'crush': {
      const t = rowEnemies(S, rowOf(S, p)).sort((a, c) => c.hp - a.hp)[0] || aliveEnemies(S)[0];
      if (t) damageEnemy(S, p, t, e.n, false);
      b.powers = b.powers.filter(id => id !== e.pid); return true;
    }
    default: if (EXT[e.k]) return EXT[e.k](S, p, it, e, b, ctx);
  }
  return true;
}
function discarded(S, p, u) {
  const b = p.cb; b.f.discarded = (b.f.discarded || 0) + 1; const d = C(b.cards[u]);
  if (d.onDiscard) b.queue.push(...d.onDiscard.map(e => ({ e: e.k === 'exhaustSelf' ? { k: 'exhaustCard', n: u } : e, ctx: {} })));
  hook('onDiscard', S, p, u);
}
function queue2front(p, effs, ctx) { const i = p.cb.queue.indexOf(p.cb.cur); p.cb.queue.splice(i < 0 ? 0 : i + 1, 0, ...effs.map(e => ({ e, ctx }))); }
function addBlock(S, p, n) {
  if (!(n > 0)) return; if (hasPw(p, 'noBlockTurns') && !p.cb.f.panicGrant) return; /* Panic Button: kein Block */ const cap = hasPw(p, 'barricade') || p.cb.f.cap20 ? 20 : CHARS[p.ch].maxBlock;
  p.cb.block = Math.min(cap, p.cb.block + n);
  const j = pwSum(p, 'onBlockDmg'); if (j && S.combat) { const t = rowEnemies(S, rowOf(S, p)).sort((a, c) => a.hp - c.hp)[0] || aliveEnemies(S)[0]; if (t) damageEnemy(S, p, t, j, false); }
}
function pwCube(p, id) { const c = p.cb.pwCubes = p.cb.pwCubes || {}; c[id] = (c[id] || 0) + 1; return c[id]; } // Würfel auf einer Kraftkarte
function exhaustPower(S, p, id) { const b = p.cb, i = b.powers.indexOf(id); if (i < 0) return; b.powers.splice(i, 1); if (b.pwCubes) delete b.pwCubes[id]; const u = S.uid++; b.cards[u] = id; b.exh.push(u); }
function hasPw(p, k) { return !!(p.cb && p.cb.powers.some(id => (C(id).pw || {})[k])); }
function pwSum(p, k) { return p.cb ? p.cb.powers.reduce((a, id) => a + ((C(id).pw || {})[k] || 0), 0) : 0; }
function exhaust(S, p, u) {
  const b = p.cb; const d = C(b.cards[u]); if (d.token) { delete b.cards[u]; return; } b.exh.push(u); hook('onExhaust', S, p, u);
  if (d.onExhaust) b.queue.push(...d.onExhaust.map(e => ({ e, ctx: {} })));
  const blk = pwSum(p, 'onExhaustBlock'); if (blk) addBlock(S, p, blk);
  const dr = pwSum(p, 'onExhaustDraw'); if (dr) drawCards(S, p, dr);
  const row = pwSum(p, 'onExhaustRow'); if (row) b.queue.push({ e: { k: 'aoeRow', n: row }, ctx: {} });
}

/* ---------- Schleime ---------- */
function growSlime(S, p, s, thenCmd) {
  if (s.lv < slimeLvMax(s)) s.lv++;
  p.cb.slimes.forEach(o => { const pas = C(o.id).pas; if (pas && pas.onGrowCmd) commandSlime(S, p, o); });
  if (thenCmd) commandSlime(S, p, s);
}
function slimeEffects(S, p, s) {
  const lv = C(s.id).lv[Math.min(s.lv, C(s.id).lv.length) - 1] || []; const ctx = { slime: s.uid };
  return lv.map(e => ({ e, ctx }));
}
// Command: Effekte VOR dem aktuellen Eintrag einreihen → laufen sofort, danach geht es weiter
function commandSlime(S, p, s) { const q = p.cb.queue; const i = q.indexOf(p.cb.cur); q.splice(i < 0 ? 0 : i, 0, ...slimeEffects(S, p, s)); }

/* ---------- Schaden ---------- */
function attack(S, p, t, hits, ctx, aoe) {
  const b = p.cb; const s = ctx.slime != null ? b.slimes.find(x => x.uid === ctx.slime) : null;
  let bonus = s ? s.str + s.tmp : (b.str + b.tmpStr) * (ctx.strMult || 1);
  if (!s && ctx.tackle) bonus += b.powers.reduce((a, id) => a + (C(id).pw.tackleBonus || 0), 0);
  if (!s && ctx.basic === 'str') bonus += relicPas(p, 'strikeBonus') + (b.powers.some(id => C(id).pw.starterBonus) ? 1 : 0);
  if (!s && ctx.zeroCost) bonus += relicPas(p, 'zeroAttackBonus');
  if (!s) bonus += hook('attackBonus', S, p, ctx, t) || 0;
  let tot = 0, why = '';
  for (const h of hits) {
    if (t.hp <= 0 || t.gone) break;
    // Regel: Weak −1 je Treffer, Vulnerable verdoppelt (Strength zuerst). Schwach gegen Vulnerable: beides entfällt.
    const w = !s && b.weak > 0, v = t.vuln > 0; let d = h + bonus;
    if (w && !v) { d -= 1; if (d <= 0) why = 'weak'; } else if (v && !w) d *= 2;
    d = Math.max(0, d); tot += d;
    damageEnemy(S, p, t, d, true);
  }
  if (tot === 0 && hits.length) evPush(S, { t: 'nodmg', uid: t.uid, pid: p.id, why: why || 'zero' }); // sichtbar machen, warum nichts passiert
  if (!s) hook('afterAttack', S, p, t, ctx);
  if (t.vuln) t.vuln--;
  if ((EN[t.id].pas || {}).thorns && t.spikes && !ctx.thornsDone) { ctx.thornsDone = 1; hurtPlayer(S, p, t.spikes); } // Dornen: 1 Schaden je Stachel
  if ((EN[t.id].pas || {}).burnOnAttack && t.cube === 0 && !t.gone && !ctx.burnGiven) { ctx.burnGiven = 1; addStatus(S, p, 'X_BURN', 1, 'disc'); }
  if (!aoe) consumeAttackTokens(S, p, ctx);
  if (ctx.onKill && (t.hp <= 0 || t.gone)) queue2front(p, ctx.onKill, ctx);
}
function consumeAttackTokens(S, p, ctx) { if (ctx.slime == null && p.cb.weak && !ctx.weakUsed && !(S && aliveEnemies(S).some(x => (EN[x.id].pas || {}).malaise))) { p.cb.weak--; ctx.weakUsed = 1; } }
function damageEnemy(S, p, t, d, isAttack, ignoreBlock) {
  const P = EN[t.id].pas || {};
  if (P.flying && isAttack) d = Math.min(d, 1); // Fliegen: höchstens 1 Schaden je Treffer
  if (P.slow && isAttack) d += 1; // Langsam: +1 Schaden je Treffer
  if (!ignoreBlock) { const blk = Math.min(t.block, d); t.block -= blk; d -= blk; }
  if (d > 0 && t.buffer > 0) { t.buffer--; d = 0; } // Puffer: Schaden verhindern, 1 Würfel weg
  if (d > 0 && P.barricadedBy && aliveEnemies(S).some(x => x.id === P.barricadedBy)) d = 0; // kann keine LP verlieren, solange die Barriere steht
  { const it = EN[t.id].intent; if (d > 0 && it.t === 'cube' && (it.rows[Math.min(t.cube, it.rows.length - 1)] || {}).inv) d = 0; } // Würfel auf unverwundbarer Aktion
  if (t.divinity) d = 0; // Göttlicher Schutz
  if (d > 0 && P.anger && !t.angered && t.hp - d <= 0) { t.angered = true; t.hp = Math.min(t.maxHp, P.anger * S.players.length); t.mode = 'f'; t.cube = EN[t.id].intent.rows.findIndex(r => r.m === 'f'); log(S, 'Zorn: Furienmodus!'); return; } // Zorn: heilt und wechselt sofort in den Furienmodus
  if (d > 0 && P.haste && !t.hasted && t.hp - d <= 0) { t.hasted = true; t.hp = Math.min(t.maxHp, P.haste * S.players.length); t.str = Math.min(8, t.str + 1); t.weak = 0; t.vuln = 0; log(S, 'Eile: der Zeitfresser erholt sich!'); return; } // Eile: einmalig heilen, +1 Strength, Marker weg
  if (d > 0 && P.blasphemy && !t.divinity && t.hp - d <= 0) { t.hp = 1; t.weak = 0; t.divinity = true; t.cube = EN[t.id].intent.rows.findIndex(r => r.div); return; } // Lästerung
  if (d > 0 && P.shift && rowPlayer(S, t.row) && rowPlayer(S, t.row).cb) addBlock(S, rowPlayer(S, t.row), Math.min(d, t.hp)); // Verschiebung: Spieler bekommt Block
  if (d > 0 && P.reactive && isAttack && S.combat) S.combat.die = 1 + Math.floor(rnd(S) * 6); // Reaktiv: Würfel neu werfen
  t.hp = Math.max(0, t.hp - d);
  const pas = EN[t.id].pas || {};
  if (d > 0 && pas.curl && !t.curl && t.hp > 0) { t.curl = true; t.block += pas.curl; }
  if (d > 0 && pas.angry && isAttack && t.hp > 0) t.str = Math.min(8, t.str + 1);
  if (t.hp <= 0 && !t.gone) killEnemy(S, t);
}
function killEnemy(S, t) {
  t.gone = true; t.dead = true;
  const pas = EN[t.id].pas || {};
  if (pas.spore) { const p = rowPlayer(S, t.row); if (p && p.cb && !hasPw(p, 'noDebuff')) p.cb.vuln = Math.min(3, p.cb.vuln + 1); }
  if (pas.mystic) S.combat.enemies.forEach(x => { const f = (EN[x.id].pas || {}).fury; if (f && !x.gone && x.row === t.row && !x.furyLock) { x.furyLock = f; x.str = Math.min(8, x.str + 1); } }); // Furie
  if (pas.terror) S.players.forEach(p => { if (p.cb) p.cb.vuln = 0; });
  if (pas.secondWind && S.combat) S.combat.next.push({ name: '@' + pas.secondWind, row: 0, str: t.str }); // Zweiter Atem: verdorbene Form folgt
  if (pas.malaise) S.players.forEach(p => { if (p.cb) p.cb.weak = 0; });
  if (pas.split && S.combat) S.players.forEach(p => { const r = rowOf(S, p); ['large', 'acid', 'spike'].forEach(nm => S.combat.next.push({ name: nm, row: r, str: nm === 'large' ? pas.splitStr || 0 : 0 })); }); // Teilung: je Spieler Groß-, Säure-, Stachelschleim
  if (pas.awaken && S.combat) S.combat.next.push({ name: '@' + pas.awaken, row: 0 }); // Erwachen: Phase 2 zu Beginn der nächsten Runde
  log(S, `Gegner besiegt.`);
}
function hurtPlayer(S, p, d, unblockable) {
  if (p.hp <= 0) return 0; let blk = 0;
  if (!unblockable) { blk = Math.min(p.cb.block, d); p.cb.block -= blk; d -= blk; }
  if (d > 0 && p.cb && (p.cb.noLoss || hook('preventLoss', S, p, d))) d = 0;
  if (p.cb && p.cb.capLoss) { const lost = p.cb.lostRound || 0; d = Math.max(0, Math.min(d, 1 - lost)); p.cb.lostRound = lost + d; }
  if (d > 0 && p.cb) p.cb.lostHp = true;
  evPush(S, { t: 'hurt', pid: p.id, dmg: d, blk });
  p.hp = Math.max(0, p.hp - d);
  if (p.hp <= 0) { const fi = (p.potions || []).findIndex(id => POTIONS[id] && POTIONS[id].fairy); if (fi >= 0) { backTo(S, 'pot', p.potions.splice(fi, 1)); p.hp = POTIONS['33_35'].fairy; log(S, 'Eine Fee rettet ' + p.name + '!'); } }
  if (p.hp <= 0) checkLose(S);
  return d;
}

/* ---------- Karten spielen ---------- */
function cardCost(S, p, u) {
  const b = p.cb, d = C(b.cards[u]);
  if (d.c === 'X') return b.energy;
  if (!b.f.nPlayed && S.combat) { const i = rowOf(S, p), sn = aliveEnemies(S).find(x => x.row === i && !x.all && (EN[x.id].pas || {}).snecko);
    if (sn) { const c = currentIntent(S, sn).find(x => x.k === 'confused'); if (c) return c.n; } } // Verwirrt: erste Karte kostet den Wert
  if (b.f.free || (b.free0 || []).includes(u)) return 0;
  if (d.t === 'A' && b.f.freeA) return 0;
  if (b.f.costOne) return 1;
  let c = d.c;
  if (d.t === 'S' && hasPw(p, 'corruption')) return 0;
  if (d.costIfLost != null && b.lostHp) c = d.costIfLost;
  { const hc = hook('cost', S, p, u, d, c); if (hc != null) c = hc; }
  if (d.t === 'A' && S.combat.freeAttack) return 0;
  if (d.freeIfSpent2 && b.f.spent2) return 0;
  if (d.retainDiscount) c -= b.hand.filter(x => x !== u && C(b.cards[x]).retain).length;
  if (d.tackleDiscount) c -= b.hand.filter(x => x !== u && C(b.cards[x]).tackle).length;
  if (b.f.discount && (d.t === 'P' || d.t === 'L')) c -= b.f.discount;
  return Math.max(0, c);
}
function timeWarpLimit(S) { const t = aliveEnemies(S).find(x => (EN[x.id].pas || {}).timeWarp); if (!t) return 99; const it = EN[t.id].intent; return it.rows[Math.min(t.cube, it.rows.length - 1)].clock || 99; }
function canPlay(S, p, u) {
  const b = p.cb; if (!b || !b.hand.includes(u) || b.prompt || b.queue.length || p.ready || b.endPending) return false;
  const d = C(b.cards[u]); if (d.unplayable || d.t === 'T') return false;
  if (b.f.noPlay) return false;
  if (S.combat && (b.f.nPlayed || 0) >= timeWarpLimit(S)) return false; // Zeitverzerrung: höchstens so viele Karten wie die Uhr zeigt
  if (d.playIf === 'allAttacks' && b.hand.some(x => C(b.cards[x]).t !== 'A')) return false;
  if (d.playIf === 'drawEmpty' && b.draw.length) return false;
  if (d.playIf === 'xPos' && b.energy <= 0) return false;
  if (d.playIf === 'onlyAttack' && b.hand.some(x => x !== u && C(b.cards[x]).t === 'A')) return false;
  if (b.hand.some(x => x !== u && C(b.cards[x]).haunted)) return false;
  if (b.hand.some(x => C(b.cards[x]).normality) && b.hand.length <= 2) return false;
  return cardCost(S, p, u) <= b.energy;
}
function playCard(S, p, u, target, opt) {
  opt = opt || {}; const b = p.cb, id = b.cards[u], d = C(id);
  const cost = opt.free ? 0 : cardCost(S, p, u); logCard(S, p, id); b.f.nPlayed = (b.f.nPlayed || 0) + 1;
  if (!opt.free) {
    b.energy -= cost;
    if (d.t === 'A' && S.combat.freeAttack && d.c !== 0) S.combat.freeAttack = false;
    if (b.f.discount && (d.t === 'P' || d.t === 'L')) b.f.discount = 0;
  }
  if (b.f.free) b.f.free = false; else if (b.f.costOne) b.f.costOne = false; else if (d.t === 'A' && b.f.freeA) b.f.freeA = false;
  b.free0 = (b.free0 || []).filter(x => x !== u);
  if (d.retain && b.hand.length) b.retainedNow = b.retainedNow;
  if (d.t === 'A') b.attacksPlayed = (b.attacksPlayed || 0) + 1;
  if (d.t === 'A') S.combat.lastA = id;
  if (d.t === 'P') { b.cf.playedPower = true; addBlock(S, p, relicPas(p, 'powerBlock')); b.powers.forEach(x => { if (C(x).pw.powerStr) b.str = Math.min(8, b.str + 1); }); }
  b.hand = b.hand.filter(x => x !== u);
  const ctx = { src: u, target, tp: opt.tp, shiv: !!d.shiv, cardT: d.t, tackle: !!d.tackle, x: d.c === 'X' ? cost : 0, basic: d.basic, zeroCost: cost === 0 && d.t === 'A' };
  // Gegner-Passiv: nach Fertigkeit 1 Schaden (wütender Elite)
  if (d.t === 'S') aliveEnemies(S).filter(e => e.enraged).forEach(() => hurtPlayer(S, p, 1));
  if (d.t === 'A') aliveEnemies(S).filter(e => (EN[e.id].pas || {}).sharpHide && e.mode === EN[e.id].pas.sharpHide).forEach(() => hurtPlayer(S, p, 1)); // Scharfe Haut (Verteidigungsmodus): 1 Schaden je Angriff
  if (S.phase !== 'combat') return;
  // Ablage
  if (opt.vanish) delete b.cards[u];
  else if (d.t === 'P') b.powers.push(id);
  else if (d.t === 'L') { const s = { uid: S.uid++, id, lv: 1, str: 0, tmp: 0, card: u }; b.slimes.push(s); if (opt.growAfter) queue(S, p, [{ k: 'growCmd', n: 1 }], ctx, opt.nested); }
  else if (d.exhaust || opt.exhaust || (d.t === 'S' && (hasPw(p, 'corruption') || aliveEnemies(S).some(x => (EN[x.id].pas || {}).corruption)))) exhaust(S, p, u); else b.disc.push(u); // Verderbnis des Bosses: Fertigkeiten erschöpfen
  // Effekte
  const effs = (d.t === 'L' ? d.onPlay || [] : d.e || []);
  let times = opt.twiceIfAttack && d.t === 'A' ? 2 : (d.t === 'A' && b.powers.some(x => C(x).pw.doubleAttack) && !b.f.doubled ? (b.f.doubled = 1, 2) : 1);
  if (d.t === 'A' && b.f.twiceA) { b.f.twiceA = false; times = 2; }
  if (d.t === 'A' && b.f.thriceA) { b.f.thriceA = false; times = 3; }
  if (d.t === 'S' && b.f.twiceS) { b.f.twiceS = false; times = 2; }
  if (d.basic === 'def' && b.powers.some(x => C(x).pw.starterBonus)) addBlock(S, p, 1);
  times += hook('extraTimes', S, p, d, u, ctx) || 0;
  b.resolving = (b.resolving || []).concat(u); // während die Karte abgehandelt wird, nicht neu mischen
  if (opt.nested) queue(S, p, [{ k: '_resolved', n: u }], ctx, true);
  for (let i = 0; i < times; i++) queue(S, p, effs, ctx, opt.nested);
  if (!opt.nested) queue(S, p, [{ k: '_resolved', n: u }], ctx);
  // Auslöser
  if (cost >= 2) { if (!b.f.spent2) b.f.spent2 = 1; b.slimes.forEach(s => { if (C(s.id).pas && C(s.id).pas.onSpend2Cmd) queue(S, p, [{ k: 'cmdThis', n: s.uid }], {}); }); }
  if (d.tackle) b.powers.forEach(x => { const pw = C(x).pw; if (pw.onTackleBlock) addBlock(S, p, pw.onTackleBlock); if (pw.playbook && !b.f.playbook) { b.f.playbook = 1; drawCards(S, p, pw.playbook); b.energy = Math.min(6, b.energy + 1); } });
  if (d.retain && b.powers.some(x => C(x).pw.retainCmdBuddy)) { const bd = b.slimes.find(s => s.buddy); if (bd) queue(S, p, [{ k: 'cmdThis', n: bd.uid }], {}); }
  hook('onPlay', S, p, d, u, ctx, cost);
  if (!opt.nested) pump(S, p);
}

/* ---------- Zugende ---------- */
function endTurn(S, p) { if (p.cb) p.cb.resolving = [];
  const b = p.cb; if (!b || p.ready || b.endPending || b.prompt || b.queue.length) return;
  b.endPending = true;
  (p.relics || []).forEach(r => { if (RELICS[r.id].endTurn) queue(S, p, RELICS[r.id].endTurn, {}); });
  b.hand.forEach(u => { const d = C(b.cards[u]); if (d.endTurnInHand) queue(S, p, d.endTurnInHand.map(x => x.k === 'exhaustSelf' ? { k: 'exhaustCard', n: u } : x.k === 'topOfDraw' ? { k: 'topCard', n: u } : x.k === 'slimeHurt' ? (aliveEnemies(S).some(e => (EN[e.id].pas || {}).slimeHurt) ? { k: 'loseHp', n: 1 } : { k: 'noop' }) : x.k === 'exhaustIfFire' ? (aliveEnemies(S).some(e => (EN[e.id].pas || {}).fireBreath) ? { k: 'exhaustCard', n: u } : { k: 'noop' }) : x), {}); });
  b.slimes.forEach(s => { const pas = C(s.id).pas; if (pas && pas.endTurnCmd) queue(S, p, [{ k: 'cmdThis', n: s.uid }], {}); });
  { const eb = pwSum(p, 'endBlock'), er = pwSum(p, 'endRow'); if (eb) queue(S, p, [{ k: 'block', n: eb }], {}); if (er) queue(S, p, [{ k: 'aoeRow', n: er }], {}); }
  b.powers.slice().forEach(id => { const pw = C(id).pw || {};
    if (pw.shaper) { addBlock(S, p, 2); if (pwCube(p, id) >= pw.shaper) exhaustPower(S, p, id); } // Shaper's Blessing
    if (pw.bomb && pwCube(p, id) >= 3) { aliveEnemies(S).slice().forEach(t => damageEnemy(S, p, t, pw.bomb)); exhaustPower(S, p, id); } // The Bomb
    if (pw.emptyHandAoe && !b.hand.length) queue(S, p, [{ k: 'aoeRow', n: pw.emptyHandAoe }], {}); // Panache
    if (pw.invincible) queue(S, p, [{ k: 'invincibleAsk', n: 0 }], {}); });
  hook('endTurn', S, p);
  pump(S, p);
}
function finishTurn(S, p) {
  const b = p.cb; b.endPending = false;
  // Curse-Brand (Boss), flüchtige Karten, Hand ablegen
  const hexes = b.hand.filter(u => C(b.cards[u]).hexLoss).length;
  if (hexes && aliveEnemies(S).some(e => (EN[e.id].pas || {}).hexBurn)) hurtPlayer(S, p, hexes, true);
  const keep = [];
  b.hand.forEach(u => { const d = C(b.cards[u]); if (d.ethereal) exhaust(S, p, u); else if (d.retain || b.f.retainAll || (b.f.keepU || []).includes(u)) { keep.push(u); b.retainedNow = true; } else b.disc.push(u); });
  b.hand = keep; b.retainedU = keep.slice();
  b.slimes.forEach(s => s.tmp = 0);
  p.ready = true;
  if (checkLose(S)) return;
  if (S.players.every(x => x.ready || x.hp <= 0)) enemyTurn(S);
}

/* ---------- Gegnerzug ---------- */
function enemyTurn(S) {
  const cb = S.combat; if (!cb || cb.over) return;
  // Ende des Spielerzugs: Poison wirkt (ignoriert Block, Marker bleiben liegen)
  aliveEnemies(S).forEach(e => { if (e.poison) damageEnemy(S, null, e, e.poison, false, true); });
  aliveEnemies(S).forEach(e => { const bz = (EN[e.id].pas || {}).berserk; if (bz) { e.hp = Math.max(0, e.hp - bz * S.players.length); if (e.hp <= 0) killEnemy(S, e); } }); // Berserker: verliert LP je Spieler
  if (checkEnd(S)) return;
  aliveEnemies(S).forEach(e => { e.blk0 = e.block; if (!(EN[e.id].pas || {}).barricade) e.block = 0; }); // Barrikade: verliert Block nicht · blk0: Block zu Beginn des Gegnerzugs (Moduswechsel)
  const order = aliveEnemies(S).slice().sort((a, b) => (a.all - b.all) || ((EN[a.id].pas || {}).last ? 1 : 0) - ((EN[b.id].pas || {}).last ? 1 : 0) || a.row - b.row);
  for (const e of order) {
    if (e.gone || e.hp <= 0) continue;
    const it0 = EN[e.id].intent, row0 = it0.t === 'cube' ? it0.rows[Math.min(e.cube, it0.rows.length - 1)] : null;
    if (row0 && row0.shift && !e.blk0) { e.mode = row0.shift; e.cube = it0.rows.findIndex(r => r.m === row0.shift); evPush(S, { t: 'eact', uid: e.uid, atk: false }); log(S, 'Moduswechsel.'); continue; } // Moduswechsel: ohne Block kein Angriff, Wechsel in den Verteidigungsmodus
    const acts = (EN[e.id].pas || {}).skipFirst && S.combat.round === 1 ? [] : currentIntent(S, e); // Runde 1: keine Aktion
    e.lastDrain = 0;
    evPush(S, { t: 'eact', uid: e.uid, atk: acts.some(ef => /dmg|aoe|hits/i.test(ef.k)) });
    const hp0 = S.players.map(p => p.hp);
    acts.forEach(ef => enemyEffect(S, e, ef));
    if ((EN[e.id].pas || {}).painful) S.players.forEach((p, i) => { if (p.cb && p.hp > 0 && p.hp < hp0[i]) addStatus(S, p, 'X_DAZE', 1, 'top'); }); // Schmerzhafte Stiche
    advanceCube(S, e);
    if (checkLose(S) || checkEnd(S)) return;
  }
  S.players.forEach(p => { if (p.cb) { p.cb.capLoss = false; p.cb.lostRound = 0; p.cb.noLoss = false; } });
  S.combat.freeAttack = false;
  startRound(S);
}
function currentIntent(S, e) {
  const it = EN[e.id].intent; const d = S.combat.die;
  if (it.t === 'one') return it.a;
  if (it.t === 'die') return it.r[d <= 2 ? 12 : d <= 4 ? 34 : 56];
  if (it.t === 'die6') return it.r[d] || [];
  if (it.t === 'die3') return it.r[e.furyLock ? (e.furyLock === 'top' ? 123 : 456) : d <= 3 ? 123 : 456];
  if (it.t === 'cube') return it.rows[Math.min(e.cube, it.rows.length - 1)].a;
  return [];
}
function advanceCube(S, e) {
  const it = EN[e.id].intent; if (it.t !== 'cube') return;
  if (it.modes) { const cur = it.rows[Math.min(e.cube, it.rows.length - 1)]; /* Modi: Würfel bleibt im Abschnitt des aktuellen Modus */
    if (cur.toMode) { e.mode = cur.toMode; e.cube = it.rows.findIndex(r => r.m === e.mode); return; }
    let n = e.cube + 1; if (n >= it.rows.length || it.rows[n].m !== e.mode) n = it.rows.findIndex(r => r.m === e.mode && !r.g); e.cube = n < 0 ? 0 : n; return; }
  e.cube++;
  if (it.rows[e.cube] && it.rows[e.cube].div && !e.divinity) e.cube = it.rows.length; // Göttlichkeit nur nach Lästerung
  if ((EN[e.id].pas || {}).rally && e.cube === it.rows.length - 1 && !aliveEnemies(S).some(x => (EN[x.id].pas || {}).dagger)) e.cube = it.rows.length; // Sammeln: ohne Dolche untere Aktion überspringen
  if (e.cube >= it.rows.length) { const r = it.rows.findIndex(x => !x.g); e.cube = r < 0 ? it.rows.length - 1 : r; }
}
function rowPlayer(S, row) { return S.players.find(p => rowOf(S, p) === row); }
function targetsOf(S, e) { const al = S.players.filter(p => p.hp > 0); if (e.all) return al; const p = rowPlayer(S, e.row); return p && p.hp > 0 ? [p] : al.slice(0, 1); }
function enemyEffect(S, e, ef) {
  const all = S.players.filter(p => p.hp > 0 && p.cb);
  const master = (EN[e.id].pas || {}).focus ? aliveEnemies(S).find(x => (EN[x.id].pas || {}).buffer) : null; // Fokus: Strength des Kugelmeisters
  const cur = (EN[e.id].pas || {}).curiosity; /* Neugier: je Treffer + Anzahl Kräfte des Ziels */
  const hit = (p, n) => { const w = e.weak > 0, v = p.cb.vuln > 0; let d = n + e.str + (master ? master.str : 0) + (cur ? p.cb.powers.length : 0); if (w && !v) d -= 1; else if (v && !w) d *= 2; d = Math.max(0, d); const real = hurtPlayer(S, p, d); e.lastDrain += real; };
  const terror = aliveEnemies(S).some(x => (EN[x.id].pas || {}).terror); // Schrecken: Vulnerable bleibt liegen
  const after = ps => { if (!terror) ps.forEach(p => { if (p.cb.vuln) p.cb.vuln--; }); if (e.weak) e.weak--; }; // je Angriff: ein Vulnerable je Ziel, ein Weak-Marker
  switch (ef.k) {
    case 'dmg': { const ps = targetsOf(S, e); ps.forEach(p => hit(p, ef.n)); after(ps); break; }
    case 'aoe': all.forEach(p => hit(p, ef.n)); after(all); break;
    case 'aoeHits': all.forEach(p => ef.n.forEach(n => hit(p, n))); after(all); break;
    case 'hits': { const ps = targetsOf(S, e); ps.forEach(p => ef.n.forEach(n => hit(p, n))); after(ps); break; }
    case 'confused': break;
    case 'healSelf': e.hp = Math.min(e.maxHp, e.hp + ef.n); break;
    case 'addSpike': e.spikes = Math.min(5, (e.spikes || 0) + ef.n); break;
    case 'slimed': targetsOf(S, e).forEach(p => addStatus(S, p, 'X_SLIMED', ef.n, 'disc')); break;
    case 'summonDaggers': { const np = S.players.length; let k = 0; while (aliveEnemies(S).filter(x => (EN[x.id].pas || {}).dagger).length < ef.n * np && k++ < 12) { const id = summonId(S, SUMMON.dagger); if (!id) break; S.combat.enemies.push(mkEnemy(S, id, k % np)); } break; }
    case 'summonShivs': S.players.forEach((p) => { const i = rowOf(S, p); let k = 0; while (aliveEnemies(S).filter(x => x.row === i && !x.all && (EN[x.id].pas || {}).shiv).length < ef.n && k++ < 6) { const id = summonId(S, SUMMON.shiv); if (!id) break; S.combat.enemies.push(mkEnemy(S, id, i)); } }); break;
    case 'reviveShivs': S.combat.enemies.forEach(x => { if (x.gone && !x.left && (EN[x.id].pas || {}).shiv) { x.gone = false; x.dead = false; x.hp = x.maxHp; } }); break; // wirkt über die Kartenkosten (Snecko)
    case 'healAll': aliveEnemies(S).forEach(x => x.hp = Math.min(x.maxHp, x.hp + ef.n)); break;
    case 'strAll': aliveEnemies(S).forEach(x => x.str = Math.min(8, x.str + ef.n)); break;
    case 'blockAll': aliveEnemies(S).forEach(x => x.block += ef.n); break;
    case 'blockTo': { const m = aliveEnemies(S).find(x => x.row === e.row && x !== e && (EN[x.id].pas || {}).mystic) || aliveEnemies(S).find(x => x !== e && /^11_0[7-9]|^11_10/.test(e.id) && (EN[x.id].boss)) || e; m.block += ef.n; break; }
    case 'reviveGrem': S.combat.enemies.forEach(x => { if (x.gone && !x.left && SUMMON.grem.includes(x.id)) { x.gone = false; x.dead = false; x.hp = x.maxHp; x.block = 0; } }); break;
    case 'reviveOrbs': S.combat.enemies.forEach(x => { if (x.gone && !x.left && (EN[x.id].pas || {}).orb) { x.gone = false; x.dead = false; x.hp = x.maxHp; x.block = 0; x.cube = 0; } }); break;
    case 'aoeVuln': all.filter(p => !hasPw(p, 'noDebuff')).forEach(p => p.cb.vuln = Math.min(3, p.cb.vuln + ef.n)); break;
    case 'aoeDaze': all.forEach(p => addStatus(S, p, 'X_DAZE', ef.n, 'top')); break;
    case 'aoeSlimed': all.forEach(p => addStatus(S, p, 'X_SLIMED', ef.n, 'disc')); break;
    case 'aoeBurn': all.forEach(p => addStatus(S, p, 'X_BURN', ef.n, 'disc')); break;
    case 'bufferPP': e.buffer = Math.min(5, (e.buffer || 0) + ef.n * S.players.length); break;
    case 'bufferMaster': { const m = aliveEnemies(S).find(x => (EN[x.id].pas || {}).buffer); if (m) m.buffer = Math.min(5, (m.buffer || 0) + ef.n); break; }
    case 'orbsPP': S.players.forEach((p, i) => { for (let k = 0; k < ef.n; k++) { const id = summonId(S, SUMMON.orb2); if (id) S.combat.enemies.push(mkEnemy(S, id, i)); } }); break;
    case 'summonAll': S.combat.enemies.push(mkEnemy(S, ef.n, 0, true)); break;
    case 'doubleBarrier': aliveEnemies(S).forEach(x => { if ((EN[x.id].pas || {}).burnOnAttack) { x.hp = Math.min(199, x.hp * 2); x.maxHp = Math.max(x.maxHp, x.hp); } /* max. 199: mehr zeigt die HP-Tafel nicht */ }); break;
    case 'block': e.block += ef.n; break;
    case 'str': e.str = Math.min(8, e.str + ef.n); break;
    case 'weak': targetsOf(S, e).filter(p => !hasPw(p, 'noDebuff')).forEach(p => p.cb.weak = Math.min(3, p.cb.weak + ef.n)); break;
    case 'vuln': targetsOf(S, e).filter(p => !hasPw(p, 'noDebuff')).forEach(p => p.cb.vuln = Math.min(3, p.cb.vuln + ef.n)); break;
    case 'aoeWeak': all.filter(p => !hasPw(p, 'noDebuff')).forEach(p => p.cb.weak = Math.min(3, p.cb.weak + ef.n)); break;
    case 'daze': targetsOf(S, e).forEach(p => addStatus(S, p, 'X_DAZE', ef.n, 'top')); break; // Karte: oben auf den Nachziehstapel
    case 'hexAll': all.forEach(p => addStatus(S, p, 'X_HEX', ef.n, S.combat.round ? 'disc' : 'draw')); break;
    case 'summonNext': S.combat.next.push({ name: ef.n, row: e.row }); break;
    case 'loseGold': targetsOf(S, e).forEach(p => p.gold = Math.max(0, p.gold - ef.n)); break;
    case 'leave': e.gone = true; e.left = true; break;
    case 'die': e.gone = true; break;
    case 'enrage': e.enraged = true; break;
    case 'blockPP': e.block += ef.n * S.players.length; break;
    case 'cleanseSelf': e.weak = 0; e.vuln = 0; break;
    case 'summonRows': S.players.forEach(p => { for (let k = 0; k < (ef.c || 1); k++) summonInto(S, ef.n, rowOf(S, p)); }); break; // je Spieler in seine Reihe
    case 'fillRows': S.players.forEach(p => { const r = rowOf(S, p); let k = 0; while (aliveEnemies(S).filter(x => x.row === r && !x.all && SUMMON[ef.n].includes(x.id)).length < (ef.c || 1) && k++ < 6) summonInto(S, ef.n, r); }); break; // auffüllen bis c je Spieler
    case 'summonLeft': { const x = mkEnemy(S, ef.n, 0, true), i = S.combat.enemies.indexOf(e); S.combat.enemies.splice(i < 0 ? 0 : i, 0, x); break; } // links daneben legen
    case 'wrath': e.wrath = true; break;
    case 'drain': e.block += e.lastDrain; break;
    case 'channel': S.players.forEach((p, i) => { if (p.hp > 0) summonInto(S, 'orb', i); }); break;
  }
}
function addStatus(S, p, id, n, where) {
  for (let i = 0; i < n; i++) { const u = S.uid++; p.cb.cards[u] = id; if (where === 'top') p.cb.draw.push(u); else if (where === 'draw') { p.cb.draw.push(u); shuffle(S, p.cb.draw); } else p.cb.disc.push(u); }
}

/* ---------- Kampfende ---------- */
function checkLose(S) {
  if (S.players.some(p => p.hp <= 0)) { S.phase = 'lose'; S.combat && (S.combat.over = true); log(S, 'Die Gruppe ist gefallen.'); return true; }
  return false;
}
function checkEnd(S) {
  const cb = S.combat; if (!cb || cb.over) return cb && cb.over;
  if (aliveEnemies(S).length || cb.next.length) return false;
  cb.over = true;
  if (cb.src) backTo(S, cb.src.key, cb.src.ids); // Begegnung/Elite unter ihren Stapel
  S.players.forEach(p => { if (p.cb && p.cb.borrowed && p.cb.borrowed.length) { returnCards(S, p, p.cb.borrowed); p.cb.borrowed = []; } }); // im Kampf verwandelte Karten zurück
  S.players.forEach(p => (p.relics || []).forEach(r => (RELICS[r.id].endCombat || []).forEach(x => { if (x.k === 'hpFloor' && p.hp < x.n) p.hp = x.n; })));
  S.players.forEach(p => { const h = CHARS[p.ch].endHeal; if (h && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + h); });
  combatRewards(S, cb.kind);
  log(S, 'Kampf gewonnen.');
  return true;
}
function drawReward(S, p, n) {
  const out = [];
  while (out.length < n && p.rewardPile.length) {
    const id = p.rewardPile.shift();
    if (C(id).ticket) { p.rewardPile.push(id); const r = drawRare(S, p, 1)[0]; if (r) out.push(r); }
    else out.push(id);
  }
  return out;
}
function drawRare(S, p, n) { const out = []; while (out.length < n && p.rarePile.length) out.push(p.rarePile.shift()); return out; }

/* ---------- Aktionen (einziger Einstieg von außen) ---------- */

// Rückgängig: nur die letzte ausgespielte Karte, solange dabei nichts Neues ans Licht kam
// (kein Zufall, keine gezogene Karte, keine offene Auswahl) und niemand sonst gehandelt hat.
let UNDO = null;
const PING_KINDS = ['help', 'atk', 'vuln', 'weak', 'poison'];
function act(S, pid, a) {
  if (a.t === 'ping') { // Markierung auf einem Monster für alle Spieler (kein Spielzug, Rückgängig bleibt erhalten)
    const cb = S.combat, e = cb && cb.enemies.find(x => x.uid === a.uid && !x.gone); if (!e || !S.players.some(q => q.id === pid)) return;
    cb.pings = (cb.pings || []).filter(x => !(x.pid === pid && x.uid === a.uid && (a.k === 'clear' || x.k === a.k)));
    if (PING_KINDS.includes(a.k)) { cb.pings.push({ uid: a.uid, k: a.k, pid }); evPush(S, { t: 'ping', uid: a.uid, k: a.k, pid }); }
    return; }
  if (a.t === 'undo') {
    if (UNDO && UNDO.pid === pid && S.undoPid === pid) { const snap = JSON.parse(UNDO.snap); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, snap); UNDO = null; S.undoPid = null; evPush(S, { t: 'undo', pid }); }
    return;
  }
  const isPlay = a.t === 'play' && S.phase === 'combat';
  const snap = isPlay ? JSON.stringify(Object.assign({}, S, { undoPid: null })) : null;
  const p0 = S.players.find(x => x.id === pid), rng0 = S.rng, draw0 = p0 && p0.cb ? p0.cb.draw.length : -1, hand0 = p0 && p0.cb ? p0.cb.hand.length : -1;
  actCore(S, pid, a);
  if (isPlay && p0 && p0.cb && S.phase === 'combat' && !S.combat.over && S.rng === rng0 && p0.cb.draw.length === draw0 && !p0.cb.prompt && !p0.cb.queue.length && p0.cb.hand.length < hand0) { UNDO = { pid, snap }; S.undoPid = pid; }
  else if (a.t !== 'name') { UNDO = null; S.undoPid = null; }
}
// Ereignisse für Animationen (Gegner greift an, Spieler wird getroffen …)
function evPush(S, e) { S.evSeq = (S.evSeq || 0) + 1; e.n = S.evSeq; (S.ev = S.ev || []).push(e); if (S.ev.length > 30) S.ev.shift(); }
function logCard(S, p, id) { S.log.push({ pid: p.id, c: id }); if (S.log.length > 40) S.log.shift(); }
function actCore(S, pid, a) {
  const p = S.players.find(x => x.id === pid);
  if (a.t === 'join') { addPlayer(S, pid, a.name, a.ch); return; }
  if (!p) return;
  if (a.t === 'name') { p.name = String(a.name || '').slice(0, 16) || p.name; return; }
  if (a.t === 'char' && S.phase === 'lobby') { const p = S.players.find(x => x.id === pid); const cd = CHARS[a.v]; if (p && cd) { p.ch = a.v; p.hp = p.maxHp = cd.hp; p.deck = cd.starter.slice(); } return; }
  if (a.t === 'start') { startRunFull(S); return; }
  if (a.t === 'asc' && S.phase === 'lobby') { S.asc = Math.max(0, Math.min(13, +a.v || 0)); return; }
  if (a.t === 'node' && S.phase === 'map') { const nx = mapNext(S); if (!nx.includes(a.id)) return;
    const m = S.mapA, alive = S.players.filter(x => x.hp > 0); m.votes = m.votes || {}; m.votes[pid] = a.id; // Vorschlag dieses Spielers
    if (!alive.every(x => m.votes[x.id] === a.id)) return; // erst wenn alle dasselbe Feld wählen, geht die Gruppe
    const node = m.nodes.find(n => n.id === a.id); enterRoom(S, node); return; }
  if (S.phase === 'tasks') { taskAct(S, p, a); tasksDone(S); return; }
  if (a.t === 'potionOut' && p.potions && p.potions[a.i]) { const id = p.potions[a.i]; if (POTIONS[id].outOfCombat) { backTo(S, 'pot', p.potions.splice(a.i, 1)); applyAll(S, p, POTIONS[id].a); } return; }
  if (S.phase === 'combat' && p.cb) {
    const b = p.cb;
    if (a.t === 'play' && canPlay(S, p, a.u)) playCard(S, p, a.u, a.target, a.tp != null ? { tp: a.tp } : undefined);
    else if (a.t === 'shiv' && (b.shivs || 0) > 0 && !b.prompt && !b.queue.length && !p.ready) { b.shivs--; const u = S.uid++; b.cards[u] = 'X_SHIV'; b.hand.push(u); playCard(S, p, u, a.target, { free: true, vanish: true }); } // Shiv-Marker: zählt als gespielter Angriff
    else if (a.t === 'answer' && b.prompt) {
      const pr = b.prompt, it = b.queue[0]; let ok = false;
      if (a.v === 'stop' && pr.canStop) ok = true;
      else if (pr.kind === 'enemy') ok = aliveEnemies(S).some(e => e.uid === a.v);
      else if (pr.kind === 'player') ok = S.players.some(x => x.id === a.v && x.hp > 0 && !(pr.notSelf && x === p));
      else ok = !pr.only || pr.only.includes(a.v);
      if (ok && it) { it.ans = a.v; b.prompt = null; pump(S, p); }
    }
    else if (a.t === 'end') endTurn(S, p);
    else if (a.t === 'potion') usePotion(S, p, a.i, a.target, a.tp);
    else if (a.t === 'hero') { if (p.cb && !p.cb.prompt) { hook('action', S, p, a.a, a.v); pump(S, p); } }
    else if (a.t === 'relic') useRelic(S, p, a.id, a.target);
    return;
  }
  if ((S.phase === 'win' || S.phase === 'lose') && a.t === 'again') {
    const keep = S.players.map(x => ({ id: x.id, name: x.name, ch: x.ch }));
    Object.assign(S, newGame(S.rng)); keep.forEach(k => addPlayer(S, k.id, k.name, k.ch));
  }
}
if (typeof module !== 'undefined') module.exports = { newGame, act, addPlayer, canPlay, cardCost, currentIntent, aliveEnemies };

/* ---------- Tränke & aktivierbare Relikte ---------- */
function usePotion(S, p, i, target, tp) {
  const b = p.cb, id = p.potions[i]; if (!id || !b || b.prompt || b.queue.length || p.ready) return;
  const P = POTIONS[id]; if (!P.a) return;
  backTo(S, 'pot', p.potions.splice(i, 1)); queue(S, p, P.a, { target: target != null ? +target : null, tp: tp }); pump(S, p);
}
function relicUsable(S, p, r) {
  const R = RELICS[r.id], b = p.cb; if (!b) return false;
  if (R.room) return !r.roomUsed;
  if (!R.once || r.used) return false;
  const w = R.once.when;
  if (R.once.cost && b.energy < R.once.cost) return false;
  if (w === 'playedPower') return !!b.cf.playedPower;
  if (w === 'shuffled') return !!b.cf.shuffled;
  if (w === 'lostHp') return b.lostHp;
  if (w === 'hasPotion') return p.potions.length > 0;
  if (w === 'statusInHand') return b.hand.some(u => ['X', 'C'].includes(C(b.cards[u]).t));
  if (w === 'handLe1') return b.hand.length <= 1;
  if (w === 'exhaust2') return b.exh.length >= 2;
  if (w === 'attacks3') return (b.attacksPlayed || 0) >= 3;
  return true;
}
function useRelic(S, p, id, target) {
  const r = (p.relics || []).find(x => x.id === id); const b = p.cb;
  if (!r || !b || b.prompt || b.queue.length || p.ready || !relicUsable(S, p, r)) return;
  const R = RELICS[id];
  if (R.room) { r.roomUsed = true; const cb = S.combat; if (R.room === 'reroll') cb.die = 1 + Math.floor(rnd(S) * 6); if (R.room === 'dieUp') cb.die = cb.die % 6 + 1; if (R.room === 'dieDown') cb.die = cb.die === 1 ? 6 : cb.die - 1; log(S, 'Würfel jetzt: ' + cb.die); return; }
  r.used = true; if (R.once.cost) b.energy -= R.once.cost;
  queue(S, p, R.once.a, { target: target != null ? +target : null }); pump(S, p);
}
