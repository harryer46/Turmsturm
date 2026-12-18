/* =====================================================================
   TRÄNKE (nur Mechanik). n = Anzahl im Stapel, p = Preis
   ===================================================================== */
'use strict';
const POTIONS = {
  '33_00': { n: 1, p: 4, a: [E('transformHand', 1)] },
  '33_01': { n: 2, p: 2, a: [E('nextFree', 1)] },
  '33_03': { n: 2, p: 2, a: [E('byDie', 0, { r: { 12: [E('dmg', 4)], 34: [E('draw', 3)], 56: [E('energy', 2)] } })] },
  '33_05': { n: 1, p: 3, a: [E('tempStrAttack', 2)] },
  '33_06': { n: 1, p: 3, a: [E('dmgGoldAll', 1)] },
  '33_07': { n: 1, p: 3, a: [E('exhaustToHand', 1)] },
  '33_08': { n: 1, p: 3, a: [E('maxHp', 1), E('heal', 1)] },
  '33_09': { n: 1, p: 3, a: [E('drawTo', 7)] },
  '33_10': { n: 1, p: 3, approx: 1, a: [E('energy', 1)] },
  '33_11': { n: 1, p: 4, a: [E('loseHp', 1), E('str', 1)] },
  '33_12': { n: 1, p: 4, a: [E('loseHp', 1), E('energy', 2), E('draw', 3)] },
  '33_13': { n: 1, p: 3, a: [E('exhaustStatusDraw', 1)] },
  '33_14': { n: 1, p: 3, a: [E('allDraw', 2)] },
  '33_15': { n: 2, p: 2, a: [E('blockAny', 2)] },
  '33_17': { n: 2, p: 2, a: [E('energy', 2)] },
  '33_19': { n: 2, p: 2, a: [E('aoeRow', 2)] },
  '33_21': { n: 4, p: 2, a: [E('dmg', 4)] },
  '33_25': { n: 4, p: 2, a: [E('weak', 2)] },
  '33_29': { n: 2, p: 2, a: [E('tempStr', 1)] },
  '33_31': { n: 1, p: 3, a: [E('setDie', 0)] },
  '33_32': { n: 1, p: 4, a: [E('capLoss', 1)] },
  '33_33': { n: 1, p: 3, a: [E('playTop', 3)] },
  '33_34': { n: 1, p: 3, a: [E('potion', 2)], outOfCombat: 1 },
  '33_35': { n: 1, p: 3, fairy: 2 },
  '33_36': { n: 1, p: 2, a: [E('nextAttackTwice', 1)] },
  '33_37': { n: 1, p: 2, a: [E('nextSkillTwice', 1)] },
  '33_38': { n: 1, p: 2, a: [E('cleanse', 1)] },
  '33_39': { n: 1, p: 3, a: [E('heal', 2)], outOfCombat: 1 },
  '33_40': { n: 1, p: 3, a: [E('hits', [1, 1, 1])] },
  '33_41': { n: 1, p: 2, a: [E('exhaustHandOpt', 3)] },
  '33_42': { n: 1, p: 3, a: [E('discardToHand', 1)] },
  '33_43': { n: 1, p: 3, a: [E('draw', 5), E('selfDaze', 2)] },
};
const POTION_POOL = Object.keys(POTIONS).flatMap(k => Array(POTIONS[k].n).fill(k));
