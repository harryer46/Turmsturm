/* =====================================================================
   HELD „AUTOMAT“ (Code DE) – nur Mechanik, neutrale IDs (Basis-Mod).
   Start 2256 (verb. 2204) · Belohnung 3046 (66, verb. 3047) · Selten 3070 (verb. 3116)
   Kugeln: L = Blitz, F = Frost, D = Dunkel
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('DE', '2256', '2204'), rw = heroAdder('DE', '3046', '3047'), rr = heroAdder('DE', '3070', '3116', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  const ch = (o, n) => E('channel', n || 1, { o });

  [0, 4, 6, 8].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { c: 0 }));
  [1, 5, 7, 9].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));
  st(2, { t: 'S', c: 1, e: [ch('L')] }, { c: 0 });
  st(3, { t: 'S', c: 1, e: [E('evoke', 2)] }, { c: 0 });

  pair(0, { t: 'A', c: 1, e: [E('dmg', 1), ch('L')] }, { e: [E('dmg', 2), ch('L')] });
  pair(2, { t: 'A', c: 1, e: [E('barrage', 0)] }, { e: [E('barrage', 1)] });
  pair(4, { t: 'A', c: 1, e: [E('dmg', 1), E('drawPerOrbType', 1)] }, { e: [E('dmg', 2), E('drawPerOrbType', 1)] });
  pair(6, { t: 'S', c: 1, e: [E('blockAny', 2)] }, { e: [E('blockAny', 3)] });
  pair(8, { t: 'A', c: 1, e: [E('aoe', 1), E('draw', 1)] }, { e: [E('aoe', 2), E('draw', 1)] });
  pair(10, { t: 'S', c: 0, exhaust: 1, e: [E('energy', 2), E('selfDaze', 1)] }, { e: [E('energy', 3), E('selfDaze', 1)] });
  pair(12, { t: 'S', c: 1, e: [E('block', 2), E('energyIf', 1, { cond: 'orbs3' })] }, { e: [E('block', 3), E('energyIf', 1, { cond: 'orbs3' })] });
  rw(14, { t: 'S', c: 3, lessPerPower: 1, e: [E('block', 3)] }, { e: [E('block', 4)] });
  rw(15, { t: 'S', c: 1, exhaust: 1, e: [E('block', 1), E('cardToHandFrom', 0, { pile: 'disc', why: 'Karte aus dem Ablagestapel auf die Hand' })] }, { exhaust: 0 });
  rw(16, { t: 'S', c: 'X', playIf: 'xPos', e: [E('blockXp', 1)] }, { e: [E('blockXp', 0), E('blockXp', 0)] });
  rw(17, { t: 'A', c: 3, e: [E('dmg', 5, { onKill: [E('energy', 3)] })] }, { e: [E('dmg', 7, { onKill: [E('energy', 3)] })] });
  pair(18, { t: 'A', c: 1, e: [E('dmg', 2), E('scrape', 0)] }, { e: [E('dmg', 3), E('scrape', 0)] });
  rw(20, { t: 'P', c: 2, pw: { startEnergy: 1 } }, { c: 1 });
  rw(21, { t: 'P', c: 1, pw: { startDraw: 1 } }, { c: 0 });
  rw(22, { t: 'P', c: 1, pw: { powerDraw: 2 } }, { pw: { powerDraw: 3 } });
  rw(23, { t: 'P', c: 1, pw: { loop: 1 } }, { pw: { loop: 2 } });
  rw(24, { t: 'P', c: 1, pw: { orbSlots: 2 } }, { pw: { orbSlots: 3 } });
  rw(25, { t: 'P', c: 1, pw: { startLightning: 1 } }, { pw: { startLightning: 2 } });
  rw(26, { t: 'S', c: 2, e: [E('block', 2), ch('F')] }, { e: [E('blockAny', 3), ch('F')] });
  pair(27, { t: 'S', c: 1, e: [ch('F')] }, { e: [ch('F'), E('draw', 1)] });
  pair(29, { t: 'A', c: 2, e: [E('dmg', 2), ch('F')] }, { e: [E('dmg', 3), ch('F')] });
  rw(31, { t: 'S', c: 1, e: [ch('D')] }, { c: 0 });
  rw(32, { t: 'A', c: 2, e: [E('aoe', 2), ch('D')] }, { e: [E('aoe', 3), ch('D')] });
  rw(33, { t: 'S', c: 1, e: [E('str', 1), E('removeOrbs', 0)] }, { c: 0 });
  pair(34, { t: 'A', c: 0, e: [E('dieSplit', 0, { lo: [E('dmg', 1)], hi: [E('dmg', 1), E('weak', 1)] })] }, { e: [E('dmg', 1), E('weak', 1)] });
  rw(36, { t: 'A', c: 1, e: [E('dieSplit', 0, { lo: [E('dmg', 1), E('vuln', 1)], hi: [E('dmg', 1)] })] }, { e: [E('dmg', 1), E('vuln', 1)] });
  pair(37, { t: 'A', c: 0, e: [E('claw', 0)] }, { e: [E('claw', 1)] });
  rw(39, { t: 'S', c: 0, e: [E('draw', 2), E('selfDaze', 1)] }, { e: [E('draw', 3), E('selfDaze', 1)] });
  pair(40, { t: 'S', c: 0, e: [E('block', 1), E('steam', 1)] }, { e: [E('block', 2), E('steam', 1)] });
  rw(42, { t: 'A', c: 2, lessPerPower: 1, e: [E('dmg', 3)] }, { e: [E('dmg', 4)] });
  rw(43, { t: 'A', c: 0, e: [E('dmg', 1), E('ftl', 1)] }, { e: [E('dmg', 2), E('ftl', 1)] });
  rw(44, { t: 'A', c: 1, e: [E('melt', 0), E('dmg', 2)] }, { e: [E('melt', 0), E('dmg', 3)] });
  rw(45, { t: 'S', c: 1, e: [E('recycle', 0)] }, { c: 0 });
  pair(46, { t: 'T', c: 0, ticket: 1 }, {});
  pair(48, { t: 'S', c: 1, e: [E('chaos', 1)] }, { c: 0 });
  pair(50, { t: 'S', c: 1, e: [E('recursion', 1)] }, { c: 0 });
  rw(52, { t: 'S', c: 'X', exhaust: 1, e: [E('tempest', 0)] }, { e: [E('tempest', 1)] });
  rw(53, { t: 'S', c: 1, e: [E('stack', 0)] }, { e: [E('stack', 1)] });
  rw(54, { t: 'S', c: 2, e: [E('block', 3), E('retainPick', 1)] }, { e: [E('block', 4), E('retainPick', 2)] });
  rw(55, { t: 'A', c: 1, e: [E('blizzard', 2)] }, { e: [E('blizzard', 3)] });
  rw(56, { t: 'P', c: 2, pw: { evokePlus: 1 } }, { c: 1 });
  rw(57, { t: 'S', c: 1, exhaust: 1, e: [E('doubleEnergy', 0)] }, { c: 0 });
  pair(58, { t: 'S', c: 1, e: [E('draw', 3)] }, { e: [E('draw', 4)] });
  rw(60, { t: 'A', c: 0, e: [E('claw', 0)] }, { e: [E('claw', 1)] });
  for (let i = 61; i <= 65; i++) rw(i, { t: 'A', c: 0, e: [E('claw', 0)] }, { e: [E('claw', 1)] });

  rr(0, { t: 'P', c: 2, pw: { lightPassive: 1 } }, { pw: { lightPassive: 2 } });
  rr(1, { t: 'P', c: 3, ethereal: 1, pw: { orbPassive: 1 } }, { ethereal: 0 });
  rr(2, { t: 'P', c: 2, pw: { buffer: 1 } }, { pw: { buffer: 2 } });
  rr(3, { t: 'P', c: 3, ethereal: 1, pw: { echo: 1 } }, { ethereal: 0 });
  rr(4, { t: 'P', c: 2, pw: { lightRow: 1 }, e: [ch('L', 2)] }, { e: [ch('L', 3)] });
  rr(5, { t: 'A', c: 1, retain: 1, e: [E('cleanseAny', 0), E('dmg', 3)] }, { e: [E('cleanseAll', 0), E('dmg', 4)] });
  rr(6, { t: 'A', c: 2, e: [E('aoe', 5), E('removeOrbs', 0)] }, { e: [E('aoe', 7), E('removeOrbs', 0)] });
  rr(7, { t: 'A', c: 3, e: [E('aoePerOrb', 4, { o: 'L' })] }, { e: [E('aoePerOrb', 6, { o: 'L' })] });
  rr(8, { t: 'S', c: 2, exhaust: 1, e: [ch('L'), ch('F'), ch('D')] }, { exhaust: 0 });
  rr(9, { t: 'S', c: 'X', e: [E('multicast', 0)] }, { e: [E('multicast', 1)] });
  rr(10, { t: 'A', c: 2, e: [E('dmg', 2), E('allForOne', 0)] }, { e: [E('dmg', 3), E('allForOne', 0)] });
  rr(11, { t: 'S', c: 0, exhaust: 1, e: [E('fission', 0)] }, { e: [E('fission', 1)] });
  rr(12, { t: 'A', c: 5, lessPerPower: 1, e: [E('dmg', 10)] }, { e: [E('dmg', 12)] });
  rr(13, { t: 'S', c: 0, exhaust: 1, e: [E('cardToHandFrom', 0, { pile: 'draw', why: 'Karte aus dem Nachziehstapel suchen' }), E('shuffleDraw', 0)] },
    { e: [E('cardToHandFrom', 0, { pile: 'draw', why: 'Karte aus dem Nachziehstapel suchen' }), E('cardToHandFrom', 0, { pile: 'draw', why: 'Zweite Karte suchen' }), E('shuffleDraw', 0)] });
  rr(14, { t: 'P', c: 1, pw: { darkPlus: 3 } }, { pw: { darkPlus: 5 } });

  CHARS.DE = { label: 'Automat', hp: 9, energy: 3, maxBlock: 10, color: '#2f7fd1', blurb: '9 LP · Kampfstart: Blitzkugel · Kugeln',
    start: [ch('L')], starter: idRange('2256', 10), reward: idRange('3046', 66), rare: idRange('3070', 15) };
  BOARDS.DE = { mod: 'base', guid: 'b293d2', ratio: 2398 / 1205, energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 }, hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 9 },
    slots: [[0.727, 0.475], [0.742, 0.240], [0.822, 0.120]] };

  const ORB = { L: '⚡', F: '❄', D: '🌑' };
  const slots = p => 3 + pwSum(p, 'orbSlots');
  const orbs = p => (p.cb.orbs = p.cb.orbs || []);
  function orbTarget(S, p) { const r = rowEnemies(S, rowOf(S, p)); const pool = r.length ? r : aliveEnemies(S); return pool.slice().sort((a, b) => a.hp - b.hp)[0]; }
  function zap(S, p, n) { if (hasPw(p, 'lightRow')) { rowEnemies(S, rowOf(S, p)).forEach(t => damageEnemy(S, p, t, n, false)); return; } const t = orbTarget(S, p); if (t) damageEnemy(S, p, t, n, false); }
  function passive(S, p, o) { const plus = pwSum(p, 'orbPassive');
    if (o === 'L') zap(S, p, 1 + plus + pwSum(p, 'lightPassive')); else if (o === 'F') addBlock(S, p, 1 + plus); }
  function evokeOne(S, p, o) { const plus = pwSum(p, 'evokePlus');
    if (o === 'L') zap(S, p, 2 + plus); else if (o === 'F') addBlock(S, p, 1 + plus);
    else if (o === 'D') { const t = orbTarget(S, p); if (t) damageEnemy(S, p, t, 3 + plus + p.cb.powers.length + pwSum(p, 'darkPlus'), false); } }
  function channel(S, p, o) { const a = orbs(p); if (a.length >= slots(p)) evokeOne(S, p, a.shift()); a.push(o); }
  const dieHi = S => S.combat.die >= 4;

  Object.assign(EXT, {
    channel(S, p, it, e) { for (let i = 0; i < e.n; i++) channel(S, p, e.o); return true; },
    evoke(S, p, it, e, b) { const o = orbs(p).shift(); if (o) for (let i = 0; i < e.n; i++) evokeOne(S, p, o); return true; },
    multicast(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; const o = orbs(p).shift(); if (o) for (let i = 0; i < n; i++) evokeOne(S, p, o); return true; },
    recursion(S, p) { const o = orbs(p).shift(); if (o) { evokeOne(S, p, o); channel(S, p, o); } return true; },
    removeOrbs(S, p) { p.cb.orbs = []; return true; },
    fission(S, p, it, e) { const a = orbs(p).splice(0); a.forEach(o => { if (e.n) evokeOne(S, p, o); p.cb.energy = Math.min(6, p.cb.energy + 1); }); drawCards(S, p, a.length); return true; },
    chaos(S, p) { const d = S.combat.die; channel(S, p, d <= 2 ? 'L' : d <= 4 ? 'F' : 'D'); return true; },
    tempest(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; for (let i = 0; i < n; i++) channel(S, p, 'L'); return true; },
    barrage(S, p, it, e) { const n = orbs(p).length + e.n; if (!n) return true; it.e = { k: 'hits', n: Array(n).fill(1) }; return doEffect(S, p, it); },
    drawPerOrbType(S, p, it, e) { drawCards(S, p, new Set(orbs(p)).size * e.n); return true; },
    stack(S, p, it, e) { const n = orbs(p).length + e.n; if (!n) return true; it.e = { k: 'blockAny', n }; return doEffect(S, p, it); },
    blizzard(S, p, it, e) { const n = e.n * orbs(p).filter(o => o === 'F').length; if (n) rowEnemies(S, rowOf(S, p)).forEach(t => attack(S, p, t, [n], {}, true)); return true; },
    aoePerOrb(S, p, it, e) { const n = e.n * orbs(p).filter(o => o === e.o).length; if (n) rowEnemies(S, rowOf(S, p)).forEach(t => attack(S, p, t, [n], {}, true)); return true; },
    blockXp(S, p, it, e, b, ctx) { addBlock(S, p, (ctx.x || 0) + e.n); return true; },
    claw(S, p, it, e, b) { b.claws = (b.claws || 0) + 1; it.e = { k: 'dmg', n: b.claws + e.n }; return doEffect(S, p, it); },
    scrape(S, p, it, e, b, ctx) { const top = b.disc.filter(u => u !== ctx.src).pop(); if (top != null && C(b.cards[top]).c === 0) { b.disc = b.disc.filter(x => x !== top); b.hand.push(top); } return true; },
    steam(S, p, it, e, b, ctx) { const top = b.disc.filter(u => u !== ctx.src).pop(); if (top != null && C(b.cards[top]).c === 0) blockFromCard(S, p, e.n); return true; },
    ftl(S, p, it, e, b) { if ((b.f.played || 0) <= 1) drawCards(S, p, e.n); return true; },
    melt(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx); if (!t) return false; if (!t.none) { t.block = 0; ctx.target = t.uid; } return true; },
    recycle(S, p, it, e, b, ctx) { const opts = b.hand.filter(u => u !== ctx.src); if (!opts.length) return true; if (ask(p, it, { kind: 'hand', why: 'Karte verbannen (Energie = Kosten)', only: opts })) return false;
      const u = it.ans; const c = C(b.cards[u]).c; b.hand = b.hand.filter(x => x !== u); exhaust(S, p, u); b.energy = Math.min(6, c === 'X' ? b.energy * 2 : b.energy + (c || 0)); return true; },
    doubleEnergy(S, p, it, e, b) { b.energy = Math.min(6, b.energy * 2); return true; },
    dieSplit(S, p, it, e, b, ctx) { queue2front(p, dieHi(S) ? e.hi : e.lo, ctx); return true; },
    allForOne(S, p, it, e, b, ctx) { const z = b.disc.filter(u => u !== ctx.src && C(b.cards[u]).c === 0); b.disc = b.disc.filter(u => !z.includes(u)); b.hand.push(...z); return true; },
    shuffleDraw(S, p, it, e, b) { b.draw = shuffle(S, b.draw); return true; },
  });
  HOOKS.DE = {
    startCombat(S, p) { p.cb.orbs = []; p.cb.claws = 0; },
    startRound(S, p) { const b = p.cb;
      const en = pwSum(p, 'startEnergy'); if (en) b.energy = Math.min(6, b.energy + en);
      const dr = pwSum(p, 'startDraw'); if (dr) drawCards(S, p, dr);
      for (let i = 0; i < pwSum(p, 'startLightning'); i++) channel(S, p, 'L');
      if (hasPw(p, 'echo')) { b.f.twiceA = b.f.twiceS = true; b.f.echo = 1; } },
    endTurn(S, p) { const a = orbs(p).slice(); a.forEach(o => passive(S, p, o)); const lp = pwSum(p, 'loop'); if (a[0]) for (let i = 0; i < lp; i++) passive(S, p, a[0]); },
    cost(S, p, u, d, c) { if (d.lessPerPower && typeof c === 'number') return Math.max(0, c - p.cb.powers.length); },
    onPlay(S, p, d) { const b = p.cb; b.f.played = (b.f.played || 0) + 1;
      if (d.t === 'P') { const n = pwSum(p, 'powerDraw'); if (n) drawCards(S, p, n); }
      if (b.f.echo && (d.t === 'A' || d.t === 'S')) { b.f.twiceA = b.f.twiceS = false; b.f.echo = 0; } },
    preventLoss(S, p) { const b = p.cb; const id = b.powers.find(x => C(x).pw.buffer); if (!id) return false;
      b.bufferUsed = (b.bufferUsed || 0) + 1; if (b.bufferUsed >= C(id).pw.buffer) { b.powers = b.powers.filter(x => x !== id); b.bufferUsed = 0; } return true; },
    ui(S, p) { const a = orbs(p), bd = BOARDS.DE;
      return { marks: a.map((o, i) => ({ x: bd.slots[i] ? bd.slots[i][0] : 0.9, y: bd.slots[i] ? bd.slots[i][1] : 0.1 + i * 0.1, html: ORB[o] })),
        panel: `<span class="hres" title="Kugeln">${a.map(o => ORB[o]).join('') || '○'}<small>${a.length}/${slots(p)}</small></span>${p.cb.claws ? `<span class="hres">🔴${p.cb.claws}</span>` : ''}` }; },
  };
})();
