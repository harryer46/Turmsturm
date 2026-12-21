/* =====================================================================
   FARBLOSE KARTEN (Basis 42_xx, verbessert 05_xx) – nur Mechanik
   ===================================================================== */
'use strict';
(function () {
  const B = {}, U = {};
  const add = (i, base, up) => { const k = '42_' + i, u = '05_' + i; B[k] = Object.assign({ up: u, col: 1 }, base); U[u] = Object.assign({ col: 1 }, base, up); };
  add('00', { t: 'A', c: 1, e: [E('dmg', 2), E('block', 2, { if: 'hp4' })] }, { e: [E('dmg', 3), E('block', 3, { if: 'hp4' })] });
  add('01', { t: 'S', c: 1, exhaust: 1, e: [E('block', 2), E('exhaustToDiscard', 1)] }, { e: [E('block', 3), E('exhaustToDiscard', 2)] });
  add('02', { t: 'S', c: 0, retain: 1, e: [E('draw', 2, { if: 'retainedLast' })] }, { e: [E('draw', 3, { if: 'retainedLast' })] });
  add('03', { t: 'A', c: 2, e: [E('dmgPerSkillInHand', 1), E('blockPerAttackInHand', 1)] }, { e: [E('dmgPerSkillInHand', 2), E('blockPerAttackInHand', 1)] });
  add('04', { t: 'P', c: 2, pw: { noDebuff: 1 }, e: [E('block', 4), E('cleanse', 1)] }, { e: [E('block', 6), E('cleanse', 1)] });
  add('05', { t: 'S', c: 0, exhaust: 1, e: [E('scryTake', 3, { type: 'S' })] }, { exhaust: 0 });
  add('06', { t: 'S', c: 0, exhaust: 1, e: [E('scryTake', 3, { type: 'A' })] }, { exhaust: 0 });
  add('07', { t: 'P', c: 0, pw: { noBlockTurns: 2 }, e: [E('panicBlock', 5)] }, { e: [E('panicBlock', 7)] }); // Panic Button
  add('08', { t: 'A', c: 0, exhaust: 1, e: [E('dmg', 3, { killEnergy: 2 })] }, { e: [E('dmg', 4, { killEnergy: 3 })] });
  add('09', { t: 'P', c: 2, pw: { shaper: 2 } }, { pw: { shaper: 3 } });
  add('10', { t: 'A', c: 3, rare: 1, e: [E('hits', [2, 2, 2])] }, { e: [E('hits', [2, 2, 2, 2])] });
  add('11', { t: 'P', c: 2, rare: 1, pw: { shuffleStr: 1 } }, { c: 1 });
  add('12', { t: 'P', c: 3, rare: 1, pw: { powerStr: 1 } }, { c: 2 });
  add('13', { t: 'P', c: 3, rare: 1, pw: { invincible: 1 } }, { c: 2 });
  add('14', { t: 'A', c: 1, rare: 1, e: [E('exhaustTopDraw', 2), E('dmgPerExhaust', 1)] }, { e: [E('exhaustTopDraw', 3), E('dmgPerExhaust', 1)] });
  add('15', { t: 'S', c: 3, rare: 1, exhaust: 1, e: [E('block', 2), E('vuln', 2), E('weak', 2)] }, { e: [E('block', 2), E('vuln', 3), E('weak', 3)] });
  add('16', { t: 'A', c: 0, exhaust: 1, e: [E('aoe', 2, { firstTurnBonus: 1 })] }, { e: [E('aoe', 2, { firstTurnBonus: 3 })] });
  add('17', { t: 'S', c: 0, e: [E('blockAny', 1)] }, { e: [E('blockAny', 2)] });
  add('18', { t: 'A', c: 2, e: [E('dmgPerOtherInHand', 0)] }, { e: [E('dmgPerOtherInHand', 1)] });
  add('19', { t: 'S', c: 0, exhaust: 1, e: [E('block', 1), E('draw', 1)] }, { exhaust: 0 });
  add('20', { t: 'A', c: 0, exhaust: 1, e: [E('dmg', 1), E('draw', 1)] }, { exhaust: 0 });
  add('21', { t: 'A', c: 0, e: [E('dmg', 1), E('swapRow', 0)] }, { e: [E('dmg', 2), E('swapRow', 0)] }); // Swift Strike: danach darfst du die Reihe mit einem Mitspieler tauschen
  add('22', { t: 'S', c: 0, retain: 1, exhaust: 1, e: [E('cleanseAny', 1)] }, { e: [E('cleanseAll', 1)] });
  add('23', { t: 'S', c: 0, exhaust: 1, e: [E('exhaustHandOpt', 3)] }, { e: [E('exhaustHandOpt', 5)] });
  add('24', { t: 'S', c: 0, exhaust: 1, e: [E('weak', 1)] }, { e: [E('weak', 2)] });
  add('25', { t: 'S', c: 2, exhaust: 1, e: [E('vuln', 2)] }, { e: [E('vuln', 3)] });
  add('26', { t: 'P', c: 1, pw: { tokenDmg: 1 } }, { pw: { tokenDmg: 2 } });
  add('27', { t: 'P', c: 0, pw: { emptyHandAoe: 3 } }, { pw: { emptyHandAoe: 5 } });
  add('28', { t: 'S', c: 0, exhaust: 1, e: [E('draw', 2), E('handToTop', 1)] }, { e: [E('draw', 3), E('handToTop', 1)] });
  add('29', { t: 'S', c: 0, exhaust: 1, e: [E('nextFree', 1)] }, { retain: 1 });
  add('30', { t: 'S', c: 0, e: [E('draw', 2, { if: 'noAttackInHand' })] }, { e: [E('draw', 3, { if: 'noAttackInHand' })] });
  add('31', { t: 'S', c: 0, exhaust: 1, e: [E('blockPerAttacker', 2)] }, { e: [E('blockPerAttacker', 3)] });
  add('32', { t: 'S', c: 1, ethereal: 1, exhaust: 1, e: [E('capLoss', 1)] }, { ethereal: 0 });
  add('33', { t: 'P', c: 2, rare: 1, pw: { bomb: 10 } }, { pw: { bomb: 12 } });
  add('34', { t: 'P', c: 2, rare: 1, pw: { mayhem: 1 } }, { c: 1 });
  add('35', { t: 'A', c: 2, rare: 1, e: [E('dmg', 4, { goldBonus: 3 })] }, { e: [E('dmg', 4, { goldBonus: 5 })] });
  add('36', { t: 'P', c: 2, rare: 1, pw: { starterBonus: 1 } }, { c: 1 });
  add('37', { t: 'S', c: 0, rare: 1, exhaust: 1, e: [E('draw', 3)] }, { e: [E('draw', 4)] });
  Object.assign(CARDS, B, U);
})();
const COLORLESS_POOL = Object.keys(CARDS).filter(k => k.startsWith('42_') && !CARDS[k].rare);
const COLORLESS_RARE = Object.keys(CARDS).filter(k => k.startsWith('42_') && CARDS[k].rare);
