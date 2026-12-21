/* Gemeinsame Bausteine für Helden-Module (nach engine.js laden) */
'use strict';
function heroAdder(hero, b, u, extra) {
  return (i, base, up) => {
    if (base.t === 'P' && !base.pw) base.pw = {};
    const k = b + '_' + String(i).padStart(2, '0'), v = u + '_' + String(i).padStart(2, '0');
    CARDS[k] = Object.assign({ up: v, hero }, extra || {}, base);
    CARDS[v] = Object.assign({ hero }, extra || {}, base, up || {});
  };
}
const idRange = (b, n) => Array.from({ length: n }, (_, i) => b + '_' + String(i).padStart(2, '0'));
// Ziel bestimmen (wie bei Schaden); gibt Gegner oder null (wartet auf Antwort) zurück
function pickTarget(S, p, it, ctx, why, fresh) {
  const al = aliveEnemies(S); if (!al.length) return { none: true };
  if (!fresh && ctx.target != null) { const t = al.find(x => x.uid === ctx.target); if (t) return t; }
  if (al.length === 1) return al[0];
  if (it.ans != null && it.ans !== 'stop') { const t = al.find(x => x.uid === it.ans); if (t) return t; }
  ask(p, it, { kind: 'enemy', why: why || 'Ziel wählen' }); return null;
}
function pickPlayer(S, p, it, why) {
  const al = S.players.filter(x => x.hp > 0 && x.cb); if (al.length === 1) return al[0];
  { const t = ctxPlayer(S, it.ctx); if (t) return t; } // Karte wurde direkt auf dieses Tableau gezogen
  if (it.ans != null) return S.players.find(x => x.id === it.ans) || p;
  ask(p, it, { kind: 'player', why }); return null;
}
function addPoison(S, p, t, n) { const tot = aliveEnemies(S).reduce((a, e) => a + (e.poison || 0), 0); t.poison = (t.poison || 0) + Math.max(0, Math.min(n, 30 - tot)); tokenPlaced(S, p, t); onDebuff(S, p); } // Regel: höchstens 30 Poison über alle Gegner
function tokenPlaced(S, p, t) { const n = p && p.cb ? pwSum(p, 'tokenDmg') : 0; if (n && t && t.hp > 0 && !t.gone) damageEnemy(S, p, t, n); } // Sadistic Nature
function onDebuff(S, p) { const n = pwSum(p, 'debuffBlock'); if (n && !p.cb.f.distracted) { p.cb.f.distracted = 1; addBlock(S, p, n); } }
function blockFromCard(S, p, n) { addBlock(S, p, n + pwSum(p, 'blockBonus') + (hook('blockBonus', S, p, {}) || 0)); }
// Allgemeine Zusatz-Effekte
Object.assign(EXT, {
  poison(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Poison auf …', e.ask); if (!t) return false; if (!t.none) addPoison(S, p, t, e.n); return true; },
  aoePoison(S, p, it, e) { rowEnemies(S, rowOf(S, p)).forEach(t => addPoison(S, p, t, e.n)); return true; },
  drawAny(S, p, it, e) { const t = pickPlayer(S, p, it, `${e.n} Karten ziehen lassen`); if (!t) return false; drawCards(S, t, e.n); return true; },
  energyAny(S, p, it, e) { const t = pickPlayer(S, p, it, `+${e.n} Energie an`); if (!t) return false; t.cb.energy = Math.min(6, t.cb.energy + e.n); return true; },
  dmgT(S, p, it, e, b, ctx) { // Schaden mit Bonus je nach Ziel
    const t = pickTarget(S, p, it, ctx); if (!t) return false; if (t.none) return true;
    let n = e.n; const c = e.cond;
    if (c === 'poisoned' && t.poison) n += e.plus; if (c === 'fullHp' && t.hp >= t.maxHp) n += e.plus;
    if (c === 'choke') n += e.plus * ((t.weak || 0) + (t.poison || 0));
    if (c === 'shiv' && b.shivs > 0) n += e.plus;
    attack(S, p, t, [n], ctx); return true;
  },
  discardAnyFor(S, p, it, e, b, ctx) { // beliebig viele abwerfen, je Karte Effekte
    it.cnt = it.cnt || 0; const opts = b.hand.filter(u => u !== ctx.src);
    if (opts.length && it.ans !== 'stop') {
      if (it.ans != null && b.hand.includes(it.ans)) { const u = it.ans; b.hand = b.hand.filter(x => x !== u); b.disc.push(u); discarded(S, p, u); it.cnt++; it.ans = undefined; }
      if (b.hand.some(u => u !== ctx.src) && ask(p, it, { kind: 'hand', why: `Abwerfen (${it.cnt} bisher) – fertig mit „Stopp“`, only: b.hand.filter(u => u !== ctx.src), canStop: true })) return false;
      if (it.ans != null && it.ans !== 'stop' && b.hand.includes(it.ans)) return EXT.discardAnyFor(S, p, it, e, b, ctx);
    }
    const n = it.cnt + (e.bonus || 0); for (let i = 0; i < n; i++) queue2front(p, e.per, ctx); return true;
  },
  hitsX(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + (e.plus || 0); if (n <= 0) return true; it.e = { k: 'hits', n: Array(n).fill(e.n) }; return doEffect(S, p, it); },
  blockIf(S, p, it, e, b) { const ok = e.cond === 'shiv' ? b.shivs > 0 : e.cond === 'discarded' ? b.f.discarded : e.cond === 'wrath' ? b.stance === 'wrath' : false; if (ok) blockFromCard(S, p, e.n); return true; },
  energyIf(S, p, it, e, b, ctx) { const ok = e.cond === 'discarded' ? b.f.discarded : e.cond === 'retained' ? (b.retainedU || []).includes(ctx.src) : e.cond === 'orbs3' ? (b.orbs || []).length >= 3 : false; if (ok) b.energy = Math.min(6, b.energy + e.n); return true; },
  retainPick(S, p, it, e, b) { it.left = it.left == null ? e.n : it.left; if (!b.hand.length || it.left <= 0 || it.ans === 'stop') return true;
    if (it.ans != null) { (b.f.keepU = b.f.keepU || []).push(it.ans); it.left--; it.ans = undefined; if (it.left <= 0) return true; }
    const only = b.hand.filter(u => !(b.f.keepU || []).includes(u)); if (!only.length) return true;
    if (ask(p, it, { kind: 'hand', why: `Karte behalten (${it.left}) – oder „Stopp“`, only, canStop: true })) return false; return EXT.retainPick(S, p, it, e, b); },
  cardToHandFrom(S, p, it, e, b, ctx) { const src = b[e.pile].filter(u => u !== ctx.src); if (!src.length) return true; if (ask(p, it, { kind: 'draw', why: e.why || 'Karte auf die Hand', only: src })) return false;
    b[e.pile] = b[e.pile].filter(x => x !== it.ans); b.hand.push(it.ans); if (e.retain) (b.f.keepU = b.f.keepU || []).push(it.ans); return true; },
  noMorePlays(S, p, it, e, b) { b.f.noPlay = true; return true; },
});
// Block aus Karten berücksichtigt Bonus-Kräfte
const _blockEff = EXT.blockC = (S, p, it, e) => { blockFromCard(S, p, e.n); return true; };
