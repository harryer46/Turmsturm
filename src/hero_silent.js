/* =====================================================================
   HELD „GIFTKLINGE“ (Code SI) – nur Mechanik, neutrale IDs (Basis-Mod).
   Start 2195 (verb. 2209) · Belohnung 3067 (verb. 3120) · Selten 3069 (verb. 3121)
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('SI', '2195', '2209'), rw = heroAdder('SI', '3067', '3120'), rr = heroAdder('SI', '3069', '3121', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  // Wurfmesser: Spielmarke als 0-Kosten-Angriff, bleibt auf der Hand bis zum Einsatz
  CARDS.X_SHIV = { t: 'A', c: 0, shiv: 1, token: 1, retain: 1, exhaust: 1, e: [E('dmg', 1)], name: 'Wurfmesser' };

  st(0, { t: 'S', c: 1, e: [E('block', 2), E('discardN', 1)] }, { e: [E('block', 3), E('discardN', 1)] });
  st(1, { t: 'A', c: 0, e: [E('dmg', 1), E('weak', 1)] }, { e: [E('dmg', 2), E('weak', 1)] });
  [2, 3, 4, 5, 11].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));
  [6, 7, 8, 9, 10].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));

  pair(0, { t: 'S', c: 1, e: [E('draw', 3), E('discardN', 1)] }, { e: [E('draw', 4), E('discardN', 1)] });
  pair(2, { t: 'S', c: 1, e: [E('shiv', 1), E('block', 1)] }, { e: [E('shiv', 2), E('block', 1)] });
  rw(4, { t: 'S', c: 0, retain: 1, e: [E('energyIf', 2, { cond: 'retained' })] }, { e: [E('energyIf', 3, { cond: 'retained' })] });
  pair(5, { t: 'A', c: 0, e: [E('dmgT', 1, { cond: 'shiv', plus: 1 })] }, { e: [E('dmgT', 2, { cond: 'shiv', plus: 1 })] });
  pair(7, { t: 'A', c: 1, e: [E('aoeHits', [1, 1])] }, { e: [E('aoeHits', [1, 1, 1])] });
  pair(9, { t: 'T', c: 0, ticket: 1 }, {});
  pair(11, { t: 'S', c: 1, e: [E('blockAny', 1), E('blockAny', 1)] }, { e: [E('blockAny', 1), E('blockAny', 1), E('blockAny', 1)] });
  pair(13, { t: 'S', c: 0, e: [E('block', 1), E('blockIf', 1, { cond: 'shiv' })] }, { e: [E('block', 2), E('blockIf', 1, { cond: 'shiv' })] });
  pair(15, { t: 'A', c: 2, e: [E('dmg', 3), E('energyIf', 2, { cond: 'discarded' })] }, { e: [E('dmg', 4), E('energyIf', 2, { cond: 'discarded' })] });
  pair(17, { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 1), E('poison', 1)] }, { e: [E('dmg', 1), E('poison', 2)] });
  rw(19, { t: 'S', c: 1, exhaust: 1, e: [E('block', 1), E('aoeWeak', 1)] }, { e: [E('block', 3), E('aoeWeak', 1)] });
  pair(20, { t: 'S', c: 1, e: [E('block', 1), E('draw', 2)] }, { e: [E('block', 2), E('draw', 2)] });
  pair(22, { t: 'S', c: 1, e: [E('shiv', 2)] }, { e: [E('shiv', 3)] });
  pair(24, { t: 'A', c: 1, e: [E('dmg', 2), E('draw', 1), E('discardN', 1)] }, { e: [E('dmg', 3), E('draw', 1), E('discardN', 1)] });
  pair(26, { t: 'S', c: 1, e: [E('poison', 1)] }, { c: 0 });
  pair(28, { t: 'S', c: 0, e: [E('draw', 1), E('discardN', 1)] }, { e: [E('draw', 2), E('discardN', 2)] });
  rw(30, { t: 'A', c: 1, e: [E('dmgT', 2, { cond: 'poisoned', plus: 2 })] }, { e: [E('dmgT', 3, { cond: 'poisoned', plus: 2 })] });
  rw(31, { t: 'P', c: 2, pw: { debuffBlock: 2 } }, { c: 1 });
  rw(32, { t: 'S', c: 0, exhaust: 1, e: [E('discardAnyFor', 0, { per: [E('energy', 1)] })] }, { e: [E('discardAnyFor', 0, { per: [E('energy', 1)], bonus: 1 })] });
  rw(33, { t: 'S', c: 1, e: [E('block', 2), E('blockIf', 1, { cond: 'discarded' })] }, { e: [E('block', 3), E('blockIf', 1, { cond: 'discarded' })] });
  rw(34, { t: 'P', c: 1, pw: { endRetain: 1 } }, { pw: { endRetain: 2 } });
  rw(35, { t: 'P', c: 1, pw: { shivDmg: 1 } }, { c: 0 });
  rw(36, { t: 'A', c: 1, e: [E('aoe', 2), E('discardN', 1)] }, { e: [E('aoe', 3), E('discardN', 1)] });
  rw(37, { t: 'A', c: 0, exhaust: 1, e: [E('dmgT', 2, { cond: 'fullHp', plus: 2 })] }, { e: [E('dmgT', 4, { cond: 'fullHp', plus: 2 })] });
  rw(38, { t: 'S', c: 0, exhaust: 1, e: [E('gamble', 0)] }, { exhaust: 0 });
  rw(39, { t: 'S', c: 1, exhaust: 1, e: [E('poisonMult', 2)] }, { e: [E('poisonMult', 3)] });
  rw(40, { t: 'S', c: 2, e: [E('shiv', 4)] }, { e: [E('shiv', 5)] });
  rw(41, { t: 'S', c: 2, e: [E('poison', 1, { ask: 1 }), E('poison', 1, { ask: 1 })] }, { e: [E('poison', 1, { ask: 1 }), E('poison', 1, { ask: 1 }), E('poison', 1, { ask: 1 })] });
  rw(42, { t: 'X', c: 0, unplayable: 1, onDiscard: [E('draw', 2)] }, { onDiscard: [E('draw', 3)] });
  rw(43, { t: 'X', c: 0, unplayable: 1, onDiscard: [E('energy', 2), E('exhaustSelf', 0)] }, { onDiscard: [E('energy', 3), E('exhaustSelf', 0)] });
  rw(44, { t: 'S', c: 2, exhaust: 1, e: [E('aoePoison', 1), E('aoeWeak', 1)] }, { e: [E('aoePoison', 2), E('aoeWeak', 1)] });
  rw(45, { t: 'S', c: 1, exhaust: 1, e: [E('vuln', 1)] }, { exhaust: 0 });
  rw(46, { t: 'S', c: 0, e: [E('escapePlan', 1)] }, { e: [E('block', 1), E('draw', 1)] });
  rw(47, { t: 'A', c: 2, e: [E('dmg', 2), E('block', 2)] }, { e: [E('dmg', 3), E('block', 3)] });
  rw(48, { t: 'A', c: 'X', e: [E('hitsX', 1, { plus: 1 })] }, { e: [E('hitsX', 2, { plus: 0 })] });
  rw(49, { t: 'A', c: 1, e: [E('finisher', 1)] }, { e: [E('finisher', 2)] });
  rw(50, { t: 'A', c: 1, e: [E('flechettes', 0)] }, { e: [E('flechettes', 1)] });
  rw(51, { t: 'P', c: 1, pw: { startShiv: 1 } }, { pw: { startShiv: 2 } });
  rw(52, { t: 'S', c: 2, e: [E('weak', 1), E('block', 3)] }, { e: [E('weak', 1), E('block', 4)] });
  rw(53, { t: 'P', c: 1, pw: { startPoison: 1 } }, { pw: { startPoisonAoe: 1 } });
  rw(54, { t: 'P', c: 2, pw: { blockBonus: 1 } }, { retain: 1 });
  rw(55, { t: 'A', c: 0, costIfLostUp: 2, e: [E('dmg', 2)] }, { costIfLostUp: 1, e: [E('dmg', 3)] });
  rw(56, { t: 'S', c: 1, e: [E('drawTo', 6)] }, { e: [E('drawTo', 7)] });
  rw(57, { t: 'A', c: 2, e: [E('dmg', 3), E('drawAny', 2)] }, { e: [E('dmg', 4), E('drawAny', 2)] });
  rw(58, { t: 'S', c: 0, exhaust: 1, e: [E('energyAny', 1)] }, { e: [E('energyAny', 2)] });
  rw(59, { t: 'A', c: 2, e: [E('dmgT', 3, { cond: 'choke', plus: 1 })] }, { e: [E('dmgT', 4, { cond: 'choke', plus: 1 })] });

  rr(0, { t: 'P', c: 3, pw: { envenom: 1 } }, { c: 2 });
  rr(1, { t: 'P', c: 2, pw: { shuffleRow: 5 } }, { pw: { shuffleRow: 7 } });
  rr(2, { t: 'S', c: 0, exhaust: 1, e: [E('energy', 1), E('draw', 2)] }, { e: [E('energy', 2), E('draw', 2)] });
  rr(3, { t: 'S', c: 3, e: [E('bulletTime', 0)] }, { c: 2 });
  rr(4, { t: 'S', c: 1, e: [E('nextSkillTwice', 1)] }, { c: 0 });
  rr(5, { t: 'A', c: 1, exhaust: 1, e: [E('aoe', 3)] }, { e: [E('aoe', 4)] });
  rr(6, { t: 'A', c: 1, e: [E('dmg', 2), E('unload', 1)] }, { e: [E('dmg', 2), E('unload', 2)] });
  rr(7, { t: 'S', c: 'X', exhaust: 1, e: [E('malaise', 0)] }, { e: [E('malaise', 1)] });
  rr(8, { t: 'A', c: 0, playIf: 'drawEmpty', e: [E('aoe', 10)] }, { e: [E('aoe', 12)] });
  rr(9, { t: 'S', c: 1, e: [E('discardAnyFor', 0, { per: [E('shiv', 1)] })] }, { e: [E('discardAnyFor', 0, { per: [E('shiv', 1)], bonus: 1 })] });
  rr(10, { t: 'S', c: 2, e: [E('poison', 2), E('corpse', 6)] }, { e: [E('poison', 3), E('corpse', 10)] });
  rr(11, { t: 'P', c: 1, pw: { startDrawDiscard: 1 } }, { c: 0 });
  rr(12, { t: 'P', c: 3, pw: { wraith: 2 } }, { pw: { wraith: 3 } });
  rr(13, { t: 'P', c: 1, pw: { discardBlock: 1 } }, { c: 0 });
  rr(14, { t: 'S', c: 'X', exhaust: 1, e: [E('doppel', 0)] }, { exhaust: 0 });

  CHARS.SI = { label: 'Giftklinge', hp: 9, energy: 3, maxBlock: 20, color: '#2e8b57', blurb: '9 LP · Kampfstart: 2 ziehen · Messer & Gift',
    start: [E('draw', 2)], starter: idRange('2195', 12), reward: idRange('3067', 60), rare: idRange('3069', 15) };
  BOARDS.SI = { mod: 'base', guid: '9ee996', ratio: 2398 / 1205, energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 }, hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 9 } };

  Object.assign(EXT, {
    shiv(S, p, it, e, b) { const have = [...b.hand, ...b.draw, ...b.disc].filter(u => b.cards[u] === 'X_SHIV').length; for (let i = 0; i < Math.min(e.n, 5 - have); i++) { const u = S.uid++; b.cards[u] = 'X_SHIV'; b.hand.push(u); } return true; }, // Regel: höchstens 5 Wurfmesser
    gamble(S, p, it, e, b, ctx) { const h = b.hand.filter(u => u !== ctx.src); b.hand = b.hand.filter(u => u === ctx.src); h.forEach(u => { b.disc.push(u); discarded(S, p, u); }); drawCards(S, p, h.length); return true; },
    poisonMult(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Gift vervielfachen bei …'); if (!t) return false; if (!t.none) t.poison = Math.min(30, (t.poison || 0) * e.n); return true; },
    escapePlan(S, p, it, e, b) { const before = b.hand.length; drawCards(S, p, 1); const u = b.hand[b.hand.length - 1]; if (b.hand.length > before && C(b.cards[u]).t === 'S') blockFromCard(S, p, e.n); return true; },
    finisher(S, p, it, e, b) { const n = Math.max(0, (b.attacksPlayed || 1) - 1); if (!n) return true; it.e = { k: 'hits', n: Array(n).fill(e.n) }; return doEffect(S, p, it); },
    flechettes(S, p, it, e, b, ctx) { const n = b.hand.filter(u => u !== ctx.src && C(b.cards[u]).t === 'S').length + e.n; if (!n) return true; it.e = { k: 'hits', n: Array(n).fill(1) }; return doEffect(S, p, it); },
    bulletTime(S, p, it, e, b, ctx) { b.f.zeroU = b.hand.filter(u => u !== ctx.src); b.f.noDraw = b.f.drawLock = true; return true; },
    unload(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx); if (!t) return false; if (t.none) return true;
      b.hand.filter(u => C(b.cards[u]).shiv).forEach(u => { b.hand = b.hand.filter(x => x !== u); delete b.cards[u]; b.attacksPlayed = (b.attacksPlayed || 0) + 1; if (t.hp > 0) attack(S, p, t, [1 + e.n], { shiv: true }); }); return true; },
    malaise(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; if (n <= 0) return true; const t = pickTarget(S, p, it, ctx, 'Schwäche + Gift auf …'); if (!t) return false; if (!t.none) { t.weak = Math.min(3, (t.weak || 0) + n); addPoison(S, p, t, n); } return true; },
    corpse(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Leichenexplosion anheften an …'); if (!t) return false; if (!t.none) t.corpse = Math.max(t.corpse || 0, e.n); return true; },
    doppel(S, p, it, e, b, ctx) { const id = b.f.lastAS; if (!id) return true; const d = C(id); const c = d.c === 'X' ? 0 : d.c; if (c !== (ctx.x || 0) && d.c !== 'X') return true;
      const u = S.uid++; b.cards[u] = id; b.hand.push(u); playCard(S, p, u, null, { free: true, nested: true, vanish: true }); return true; },
  });
  // Leichenexplosion: beim Tod Schaden an die Reihe (wird nach jedem Schaden geprüft)
  const _dmgE = damageEnemy;
  HOOKS.SI = {
    attackBonus(S, p, ctx) { return ctx.shiv ? pwSum(p, 'shivDmg') : 0; },
    afterAttack(S, p, t) { if (hasPw(p, 'envenom') && t.hp > 0) addPoison(S, p, t, 1); corpseCheck(S, p, t); },
    startRound(S, p) { const b = p.cb;
      const sv = pwSum(p, 'startShiv'); if (sv) EXT.shiv(S, p, {}, { n: sv }, b);
      if (pwSum(p, 'startPoisonAoe')) rowEnemies(S, rowOf(S, p)).forEach(t => addPoison(S, p, t, 1));
      else if (pwSum(p, 'startPoison')) queue(S, p, [E('poison', pwSum(p, 'startPoison'))], {});
      if (pwSum(p, 'startDrawDiscard')) queue(S, p, [E('draw', 1), E('discardN', 1)], {});
      const w = b.powers.find(id => C(id).pw.wraith); if (w) { b.capLoss = true; b.lostRound = 0; b.wraithCubes = (b.wraithCubes || 0) + 1; if (b.wraithCubes > C(w).pw.wraith) { b.powers = b.powers.filter(x => x !== w); b.capLoss = false; } }
      aliveEnemies(S).forEach(t => corpseCheck(S, p, t)); },
    endTurn(S, p) { const n = pwSum(p, 'endRetain'); if (n) queue(S, p, [E('retainPick', n)], {}); },
    onShuffle(S, p) { const n = pwSum(p, 'shuffleRow'); if (n && p.cb.queue) p.cb.queue.push({ e: { k: 'aoeRow', n }, ctx: {} }); },
    onDiscard(S, p) { const n = pwSum(p, 'discardBlock'); if (n && !p.cb.f.afterImg) { p.cb.f.afterImg = 1; addBlock(S, p, n); } },
    cost(S, p, u, d, c) { const b = p.cb; if ((b.f.zeroU || []).includes(u)) return 0; if (d.costIfLostUp != null && b.lostHp) return d.costIfLostUp; },
    onPlay(S, p, d, u) { const b = p.cb; if ((d.t === 'A' || d.t === 'S') && !(d.e || []).some(x => x.k === 'doppel') && b.cards[u]) b.f.lastAS = b.cards[u];
      if (d.pw && d.pw.wraith) { b.capLoss = true; b.lostRound = b.lostRound || 0; b.wraithCubes = 0; } },
  };
  function corpseCheck(S, p, t) { if (t.corpse && t.hp <= 0) { const n = t.corpse; t.corpse = 0; rowEnemies(S, t.row).forEach(x => x.hp > 0 && damageEnemy(S, p, x, n, false)); } }
  // Fremde Helden profitieren nicht – Gift auf Gegner wird vom Engine-Rundenende verrechnet.
})();
