/* =====================================================================
   HELD „EISENKRIEGER“ (Code IC) – nur Mechanik, neutrale IDs (Basis-Mod).
   Start 2159 (verb. 2160) · Belohnung 3066 (verb. 3134) · Selten 3068 (verb. 3112)
   ===================================================================== */
'use strict';
(function () {
  const add = (b, u, i, base, up) => {
    if (base.t === 'P' && !base.pw) base.pw = {};
    const k = b + '_' + String(i).padStart(2, '0'), v = u + '_' + String(i).padStart(2, '0');
    CARDS[k] = Object.assign({ up: v, hero: 'IC' }, base);
    CARDS[v] = Object.assign({ hero: 'IC' }, base, up || {});
  };
  const st = (i, base, up) => add('2159', '2160', i, base, up);
  const rw = (i, base, up) => add('3066', '3134', i, base, up);
  const rr = (i, base, up) => add('3068', '3112', i, Object.assign({ rare: 1 }, base), up);

  // Startdeck
  st(0, { t: 'A', c: 2, e: [E('dmg', 2), E('vuln', 1)] }, { e: [E('dmg', 4), E('vuln', 1)] });
  [1, 3, 5, 7, 9].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));
  [2, 4, 6, 8].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));

  // Belohnungen (Gewöhnliche doppelt)
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  pair(0, { t: 'A', c: 1, strike: 1, e: [E('dmg', 2), E('draw', 1)] }, { e: [E('dmg', 2), E('draw', 2)] });
  pair(2, { t: 'S', c: 0, exhaust: 1, e: [E('draw', 2), E('handToTop', 1)] }, { e: [E('draw', 3), E('handToTop', 1)] });
  pair(4, { t: 'A', c: 1, strike: 1, e: [E('hits', [1, 1])] }, { e: [E('hits', [2, 2])] });
  pair(6, { t: 'A', c: 0, e: [E('dmg', 1), E('selfToTop', 1)] }, { e: [E('dmg', 2), E('selfToTop', 1)] });
  pair(8, { t: 'A', c: 1, e: [E('aoe', 2)] }, { e: [E('aoe', 3)] });
  pair(10, { t: 'A', c: 1, e: [E('dmg', 1), E('block', 1)] }, { e: [E('choose', 0, { opts: [[E('dmg', 2), E('block', 1)], [E('dmg', 1), E('block', 2)]] })] });
  pair(12, { t: 'S', c: 0, exhaust: 1, e: [E('tempStr', 1)] }, { exhaust: 0 });
  pair(14, { t: 'A', c: 2, e: [E('dmg', 3), E('weak', 1)] }, { e: [E('dmg', 4), E('weak', 1)] });
  pair(16, { t: 'S', c: 1, e: [E('blockAny', 1), E('exhaustPick', 1)] }, { e: [E('blockAny', 2), E('exhaustPick', 1)] });
  pair(18, { t: 'A', c: 1, e: [E('dmgBlock', 0)] }, { c: 0 });
  rw(20, { t: 'A', c: 1, e: [E('dmg', 2), E('discToTop', 1)] }, { e: [E('dmg', 3), E('discToTop', 1)] });
  pair(21, { t: 'S', c: 1, e: [E('block', 2), E('draw', 1)] }, { e: [E('block', 3), E('draw', 1)] });
  rw(23, { t: 'A', c: 2, e: [E('dmg', 3, { strMult: 3 })] }, { e: [E('dmg', 3, { strMult: 5 })] });
  rw(24, { t: 'A', c: 2, e: [E('dmg', 3, { strMult: 3 })] }, { e: [E('dmg', 3, { strMult: 5 })] });
  rw(25, { t: 'P', c: 1, pw: { onExhaustBlock: 1 } }, { c: 0 });
  rw(26, { t: 'S', c: 2, e: [E('block', 3), E('flameBarrier', 1)] }, { e: [E('block', 4), E('flameBarrier', 1)] });
  rw(27, { t: 'A', c: 0, playIf: 'allAttacks', e: [E('dmg', 3)] }, { e: [E('dmg', 4)] });
  rw(28, { t: 'P', c: 2, pw: { onExhaustDraw: 1 } }, { c: 1 });
  rw(29, { t: 'A', c: 2, e: [E('dmg', 3), E('exhaustPick', 1)] }, { e: [E('dmg', 4), E('exhaustPick', 1), E('exhaustHandOpt', 1)] });
  rw(30, { t: 'P', c: 1, pw: { onStatusDraw: 1 } }, { c: 0 });
  rw(31, { t: 'P', c: 1, pw: { endBlock: 1 } }, { c: 0 });
  rw(32, { t: 'S', c: 0, e: [E('draw', 3), E('noDraw', 1)] }, { e: [E('draw', 4), E('noDraw', 1)] });
  rw(33, { t: 'S', c: 1, e: [E('exhaustPick', 1), E('draw', 2)] }, { e: [E('exhaustPick', 1), E('draw', 3)] });
  rw(34, { t: 'A', c: 2, strike: 1, e: [E('dmgPerStrike', 3, { per: 1 })] }, { e: [E('dmgPerStrike', 3, { per: 2 })] });
  rw(35, { t: 'S', c: 1, exhaust: 1, e: [E('weak', 2)] }, { e: [E('weak', 3)] });
  rw(36, { t: 'A', c: 2, ethereal: 1, e: [E('dmg', 4)] }, { e: [E('dmg', 6)] });
  rw(37, { t: 'S', c: 1, e: [E('strAnyDie', 1, { max: 3 })] }, { e: [E('strAnyDie', 1, { max: 4 })] });
  rw(38, { t: 'A', c: 3, costIfLost: 1, e: [E('dmg', 4)] }, { costIfLost: 0 });
  rw(39, { t: 'A', c: 'X', e: [E('aoeX', 0)] }, { e: [E('aoeX', 1)] });
  pair(40, { t: 'A', c: 1, strike: 1, e: [E('dmg', 3), E('dazeDraw', 1)] }, { e: [E('dmg', 4), E('dazeDraw', 1)] });
  rw(42, { t: 'P', c: 1, pw: { onStatusRow: 2 } }, { pw: { onStatusRow: 3 } });
  pair(43, { t: 'S', c: 1, e: [E('playTopExhaust', 1)] }, { c: 0 });
  rw(45, { t: 'S', c: 1, onExhaust: [E('energy', 2)], e: [E('blockAny', 2)] }, { onExhaust: [E('energy', 3)], e: [E('blockAny', 3)] });
  rw(46, { t: 'A', c: 1, e: [E('dmgPerExhaust', 1)] }, { e: [E('exhaustPick', 1), E('dmgPerExhaust', 1)] });
  rw(47, { t: 'S', c: 1, exhaust: 1, e: [E('doubleBlock', 0)] }, { exhaust: 0 });
  rw(48, { t: 'S', c: 1, e: [E('secondWind', 1)] }, { e: [E('secondWind', 2)] });
  pair(49, { t: 'T', c: 0, ticket: 1 }, {});
  pair(51, { t: 'S', c: 1, exhaust: 1, e: [E('energy', 2)] }, { c: 0 });
  rw(53, { t: 'P', c: 2, e: [E('str', 1)] }, { c: 1 });
  rw(54, { t: 'S', c: 1, e: [E('str', 1), E('loseHp', 1)] }, { c: 0 });
  rw(55, { t: 'P', c: 1, pw: { endRow: 1 } }, { pw: { endRow: 2 } });
  rw(56, { t: 'S', c: 2, exhaust: 1, e: [E('aoeVuln', 1), E('aoeWeak', 1)] }, { e: [E('aoeVuln', 1), E('aoeWeak', 2)] });
  rw(57, { t: 'S', c: 1, e: [E('blockAny', 3), E('selfDaze', 1)] }, { e: [E('blockAny', 4), E('selfDaze', 1)] });
  rw(58, { t: 'S', c: 1, ethereal: 1, e: [E('blockAny', 2)] }, { e: [E('blockAny', 3)] });
  rw(59, { t: 'S', c: 1, e: [E('blockPerAttackInHand', 1)] }, { c: 0 });

  // Seltene
  rr(0, { t: 'S', c: 2, exhaust: 1, e: [E('block', 6)] }, { e: [E('block', 8)] });
  rr(1, { t: 'A', c: 3, e: [E('dmg', 7)] }, { e: [E('dmg', 10)] });
  rr(2, { t: 'P', c: 2, pw: { barricade: 1 } }, { c: 1 });
  rr(3, { t: 'A', c: 2, exhaust: 1, e: [E('fiendFire', 1)] }, { e: [E('fiendFire', 2)] });
  rr(4, { t: 'P', c: 3, pw: { startStr: 1 } }, { c: 2 });
  rr(5, { t: 'A', c: 2, e: [E('aoe', 5), E('selfDaze', 2)] }, { e: [E('aoe', 7), E('selfDaze', 2)] });
  rr(6, { t: 'P', c: 2, pw: { onBlockDmg: 1 } }, { pw: { onBlockDmg: 2 } });
  rr(7, { t: 'S', c: 0, exhaust: 1, e: [E('loseHp', 1), E('energy', 2), E('draw', 3)] }, { e: [E('loseHp', 1), E('energy', 2), E('draw', 5)] });
  rr(8, { t: 'S', c: 1, exhaust: 1, e: [E('exhume', 1)] }, { c: 0 });
  rr(9, { t: 'A', c: 2, e: [E('dmg', 3), E('vuln', 1), E('weak', 1)] }, { e: [E('dmg', 3), E('vuln', 2), E('weak', 1)] });
  rr(10, { t: 'S', c: 1, e: [E('nextAttackTwice', 1)] }, { c: 0 });
  rr(11, { t: 'P', c: 3, pw: { corruption: 1 } }, { c: 2 });
  rr(12, { t: 'P', c: 1, pw: { onExhaustRow: 1 } }, { pw: { onExhaustRow: 2 } });
  rr(13, { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 3, { onKill: [E('str', 1)] })] }, { e: [E('dmg', 3, { onKill: [E('str', 2)] })] });
  rr(14, { t: 'S', c: 1, exhaust: 1, e: [E('doubleStr', 0)] }, { exhaust: 0 });

  const ids = (b, n) => Array.from({ length: n }, (_, i) => b + '_' + String(i).padStart(2, '0'));
  CHARS.IC = { label: 'Eisenkrieger', hp: 10, energy: 3, maxBlock: 20, endHeal: 1, color: '#c0392b',
    blurb: '10 LP · Kampfende: +1 LP · Strength & Exhaust',
    starter: ids('2159', 10), reward: ids('3066', 60), rare: ids('3068', 15) };
  BOARDS.IC = { mod: 'base', guid: '63f2c4', ratio: 2398 / 1205,
    energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 },
    hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 10 } };
})();
