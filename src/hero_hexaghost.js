/* =====================================================================
   HELD: HEXAGHOST (Platzhalter-Code HG) – nur Mechanik
   Hitze = Position des Rad-Würfels (1–6). advance: Rad +1, retract: Rad −1,
   flame: Geisterflamme der aktuellen Position auslösen (Brett-Effekte: siehe HG_FLAMES)
   heat N+: Bedingung „Hitze mindestens N“
   ===================================================================== */
'use strict';
Object.assign(CARDS, {
  // Starter
  '30_00': { t: 'S', c: 1, e: [E('block', 1)], up: '22_00', basic: 'def' },
  '30_04': { t: 'S', c: 1, e: [E('block', 1), E('advance', 1)], up: '22_04' },
  '30_05': { t: 'A', c: 0, e: [E('dmg', 1, { heatBonus: [2, 1] })], up: '22_05' },
  '30_06': { t: 'A', c: 1, e: [E('dmg', 1)], up: '22_06', basic: 'str' },
  '22_00': { t: 'S', c: 1, e: [E('blockAny', 2)], basic: 'def' },
  // Belohnungen (Basis)
  '21_00': { t: 'S', c: 2, e: [E('blockAny', 2), E('advance', 1)] },
  '21_02': { t: 'A', c: 2, e: [E('dmg', 2), E('flame', 1)] },
  '21_04': { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 2), E('draw', 2)] },
  '21_06': { t: 'A', c: 1, e: [E('aoe', 1), E('aoe', 1, { if: 'heat2' })] },
  '21_08': { t: 'S', c: 1, exhaust: 1, e: [E('flame', 1)] },
  '21_10': { t: 'A', c: 0, e: [E('dmg', 1), E('dmg', 1, { if: 'exhaust2' })] },
  '21_12': { t: 'S', c: 1, e: [E('block', 2), E('draw', 2, { if: 'heat3' })] },
  '21_14': { t: 'S', c: 2, e: [E('block', 3), E('exhaustHand', 1, { hi: [], any: 1 })] },
  '21_16': { t: 'A', c: 1, e: [E('dmg', 2), E('exhaustHand', 1, { hi: [], any: 1 })] },
  '21_18': { t: 'A', c: 1, e: [E('dmg', 1), E('advance', 1)] },
  '21_20': { t: 'S', c: 0, e: [E('block', 1), E('block', 1, { if: 'exhaust2' })] },
  '21_22': { t: 'S', c: 2, e: [E('block', 2), E('flame', 1)] },
  '21_24': { t: 'A', c: 1, onExhaust: [E('str', 1)], e: [E('dmg', 2)] },
  '21_26': { t: 'A', c: 1, e: [E('dmg', 2), E('flameBonus', 1)] },
  '21_28': { t: 'S', c: 1, e: [E('draw', 2), E('advance', 1)] },
  '21_30': { t: 'T', c: 0, ticket: 1 },
  '21_32': { t: 'S', c: 1, exhaust: 1, e: [E('energy', 2), E('energy', 1, { if: 'heat4' })] },
  '21_33': { t: 'A', c: 1, e: [E('dmg', 2), E('draw', 2, { if: 'usedFlame' })] },
  '21_34': { t: 'A', c: 1, e: [E('hits', [1, 1]), E('weak', 1, { if: 'exhaust2' })] },
  '21_35': { t: 'P', c: 2, pw: { flameBlock: 2 } },
  '21_36': { t: 'A', c: 2, e: [E('aoe', 2, { perExhaust: 1 })] },
  '21_37': { t: 'S', c: 1, e: [E('block', 2), E('exhaustNext', 1)] },
  '21_38': { t: 'S', c: 1, exhaust: 1, e: [E('blockHeat', 0)] },
  '21_39': { t: 'S', c: 1, e: [E('block', 2), E('weak', 2, { if: 'heat2' }), E('retract', 1)] },
  '21_40': { t: 'S', c: 'X', exhaust: 1, e: [E('advanceX', 0)] },
  '21_41': { t: 'A', c: 2, e: [E('aoe', 3, { heatBonus: [4, 2] })] },
  '21_42': { t: 'A', c: 2, e: [E('dmgHeatTimes', 1)] },
  '21_43': { t: 'P', c: 1, pw: { startAdvance: 1 } },
  '21_44': { t: 'S', c: 1, exhaust: 1, e: [E('str', 1, { if: 'heat2' }), E('retract', 1, { if: 'heat2' })] },
  '21_45': { t: 'A', c: 1, e: [E('dmg', 2), E('echoAttack', 1, { if: 'heat5' })] },
  '21_46': { t: 'P', c: 2, pw: { payFlame: 1 } },
  '21_47': { t: 'S', c: 2, e: [E('flameAllAoe', 1)] },
  '21_48': { t: 'S', c: 1, onExhaust: [E('advance', 2)], e: [E('block', 2)] },
  '21_49': { t: 'S', c: 1, onExhaust: [E('energy', 2)], e: [E('draw', 2)] },
  '21_50': { t: 'A', c: 0, e: [E('dmg', 1), E('flame', 1, { if: 'heat4' })] },
  '21_51': { t: 'P', c: 1, pw: { exhaustFlame: 1 } },
  '21_52': { t: 'S', c: 1, e: [E('exhaustHand', 1, { hi: [], any: 1 }), E('draw', 3), E('retract', 1)] },
  '21_53': { t: 'A', c: 1, e: [E('dmg', 2), E('vuln', 1), E('retract', 1)] },
  '21_54': { t: 'A', c: 2, e: [E('dmg', 2), E('block', 2), E('weak', 1, { if: 'heat5' }), E('vuln', 1, { if: 'heat5' })] },
  '21_55': { t: 'S', c: 1, exhaust: 1, e: [E('blockAny', 3)] },
  '21_56': { t: 'S', c: 4, exhaust: 1, exhDiscount: 1, e: [E('str', 1)] },
  '21_57': { t: 'S', c: 1, e: [E('advance', 1), E('str', 1, { if: 'heat5' })] },
  '21_58': { t: 'P', c: 1, pw: { advanceBlock: 1 } },
  '21_59': { t: 'P', c: 1, pw: { startExhaustBlock: 1 } },
  '21_60': { t: 'S', c: 0, retain: 1, e: [E('block', 1), E('exhaustHand', 1, { hi: [], any: 1 })] },
});
const HG_REWARD_BASE = ['21_00', '21_02', '21_04', '21_06', '21_08', '21_10', '21_12', '21_14', '21_16', '21_18', '21_20', '21_22', '21_24', '21_26', '21_28', '21_30'].flatMap(k => [k, k])
  .concat(['21_32', '21_33', '21_34', '21_35', '21_36', '21_37', '21_38', '21_39', '21_40', '21_41', '21_42', '21_43', '21_44', '21_45', '21_46', '21_47', '21_48', '21_49', '21_50', '21_51', '21_52', '21_53', '21_54', '21_55', '21_56', '21_57', '21_58', '21_59', '21_60']);
// TODO: Upgrades (Bogen 50 ↔ 21, 44 ↔ 16, 22 ↔ 30), seltene Karten (Bogen 16), Geisterflammen-Effekte des Bretts (Bild nötig)
