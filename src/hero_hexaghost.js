/* =====================================================================
   HELD „GEISTERFLAMME“ (Code HG) – nur Mechanik, neutrale IDs (Downfall-Mod).
   Start 30 (verb. 22) · Belohnung 21 (verb. 50) · Selten 16 (verb. 44)
   Heat 1–6 (Würfel auf dem Rad) · Ghostflames-Marken: einsetzen = Schaden in Höhe der Heat
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('HG', '30', '22'), rw = heroAdder('HG', '21', '50'), rr = heroAdder('HG', '16', '44', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  const H = (min, then, els) => E('ifHeat', 0, { min, then, else: els }), X2 = (then) => E('ifExh2', 0, { then });
  const adv = n => E('advance', n || 1), ret = n => E('retract', n || 1), fl = n => E('flame', n || 1);

  [0, 1, 2, 3].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));
  st(4, { t: 'S', c: 1, e: [E('block', 1), adv()] }, { e: [E('block', 2), adv()] });
  st(5, { t: 'A', c: 0, e: [E('heatDmg', 1, { min: 2, plus: 1 })] }, { e: [E('heatDmg', 2, { min: 2, plus: 1 })] });
  [6, 7, 8, 9].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));

  pair(0, { t: 'S', c: 2, e: [E('blockAny', 2), adv()] }, { e: [E('blockAny', 3), adv()] });
  pair(2, { t: 'A', c: 2, e: [E('dmg', 2), fl()] }, { e: [E('dmg', 3), fl()] });
  pair(4, { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 2), E('draw', 2)] }, { e: [E('dmg', 3), E('draw', 3)] });
  pair(6, { t: 'A', c: 1, e: [E('aoe', 1), H(2, [E('aoe', 1)])] }, { e: [E('aoe', 1), H(2, [E('aoeHits', [1, 1])])] });
  pair(8, { t: 'S', c: 1, exhaust: 1, e: [fl()] }, { c: 0 });
  pair(10, { t: 'A', c: 0, e: [E('dmg', 1), X2([E('dmg', 1)])] }, { e: [E('dmg', 1), X2([E('hits', [1, 1])])] });
  pair(12, { t: 'S', c: 1, e: [E('block', 2), H(3, [E('draw', 2)])] }, { e: [E('block', 3), H(3, [E('draw', 2)])] });
  pair(14, { t: 'S', c: 2, e: [E('block', 3), E('exhaustPick', 1)] }, { e: [E('block', 4), E('exhaustPick', 1)] });
  pair(16, { t: 'A', c: 1, e: [E('dmg', 2), E('exhaustPick', 1)] }, { e: [E('dmg', 3), E('exhaustPick', 1)] });
  pair(18, { t: 'A', c: 1, e: [E('dmg', 1), adv()] }, { e: [E('dmg', 2), adv()] });
  pair(20, { t: 'S', c: 0, e: [E('block', 1), X2([E('block', 1)])] }, { e: [E('block', 2), X2([E('block', 1)])] });
  pair(22, { t: 'S', c: 2, e: [E('block', 2), fl()] }, { e: [E('block', 3), fl()] });
  pair(24, { t: 'A', c: 1, onExhaust: [E('str', 1)], e: [E('dmg', 2)] }, { e: [E('dmg', 3)] });
  pair(26, { t: 'A', c: 1, e: [E('dmg', 2), E('flameBonus', 1)] }, { e: [E('dmg', 2), E('flameBonus', 3)] });
  pair(28, { t: 'S', c: 1, e: [E('draw', 2), adv()] }, { e: [E('draw', 3), adv()] });
  pair(30, { t: 'T', c: 0, ticket: 1 }, {});
  rw(32, { t: 'S', c: 1, exhaust: 1, e: [E('energy', 2), H(4, [E('energy', 1)])] }, { e: [E('energy', 3), H(4, [E('energy', 1)])] });
  rw(33, { t: 'A', c: 1, e: [E('dmg', 2), E('ifUsedFlame', 0, { then: [E('draw', 2)] })] }, { e: [E('dmg', 3), E('ifUsedFlame', 0, { then: [E('draw', 2)] })] });
  rw(34, { t: 'A', c: 1, e: [E('hits', [1, 1]), X2([E('weak', 1)])] }, { e: [E('hits', [1, 1, 1]), X2([E('weak', 1)])] });
  rw(35, { t: 'P', c: 2, pw: { flameBlock: 2 } }, { pw: { flameBlock: 3 } });
  rw(36, { t: 'A', c: 2, e: [E('aoePerExh', 2)] }, { e: [E('aoePerExh', 3)] });
  rw(37, { t: 'S', c: 1, e: [E('block', 2), E('exhNext', 1)] }, { e: [E('block', 3), E('exhNext', 1)] });
  rw(38, { t: 'S', c: 1, exhaust: 1, e: [E('blockHeat', 0)] }, { exhaust: 0 });
  rw(39, { t: 'S', c: 1, e: [E('block', 2), H(2, [E('weak', 2)]), ret()] }, { e: [E('block', 3), H(2, [E('weak', 2)]), ret()] });
  rw(40, { t: 'S', c: 'X', exhaust: 1, e: [E('advanceX', 0)] }, { e: [E('advanceX', 1)] });
  rw(41, { t: 'A', c: 2, e: [E('aoeHeat', 3, { min: 4, plus: 2 })] }, { e: [E('aoeHeat', 4, { min: 4, plus: 2 })] });
  rw(42, { t: 'A', c: 2, e: [E('divider', 0)] }, { e: [E('divider', 1)] });
  rw(43, { t: 'P', c: 1, pw: { startAdvance: 1 } }, { c: 0 });
  rw(44, { t: 'S', c: 1, exhaust: 1, e: [H(2, [E('str', 1), ret()])] }, { exhaust: 0 });
  rw(45, { t: 'A', c: 1, e: [E('dmg', 2), H(5, [E('echoLast', 0)])] }, { e: [E('dmg', 3), H(5, [E('echoLast', 0)])] });
  rw(46, { t: 'P', c: 2, pw: { payFlame: 1 } }, { c: 1 });
  rw(47, { t: 'S', c: 2, e: [fl(), E('flameAll', 0, { row: 1 })] }, { c: 1 });
  rw(48, { t: 'S', c: 1, onExhaust: [adv(2)], e: [E('block', 2)] }, { e: [E('block', 3)] });
  rw(49, { t: 'S', c: 1, onExhaust: [E('energy', 2)], e: [E('draw', 2)] }, { e: [E('draw', 3)] });
  rw(50, { t: 'A', c: 0, e: [E('dmg', 1), H(4, [fl()])] }, { e: [E('dmg', 1), H(2, [fl()])] });
  rw(51, { t: 'P', c: 1, pw: { exhaustFlame: 1 } }, { c: 0 });
  rw(52, { t: 'S', c: 1, e: [E('exhaustPick', 1), E('draw', 3), ret()] }, { e: [E('exhaustPick', 1), E('draw', 4), ret()] });
  rw(53, { t: 'A', c: 1, e: [E('dmg', 2), E('vuln', 1), ret()] }, { e: [E('dmg', 3), E('vuln', 1), ret()] });
  rw(54, { t: 'A', c: 2, e: [E('dmg', 2), E('block', 2), H(5, [E('weak', 1), E('vuln', 1)])] }, { e: [E('dmg', 2), E('block', 2), H(4, [E('weak', 1), E('vuln', 1)])] });
  rw(55, { t: 'S', c: 1, exhaust: 1, e: [E('blockAny', 3)] }, { e: [E('blockAny', 4)] });
  rw(56, { t: 'S', c: 4, exhaust: 1, lessPerExh: 1, e: [E('str', 1)] }, { exhaust: 0 });
  rw(57, { t: 'S', c: 1, e: [adv(), H(5, [E('str', 1)])] }, { e: [adv(), H(4, [E('str', 1)])] });
  rw(58, { t: 'P', c: 1, pw: { advanceBlock: 1 } }, { c: 0 });
  rw(59, { t: 'P', c: 1, pw: { startSacrifice: 1 } }, { c: 0 });
  rw(60, { t: 'S', c: 0, retain: 1, e: [E('block', 1), E('exhaustPick', 1)] }, { e: [E('block', 2), E('exhaustPick', 1)] });

  rr(0, { t: 'P', c: 2, pw: { devilsDance: 1 } }, { c: 1 });
  rr(1, { t: 'S', c: 2, e: [H(3, [E('weak', 1, { fresh: 1 }), E('weak', 1, { fresh: 1 }), E('vuln', 1, { fresh: 1 }), E('vuln', 1, { fresh: 1 })]), ret(2)] },
    { c: 1, e: [H(3, [E('weak', 1, { fresh: 1 }), E('weak', 1, { fresh: 1 }), E('weak', 1, { fresh: 1 }), E('vuln', 1, { fresh: 1 }), E('vuln', 1, { fresh: 1 }), E('vuln', 1, { fresh: 1 })]), ret(2)] });
  rr(2, { t: 'S', c: 2, exhaust: 1, e: [E('flameAll', 0, { refund: 1 })] }, { c: 1 });
  rr(3, { t: 'P', c: 3, pw: { infernal: 2 } }, { pw: { infernal: 3 } });
  rr(4, { t: 'P', c: 1, pw: { heatMoveDmg: 2 } }, { pw: { heatMoveDmg: 3 } });
  rr(5, { t: 'A', c: 0, e: [H(6, [E('aoe', 6)])] }, { e: [H(6, [E('aoe', 9)])] });
  rr(6, { t: 'A', c: 2, e: [E('choose', 0, { opts: [[E('hits', [1, 1, 1])], [E('dmg', 2), adv()], [E('aoe', 3)]] })] }, { e: [E('choose', 0, { opts: [[E('hits', [2, 2, 2])], [E('dmg', 3), adv()], [E('aoe', 4)]] })] });
  rr(7, { t: 'S', c: 2, exhaust: 1, e: [E('strPerExhAttack', 1)] }, { c: 1 });
  rr(8, { t: 'A', c: 1, e: [E('dmg', 2), H(2, [E('draw', 2)]), H(4, [E('block', 2)]), H(6, [E('dmg', 4)])] }, { e: [E('dmg', 3), H(2, [E('draw', 3)]), H(4, [E('block', 3)]), H(6, [E('dmg', 6)])] });
  rr(9, { t: 'P', c: 3, pw: { unleash: 1 } }, { c: 2 });
  rr(10, { t: 'S', c: 0, exhaust: 1, e: [E('energy', 2), adv()] }, { e: [E('energy', 2), adv(2)] });
  rr(11, { t: 'P', c: 1, pw: { crispy: 1 } }, { c: 0 });
  rr(12, { t: 'S', c: 3, exhaust: 1, e: [fl(3)] }, { e: [fl(4)] });
  rr(13, { t: 'S', c: 6, lessPerHeat: 1, e: [E('blockAny', 4)] }, { e: [E('blockAny', 6)] });
  rr(14, { t: 'A', c: 3, e: [E('hits', [4, 4]), E('exhaustHandAll', 0)] }, { e: [E('hits', [6, 6]), E('exhaustHandAll', 0)] });
  rr(15, { t: 'S', c: 1, exhaust: 1, e: [E('exhToTop', 2)] }, { e: [E('exhToTop', 3)] });

  CHARS.HG = { label: 'Ghostflame', hp: 9, energy: 3, maxBlock: 20, color: '#3bbf6a', blurb: '9 LP · Heat-Rad 1–6 · Ghostflames',
    start: [fl()], starter: idRange('30', 10), reward: idRange('21', 61), rare: idRange('16', 16) };
  BOARDS.HG = { mod: 'df', guid: 'b293d2', ratio: 2398 / 1205, energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 }, hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 9 },
    wheel: [[0.8749, 0.1385], [0.9502, 0.3915], [0.8764, 0.6399], [0.7248, 0.6401], [0.6592, 0.3917], [0.7249, 0.1398]] };

  const heat = p => p.cb.heat || 1;
  function move(S, p, dir, n) { const b = p.cb; for (let i = 0; i < n; i++) { const h = Math.max(1, Math.min(6, heat(p) + dir)); if (h === heat(p)) continue; b.heat = h;
    if (dir > 0) { const vb = pwSum(p, 'advanceBlock'); if (vb) addBlock(S, p, vb); }
    const pd = pwSum(p, 'heatMoveDmg'); if (pd) { const t = rowEnemies(S, rowOf(S, p)).sort((a, c) => a.hp - c.hp)[0] || aliveEnemies(S)[0]; if (t) damageEnemy(S, p, t, pd, false); } } }
  function flameDmg(S, p) { const b = p.cb; let n = heat(p) + (b.f.flameBonus || 0); b.f.flameBonus = 0; if (hasPw(p, 'crispy') && !b.f.crispy) { b.f.crispy = 1; n *= 2; } return n; }
  function afterFlame(S, p) { const b = p.cb; b.f.usedFlame = 1; const fb = pwSum(p, 'flameBlock'); if (fb && !b.f.fblock) { b.f.fblock = 1; addBlock(S, p, fb); } }
  Object.assign(EXT, {
    advance(S, p, it, e) { move(S, p, 1, e.n); return true; },
    retract(S, p, it, e) { move(S, p, -1, e.n); return true; },
    advanceX(S, p, it, e, b, ctx) { move(S, p, 1, (ctx.x || 0) + e.n); return true; },
    flame(S, p, it, e, b) { b.flames = (b.flames || 0) + e.n; return true; },
    flameBonus(S, p, it, e, b) { b.f.flameBonus = (b.f.flameBonus || 0) + e.n; return true; },
    useFlame(S, p, it, e, b, ctx) { if (!b.flames) return true; const t = pickTarget(S, p, it, ctx || {}, `Ghostflame (${heat(p)} Schaden) auf …`); if (!t) return false;
      if (!t.none) { b.flames--; damageEnemy(S, p, t, flameDmg(S, p), false); afterFlame(S, p); } return true; },
    flameAll(S, p, it, e, b) { const n = b.flames || 0; b.flames = 0;
      for (let i = 0; i < n; i++) { const d = flameDmg(S, p); if (e.row) rowEnemies(S, rowOf(S, p)).forEach(t => damageEnemy(S, p, t, d, false)); else { const t = rowEnemies(S, rowOf(S, p)).sort((a, c) => a.hp - c.hp)[0] || aliveEnemies(S)[0]; if (t) damageEnemy(S, p, t, d, false); } afterFlame(S, p); }
      if (e.refund) b.flames = n; return true; },
    ifHeat(S, p, it, e, b, ctx) { const l = heat(p) >= e.min ? e.then : e.else; if (l) queue2front(p, l, ctx); return true; },
    ifExh2(S, p, it, e, b, ctx) { if (b.exh.length >= 2) queue2front(p, e.then, ctx); return true; },
    ifUsedFlame(S, p, it, e, b, ctx) { if (b.f.usedFlame) queue2front(p, e.then, ctx); return true; },
    heatDmg(S, p, it, e) { it.e = { k: 'dmg', n: e.n + (heat(p) >= e.min ? e.plus : 0) }; return doEffect(S, p, it); },
    aoeHeat(S, p, it, e) { it.e = { k: 'aoe', n: e.n + (heat(p) >= e.min ? e.plus : 0) }; return doEffect(S, p, it); },
    aoePerExh(S, p, it, e, b) { it.e = { k: 'aoe', n: e.n + b.exh.length }; return doEffect(S, p, it); },
    divider(S, p, it, e) { it.e = { k: 'hits', n: Array(heat(p) + e.n).fill(1) }; return doEffect(S, p, it); },
    blockHeat(S, p) { blockFromCard(S, p, heat(p)); return true; },
    exhNext(S, p, it, e, b) { b.f.exhNext = 1; return true; },
    echoLast(S, p, it, e, b) { const id = S.combat.lastA; if (!id) return true; const u = S.uid++; b.cards[u] = id; b.hand.push(u); playCard(S, p, u, null, { free: true, nested: true, vanish: true }); return true; },
    strPerExhAttack(S, p, it, e, b) { b.str = Math.min(8, b.str + e.n * b.exh.filter(u => C(b.cards[u]).t === 'A').length); return true; },
    exhaustHandAll(S, p, it, e, b, ctx) { const h = b.hand.filter(u => u !== ctx.src); b.hand = b.hand.filter(u => u === ctx.src); h.forEach(u => exhaust(S, p, u)); return true; },
    exhToTop(S, p, it, e, b, ctx) { it.left = it.left == null ? e.n : it.left; const only = b.exh.filter(u => u !== ctx.src); if (!only.length || it.left <= 0 || it.ans === 'stop') return true;
      if (it.ans != null) { b.exh = b.exh.filter(x => x !== it.ans); b.draw.push(it.ans); it.left--; it.ans = undefined; return EXT.exhToTop(S, p, it, e, b, ctx); }
      if (ask(p, it, { kind: 'draw', why: `Karte aus dem Exhaust-Stapel oben auf den Nachziehstapel (${it.left})`, only, canStop: true })) return false; return true; },
  });
  HOOKS.HG = {
    startCombat(S, p) { const b = p.cb; b.heat = 1; b.flames = 0; },
    startRound(S, p) { const b = p.cb;
      const sa = pwSum(p, 'startAdvance'); if (sa) move(S, p, 1, sa);
      const dd = pwSum(p, 'devilsDance'); if (dd) { b.energy = Math.min(6, b.energy + dd); drawCards(S, p, dd); move(S, p, -1, dd); }
      const inf = pwSum(p, 'infernal'); if (inf) { if (heat(p) >= 6) { move(S, p, -1, 6); b.str = Math.min(8, b.str + inf); } else move(S, p, 1, 2); }
      if (pwSum(p, 'startSacrifice')) queue(S, p, [E('exhaustPick', 1), E('block', 1)], {}); },
    endTurn(S, p) { if (hasPw(p, 'unleash')) queue(S, p, [{ k: 'aoeRow', n: p.cb.exh.length }], {}); },
    cost(S, p, u, d, c) { if (typeof c !== 'number') return; if (d.lessPerExh) return Math.max(0, c - p.cb.exh.length); if (d.lessPerHeat) return Math.max(0, c - heat(p)); },
    onPlay(S, p, d, u) { const b = p.cb; if (b.f.exhNext && !(d.e || []).some(x => x.k === 'exhNext') && b.disc.includes(u)) { b.f.exhNext = 0; b.disc = b.disc.filter(x => x !== u); exhaust(S, p, u); } },
    onExhaust(S, p) { const b = p.cb; if (hasPw(p, 'exhaustFlame') && !b.f.rain) { b.f.rain = 1; b.flames = (b.flames || 0) + 1; } },
    action(S, p, a, v) { const b = p.cb;
      if (a === 'flame' && b.flames) queue(S, p, [E('useFlame', 1)], v != null && v !== '' && !isNaN(+v) ? { target: +v } : {}); // Marker aufs Monster gezogen: Ziel steht fest
      if (a === 'payFlame' && hasPw(p, 'payFlame') && !b.f.paid && b.energy > 0) { b.f.paid = 1; b.energy--; b.flames = (b.flames || 0) + 1; } },
    ui(S, p) { const b = p.cb, w = BOARDS.HG.wheel[heat(p) - 1];
      const btn = (b.flames ? `<button class="hres mir" data-a="heroact" data-v="flame">🔥${b.flames}<small>${heat(p)} Schaden</small></button>` : '') +
        (hasPw(p, 'payFlame') && !b.f.paid ? `<button class="hres" data-a="heroact" data-v="payFlame">⚡→🔥</button>` : '');
      return { marks: [{ x: w[0], y: w[1], cube: 'energy' }], imgPanel: btn, panel: `<span class="hres">Heat ${heat(p)}</span>` + btn }; },
  };
})();
