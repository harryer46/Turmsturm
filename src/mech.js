/* =====================================================================
   SPIELMECHANIKEN (nur Regeln & Zahlen, neutrale IDs, keine Original-
   namen, -texte oder -bilder). IDs = Bogen_Index aus der Mod-Datei.
   Effekt-Kürzel:
     dmg n · hits [..] · aoe n · block n · blockAny n · draw n · energy n
     weak n · vuln n · aoeWeak n · grow n · growUpTo n · cmd n · cmdUpTo n
     cmdAll · cmdX · cmdOneX · growCmd · slimeStr n · slimeStrTempCmd n
     dmgPerSlime n · blockPerSlime n · blockX n · exhaustHand{hi:[..]}
     nextAttackFree · discountNext n · slimeTap · overexert n · replicate
   ===================================================================== */
'use strict';
const E = (k, n, x) => (x ? Object.assign({ k, n }, x) : { k, n });

/* ---------- Spielerkarten: Charakter „Schleim-Boss“ (Platzhalter-Code SB) ---------- */
const CARDS = {
  // Starter
  '48_00': { t: 'A', c: 2, e: [E('dmg', 2), E('grow', 1)], up: '52_00' },
  '52_00': { t: 'A', c: 2, e: [E('dmg', 4), E('grow', 1)] },
  '48_01': { t: 'S', c: 1, e: [E('cmd', 1)], up: '52_01' },
  '52_01': { t: 'S', c: 1, e: [E('cmdUpTo', 2)] },
  '48_02': { t: 'S', c: 1, e: [E('block', 1)], up: '52_02', basic: 'def' },
  '52_02': { t: 'S', c: 1, e: [E('blockAny', 2)], basic: 'def' },
  '48_06': { t: 'A', c: 1, e: [E('dmg', 1)], up: '52_06', basic: 'str' },
  '52_06': { t: 'A', c: 1, e: [E('dmg', 2)], basic: 'str' },
  // Kampfgefährte (startet im Spiel)
  '48_10': { t: 'L', c: 0, maxLv: 2, lv: [[E('dmg', 1)], [E('dmg', 2)]], pas: { endTurnCmd: 1 }, buddy: 1 },

  // Belohnungsstapel (gemein/ungewöhnlich)
  '43_00': { t: 'L', c: 3, lv: [[E('dmg', 1), E('block', 1)], [E('dmg', 2), E('block', 1)], [E('dmg', 2), E('block', 2)]], onPlay: [E('dmg', 4), E('block', 2)], up: '36_00' },
  '36_00': { t: 'L', c: 3, lv: [[E('dmg', 2), E('block', 1)], [E('dmg', 3), E('block', 1)], [E('dmg', 3), E('block', 2)]], onPlay: [E('dmg', 4), E('block', 2)] },
  '43_01': { t: 'L', c: 0, lv: [[E('dmg', 1)], [E('dmg', 2)], [E('dmg', 3)]], pas: { onGrowCmd: 1 }, up: '36_01' },
  '36_01': { t: 'L', c: 0, lv: [[E('dmg', 1)], [E('dmg', 3)], [E('dmg', 5)]], pas: { onGrowCmd: 1 } },
  '43_02': { t: 'L', c: 1, lv: [[E('dmg', 2)], [E('dmg', 3)], [E('dmg', 4)]], onPlay: [E('dmg', 2)], up: '36_02' },
  '36_02': { t: 'L', c: 1, lv: [[E('dmg', 3)], [E('dmg', 4)], [E('dmg', 5)]], onPlay: [E('dmg', 2)] },
  '43_04': { t: 'L', c: 1, lv: [[E('aoe', 1)], [E('aoe', 1)], [E('aoe', 2)]], pas: { endTurnCmd: 1 }, up: '36_04' },
  '36_04': { t: 'L', c: 1, lv: [[E('aoe', 1)], [E('aoe', 2)], [E('aoe', 3)]], pas: { endTurnCmd: 1 } },
  '43_05': { t: 'L', c: 1, lv: [[E('dmg', 2)], [E('dmg', 3)], [E('dmg', 4)]], pas: { onSpend2Cmd: 1 }, up: '36_05' },
  '36_05': { t: 'L', c: 1, lv: [[E('dmg', 3)], [E('dmg', 4)], [E('dmg', 5)]], pas: { onSpend2Cmd: 1 } },
  '43_06': { t: 'L', c: 1, retain: 1, lv: [[E('dmg', 2)], [E('dmg', 3)], [E('dmg', 3), E('weak', 1)]], onPlay: [E('aoeWeak', 1)], up: '36_06' },
  '36_06': { t: 'L', c: 1, retain: 1, lv: [[E('dmg', 3)], [E('dmg', 4)], [E('dmg', 4), E('weak', 1)]], onPlay: [E('aoeWeak', 1)] },
  '43_07': { t: 'L', c: 2, lv: [[E('block', 1)], [E('block', 2)], [E('block', 3)]], onPlay: [E('blockAny', 3)], up: '36_07' },
  '36_07': { t: 'L', c: 2, lv: [[E('block', 1)], [E('block', 2)], [E('block', 3)]], onPlay: [E('blockAny', 4)] },
  '43_09': { t: 'L', c: 1, lv: [[E('draw', 2)], [E('draw', 3)], [E('draw', 4)]], onPlay: [E('draw', 2)], up: '36_09' },
  '36_09': { t: 'L', c: 1, lv: [[E('draw', 2)], [E('draw', 3)], [E('draw', 4)]], onPlay: [E('draw', 3)] },
  '43_10': { t: 'L', c: 2, lv: [[E('dmg', 2)], [E('dmg', 4)], [E('dmg', 6)]], pas: { onStrCmd: 1 }, up: '36_10' },
  '36_10': { t: 'L', c: 2, lv: [[E('hits', [1, 1])], [E('hits', [2, 2])], [E('hits', [3, 3])]], pas: { onStrCmd: 1 } },
  '43_11': { t: 'A', c: 2, tackle: 1, e: [E('dmg', 2), E('cmdUpTo', 2)], up: '36_11' },
  '36_11': { t: 'A', c: 2, tackle: 1, e: [E('dmg', 3), E('cmdUpTo', 3)] },
  '43_12': { t: 'A', c: 1, tackle: 1, e: [E('dmg', 1), E('cmd', 1)], up: '36_12' },
  '36_12': { t: 'A', c: 1, tackle: 1, e: [E('dmg', 2), E('cmd', 1)] },
  '43_14': { t: 'A', c: 2, tackle: 1, retain: 1, e: [E('dmg', 3), E('block', 1)], up: '36_14' },
  '36_14': { t: 'A', c: 2, tackle: 1, retain: 1, e: [E('dmg', 4), E('block', 2)] },
  '43_16': { t: 'A', c: 2, tackle: 1, e: [E('aoe', 2), E('cmd', 1)], up: '36_16' },
  '36_16': { t: 'A', c: 2, tackle: 1, e: [E('aoe', 3), E('cmd', 1)] },
  '43_18': { t: 'A', c: 1, tackle: 1, e: [E('dmg', 2), E('exhaustHand', 1, { hi: [E('energy', 2)] })], up: '36_18' },
  '36_18': { t: 'A', c: 1, tackle: 1, e: [E('dmg', 3), E('exhaustHand', 1, { hi: [E('energy', 3)] })] },
  '43_19': { t: 'A', c: 3, tackle: 1, e: [E('dmg', 5), E('grow', 2)], up: '36_19' },
  '36_19': { t: 'A', c: 3, tackle: 1, e: [E('dmg', 7), E('grow', 2)] },
  '43_20': { t: 'A', c: 2, tackle: 1, e: [E('dmg', 2), E('nextAttackFree', 1)], up: '36_20' },
  '36_20': { t: 'A', c: 2, tackle: 1, e: [E('dmg', 3), E('nextAttackFree', 1)] },
  '43_21': { t: 'A', c: 2, tackle: 1, e: [E('hits', [2, 2])], up: '36_21' },
  '36_21': { t: 'A', c: 2, tackle: 1, e: [E('hits', [3, 3])] },
  '43_22': { t: 'S', c: 2, e: [E('block', 2), E('grow', 1)], up: '36_22' },
  '36_22': { t: 'S', c: 2, e: [E('block', 3), E('grow', 1)] },
  '43_24': { t: 'S', c: 1, exhaust: 1, e: [E('grow', 1)], up: '36_24' },
  '36_24': { t: 'S', c: 1, e: [E('grow', 1)] },
  '43_26': { t: 'S', c: 2, e: [E('growCmd', 1)], up: '36_26' },
  '36_26': { t: 'S', c: 2, retain: 1, e: [E('growCmd', 1)] },
  '43_28': { t: 'S', c: 1, retain: 1, e: [E('draw', 2)], up: '36_28' },
  '36_28': { t: 'S', c: 1, retain: 1, e: [E('draw', 3)] },
  '43_30': { t: 'A', c: 1, e: [E('dmgPerSlime', 1)], up: '36_30' },
  '36_30': { t: 'A', c: 1, e: [E('dmgPerSlime', 2)] },
  '43_31': { t: 'S', c: 0, retain: 1, e: [E('discountNext', 1)], up: '36_31' },
  '36_31': { t: 'S', c: 0, retain: 1, e: [E('discountNext', 9)] },
  '43_32': { t: 'S', c: 0, retain: 1, exhaust: 1, e: [E('energy', 1)], up: '36_32' },
  '36_32': { t: 'S', c: 0, retain: 1, exhaust: 1, e: [E('energy', 2)] },
  '43_33': { t: 'A', c: 0, e: [E('dmg', 1), E('block', 1, { if: 'retainInHand' })], up: '36_33' },
  '36_33': { t: 'A', c: 0, e: [E('dmg', 2), E('block', 1, { if: 'retainInHand' })] },
  '43_35': { t: 'S', c: 1, e: [E('weak', 1), E('draw', 1)], up: '36_35' },
  '36_35': { t: 'S', c: 1, e: [E('weak', 1), E('draw', 2)] },
  '43_36': { t: 'P', c: 1, pw: { tackleBonus: 2 }, up: '36_36' },
  '36_36': { t: 'P', c: 1, pw: { tackleBonus: 3 } },
  '43_37': { t: 'S', c: 2, freeIfSpent2: 1, e: [E('block', 2)], up: '36_37' },
  '36_37': { t: 'S', c: 2, freeIfSpent2: 1, e: [E('block', 3)] },
  '43_39': { t: 'S', c: 1, retain: 1, e: [E('block', 2)], up: '36_39' },
  '36_39': { t: 'S', c: 1, retain: 1, e: [E('block', 3)] },
  '43_41': { t: 'S', c: 1, e: [E('blockX', 1)], up: '36_41' },
  '36_41': { t: 'S', c: 1, e: [E('blockX', 2)] },
  '43_42': { t: 'S', c: 1, e: [E('block', 1), E('exhaustHand', 1, { hi: [E('grow', 1)] })], up: '36_42' },
  '36_42': { t: 'S', c: 1, e: [E('block', 2), E('exhaustHand', 1, { hi: [E('grow', 1)] })] },
  '43_43': { t: 'S', c: 'X', e: [E('cmdX', 0)], up: '36_43' },
  '36_43': { t: 'S', c: 'X', e: [E('cmdX', 1)] },
  '43_44': { t: 'S', c: 3, exhaust: 1, retainDiscount: 1, e: [E('slimeStr', 1)], up: '36_44' },
  '36_44': { t: 'S', c: 3, retainDiscount: 1, e: [E('slimeStr', 1)] },
  '43_45': { t: 'S', c: 2, e: [E('block', 2), E('blockPerSlime', 1)], up: '36_45' },
  '36_45': { t: 'S', c: 2, e: [E('block', 3), E('blockPerSlime', 1)] },
  '43_46': { t: 'P', c: 3, retain: 1, pw: { crush: 15 }, up: '36_46' },
  '36_46': { t: 'P', c: 3, retain: 1, pw: { crush: 20 } },
  '43_47': { t: 'S', c: 1, e: [E('draw', 1), E('cmd', 1)], up: '36_47' },
  '36_47': { t: 'S', c: 1, e: [E('draw', 2), E('cmd', 1)] },
  '43_49': { t: 'S', c: 1, retain: 1, e: [E('cmd', 1)], up: '36_49' },
  '36_49': { t: 'S', c: 1, retain: 1, e: [E('cmdUpTo', 2)] },
  '43_50': { t: 'A', c: 1, e: [E('dmg', 2), E('vuln', 1, { if: 'tackleInHand' })], up: '36_50' },
  '36_50': { t: 'A', c: 0, e: [E('dmg', 2), E('vuln', 1, { if: 'tackleInHand' })] },
  '43_51': { t: 'A', c: 2, tackle: 1, retain: 1, e: [E('dmg', 2), E('vuln', 1)], up: '36_51' },
  '36_51': { t: 'A', c: 2, tackle: 1, retain: 1, e: [E('dmg', 4), E('vuln', 1)] },
  '43_52': { t: 'A', c: 1, tackle: 1, exhaust: 1, e: [E('dmg', 4)], up: '36_52' },
  '36_52': { t: 'A', c: 1, tackle: 1, exhaust: 1, e: [E('dmg', 6)] },
  '43_53': { t: 'T', c: 0, ticket: 1 },
  '43_55': { t: 'S', c: 2, e: [E('slimeStr', 1)], up: '36_55' },
  '36_55': { t: 'S', c: 2, retain: 1, e: [E('slimeStr', 1)] },
  '43_56': { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 1), E('slimeStr', 1)], up: '36_56' },
  '36_56': { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 3), E('slimeStr', 1)] },
  '43_57': { t: 'S', c: 1, e: [E('slimeStrTempCmd', 1)], up: '36_57' },
  '36_57': { t: 'S', c: 1, e: [E('slimeStrTempCmd', 2)] },
  '43_58': { t: 'S', c: 2, e: [E('cmdOneX', 0)], up: '36_58' },
  '36_58': { t: 'S', c: 1, e: [E('cmdOneX', 0)] },
  '43_59': { t: 'P', c: 1, pw: { onTackleBlock: 1 }, up: '36_59' },
  '36_59': { t: 'P', c: 1, pw: { onTackleBlock: 2 } },
  '43_60': { t: 'S', c: 2, exhaust: 1, e: [E('block', 3), E('cmd', 1)], up: '36_60' },
  '36_60': { t: 'S', c: 2, exhaust: 1, e: [E('block', 5), E('cmd', 1)] },

  // Seltene Karten
  '38_01': { t: 'A', c: 2, e: [E('dmg', 2), E('growUpTo', 3)], up: '24_01', rare: 1 },
  '24_01': { t: 'A', c: 2, e: [E('dmg', 2), E('growUpTo', 5)], rare: 1 },
  '38_02': { t: 'S', c: 1, exhaust: 1, e: [E('slimeTap', 0)], up: '24_02', rare: 1 },
  '24_02': { t: 'S', c: 0, exhaust: 1, e: [E('slimeTap', 0)], rare: 1 },
  '38_04': { t: 'P', c: 1, pw: { playbook: 1 }, up: '24_04', rare: 1 },
  '24_04': { t: 'P', c: 1, pw: { playbook: 2 }, rare: 1 },
  '38_05': { t: 'P', c: 3, pw: { doubleAttack: 1 }, up: '24_05', rare: 1 },
  '24_05': { t: 'P', c: 2, pw: { doubleAttack: 1 }, rare: 1 },
  '38_06': { t: 'P', c: 2, pw: { startCmd: 1 }, up: '24_06', rare: 1 },
  '24_06': { t: 'P', c: 1, pw: { startCmd: 1 }, rare: 1 },
  '38_07': { t: 'S', c: 1, exhaust: 1, e: [E('overexert', 2)], up: '24_07', rare: 1 },
  '24_07': { t: 'S', c: 1, exhaust: 1, e: [E('overexert', 3)], rare: 1 },
  '38_08': { t: 'S', c: 1, exhaust: 1, e: [E('replicate', 0)], up: '24_08', rare: 1 },
  '24_08': { t: 'S', c: 1, exhaust: 1, e: [E('replicate', 1)], rare: 1 },
  '38_09': { t: 'P', c: 1, pw: { retainCmdBuddy: 1 }, up: '24_09', rare: 1 },
  '24_09': { t: 'P', c: 0, pw: { retainCmdBuddy: 1 }, rare: 1 },
  '38_11': { t: 'S', c: 2, e: [E('cmdAll', 0)], up: '24_11', rare: 1 },
  '24_11': { t: 'S', c: 2, retain: 1, e: [E('cmdAll', 0)], rare: 1 },
  '38_12': { t: 'A', c: 4, tackle: 1, tackleDiscount: 1, e: [E('dmg', 8)], up: '24_12', rare: 1 },
  '24_12': { t: 'A', c: 4, tackle: 1, tackleDiscount: 1, e: [E('dmg', 12)], rare: 1 },
  '38_13': { t: 'P', c: 2, pw: { startGrow: 1 }, up: '24_13', rare: 1 },
  '24_13': { t: 'P', c: 1, pw: { startGrow: 1 }, rare: 1 },

  // Status-/Fluchkarten (neutral)
  'X_DAZE': { t: 'X', c: 0, unplayable: 1, ethereal: 1 },
  'X_HEX': { t: 'X', c: 0, unplayable: 1, hexLoss: 1 },
  'X_SLIMED': { t: 'X', c: 1, exhaust: 1, e: [], endTurnInHand: [E('slimeHurt', 0)] }, // Schleim: für 1 Energie spielen, wird geexhaustet
  'X_BURN': { t: 'X', c: 0, unplayable: 1, endTurnInHand: [E('selfDmg', 1), E('exhaustIfFire', 0)] }, // Verbrennung: 1 Schaden am Zugende auf der Hand
};
// Kopien im Belohnungsstapel (wie im Mod)
const DUP = { '43_02': 2, '43_07': 2, '43_12': 2, '43_14': 2, '43_16': 2, '43_22': 2, '43_24': 2, '43_26': 2, '43_28': 2, '43_33': 2, '43_37': 2, '43_39': 2, '43_47': 2, '43_53': 2 };
const REWARD_POOL = Object.keys(CARDS).filter(k => k.startsWith('43_')).flatMap(k => Array(DUP[k] || 1).fill(k));
const RARE_POOL = Object.keys(CARDS).filter(k => k.startsWith('38_'));
const STARTER = ['48_00', '48_01', '48_02', '48_02', '48_02', '48_02', '48_06', '48_06', '48_06', '48_06'];

const CHARS = {
  SB: { label: 'Schleim-Boss', hp: 9, energy: 3, maxBlock: 20, buddy: '48_10', starter: STARTER, reward: REWARD_POOL, rare: RARE_POOL, color: '#3fa34d', blurb: '9 LP · Schleime wachsen lassen & befehligen' },
};

/* ---------- Gegner Akt 1 ----------
   intent: {t:'one', a:[..]} | {t:'die', r:{12:[..],34:[..],56:[..]}} | {t:'die3', r:{123:[..],456:[..]}}
           {t:'cube', rows:[{g:1,a:[..]}, {a:[..]}]}   (g = einmalig/grau, sonst wiederholend)
   hp: Zahl (fix) · hpPP: [1,2,3,4 Spieler] · rw: Belohnung · pas: Passiv */
const EN = {
  // Erster Kampf
  '74_00': { hp: 3, intent: { t: 'die', r: { 12: [E('str', 1)], 34: [E('dmg', 2)], 56: [E('dmg', 1)] } }, pas: { curl: 2 }, summon: ['gl'], rw: { g: 1, card: 1 } },
  '74_01': { hp: 3, intent: { t: 'one', a: [E('dmg', 1)] }, summon: ['acid'], rw: { pot: 1, card: 1 } },
  '74_02': { hp: 8, intent: { t: 'die', r: { 12: [E('block', 2), E('str', 1)], 34: [E('dmg', 2), E('block', 1)], 56: [E('dmg', 3)] } }, rw: { g: 1, pot: 1, card: 1 } },
  '74_03': { hp: 9, intent: { t: 'one', a: [E('dmg', 1), E('str', 1)] }, rw: { g: 1, card: 1 } },
  // Begegnungen
  '76_00': { hp: 9, intent: { t: 'one', a: [E('dmg', 1), E('str', 1)] }, summon: ['spike'], rw: { g: 1, pot: 1, card: 1 } },
  '76_01': { hp: 9, intent: { t: 'one', a: [E('dmg', 1), E('str', 1)] }, summon: ['gl'], rw: { g: 1, card: 1 } },
  '76_02': { hp: 6, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('aoe', 1), E('str', 1)], 56: [E('str', 2)] } }, pas: { spore: 1 }, summon: ['fungi'], rw: { g: 1, pot: 1, card: 1 } },
  '76_03': { hp: 3, intent: { t: 'one', a: [E('dmg', 1)] }, summon: ['acid', 'spike'], rw: { g: 1, card: 1 } },
  '76_04': { hp: 4, intent: { t: 'die', r: { 12: [E('str', 1)], 34: [E('dmg', 2)], 56: [E('dmg', 2)] } }, pas: { curl: 2 }, summon: ['gl', 'rl'], rw: { g: 1, card: 1 } },
  '76_05': { hp: 8, intent: { t: 'cube', rows: [{ a: [E('aoe', 1)] }, { a: [E('dmg', 4), E('daze', 1)] }, { a: [E('summonNext', 'acid')] }] }, rw: { g: 1, pot: 1, card: 1 } },
  '76_06': { hp: 2, intent: { t: 'one', a: [E('dmg', 2)] }, summon: ['grem3'], rw: { g: 1, pot: 1, card: 1 } },
  '76_07': { hp: 4, intent: { t: 'one', a: [E('dmg', 1)] }, pas: { angry: 1 }, summon: ['grem3'], rw: { g: 2, card: 1 } },
  '76_08': { hp: 10, intent: { t: 'die', r: { 12: [E('dmg', 2), E('weak', 1)], 34: [E('dmg', 3)], 56: [E('dmg', 2), E('daze', 1)] } }, rw: { g: 2, card: 1 } },
  '76_09': { hp: 10, intent: { t: 'die', r: { 12: [E('dmg', 2), E('daze', 1)], 34: [E('dmg', 2), E('vuln', 1)], 56: [E('dmg', 3)] } }, pas: { last: 1 }, rw: { g: 1, card: 1 } },
  '76_10': { hp: 10, intent: { t: 'cube', rows: [{ g: 1, a: [E('dmg', 2)] }, { g: 1, a: [E('dmg', 3), E('block', 1)] }, { g: 1, a: [E('loseGold', 2), E('leave', 1)] }] }, rw: { pot: 1, card: 1 } },
  '76_11': { hp: 10, intent: { t: 'die', r: { 12: [E('dmg', 3), E('block', 1)], 34: [E('dmg', 4)], 56: [E('block', 2), E('str', 1)] } }, rw: { g: 1, card: 1 } },
  // Elites
  '78_00': { elite: 1, hpPP: [22, 44, 66, 88], intent: { t: 'cube', rows: [{ g: 1, a: [E('sleep', 0)] }, { a: [E('aoe', 4)] }, { a: [E('aoe', 4)] }, { a: [E('aoeWeak', 2), E('str', 1)] }] }, pas: { wakeOnHit: 1 }, rw: { g: 2, relic: 1, card: 1 } },
  '78_01': { elite: 1, hpPP: [14, 28, 42, 56], intent: { t: 'cube', rows: [{ g: 1, a: [E('enrage', 1)] }, { a: [E('aoe', 3)] }] }, rw: { g: 2, relic: 1, card: 1 } },
  '78_02': { elite: 1, perRow: 1, hp: 7, intent: { t: 'die3', r: { 123: [E('dmg', 2)], 456: [E('daze', 1)] } }, summon: ['sentries'], rw: { g: 2, relic: 1, card: 1 } },
  // Bosse
  '14_00': { boss: 1, hpPP: [35, 72, 111, 152], start: [E('hexAll', 2)], pas: { hexBurn: 1 }, intent: { t: 'cube', rows: [{ g: 1, a: [E('aoeWeak', 1), E('hexAll', 3)] }, { a: [E('aoe', 3), E('hexAll', 1)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('aoe', 2), E('str', 1), E('hexAll', 1)] }] }, rw: { g: 2, bossRelic: 1, rare: 1 } },
  '14_01': { boss: 1, hpPP: [32, 66, 102, 140], intent: { t: 'cube', rows: [{ g: 1, a: [E('aoe', 2), E('channel', 1)] }, { a: [E('aoe', 4)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('aoe', 3), E('block', 3)] }, { a: [E('str', 1), E('channel', 1)] }] }, rw: { g: 2, bossRelic: 1, rare: 1 } },
  '14_02': { boss: 1, hpPP: [44, 93, 147, 205], intent: { t: 'cube', rows: [{ g: 1, a: [E('aoe', 3), E('drain', 1)] }, { g: 1, a: [E('aoe', 2)] }, { g: 1, a: [E('aoe', 3), E('wrath', 1)] }, { a: [E('aoeHits', [2, 2]), E('str', 1)] }] }, pas: { indignation: 1 }, rw: { g: 2, bossRelic: 1, rare: 1 } },


  // ---- Ascension-Varianten Akt 1 ----
  // A1 Elites
  '68_03': { elite: 1, hpPP: [17, 35, 53, 70], intent: { t: 'cube', rows: [{ g: 1, a: [E('enrage', 1)] }, { a: [E('aoe', 3), E('str', 1)] }] }, rw: { g: 2, relic: 1, card: 1 } },
  '68_04': { elite: 1, hpPP: [22, 44, 66, 88], intent: { t: 'cube', rows: [{ a: [E('aoeWeak', 2)] }, { a: [E('aoe', 4)] }, { a: [E('aoe', 4), E('str', 1)] }] }, rw: { g: 2, relic: 1, card: 1 } },
  '68_05': { elite: 1, perRow: 1, hp: 8, intent: { t: 'cube', rows: [{ g: 1, a: [E('daze', 1)] }, { a: [E('dmg', 2)] }, { a: [E('daze', 2)] }] }, summon: ['sentries'], rw: { g: 2, relic: 1, card: 1 } },
  // A12 Elites
  '85_00': { elite: 1, hpPP: [24, 49, 76, 105], intent: { t: 'cube', rows: [{ a: [E('aoeWeak', 2)] }, { a: [E('aoe', 4), E('str', 1)] }, { a: [E('aoe', 4)] }] }, rw: { g: 2, relic: 1, card: 1 } },
  '85_01': { elite: 1, hpPP: [19, 39, 61, 85], intent: { t: 'cube', rows: [{ g: 1, a: [E('aoe', 1), E('enrage', 1)] }, { a: [E('aoe', 3), E('str', 1)] }] }, rw: { g: 2, relic: 1, card: 1 } },
  '85_02': { elite: 1, perRow: 1, hp: 9, intent: { t: 'cube', rows: [{ g: 1, a: [E('aoeDaze', 1)] }, { a: [E('dmg', 2)] }, { a: [E('daze', 2)] }] }, summon: ['sentries'], rw: { g: 2, relic: 1, card: 1 } },
  // A7 Begegnungen
  '81_00': { hp: 9, intent: { t: 'one', a: [E('dmg', 1), E('str', 1)] }, summon: ['spike'], rw: { g: 1, pot: 1, card: 1 } },
  '81_01': { hp: 9, intent: { t: 'one', a: [E('dmg', 1), E('str', 1)] }, summon: ['gl'], rw: { g: 1, card: 1 } },
  '81_02': { hp: 6, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('aoe', 1), E('str', 1)], 56: [E('str', 2)] } }, pas: { spore: 1 }, summon: ['fungi'], rw: { g: 1, pot: 1, card: 1 } },
  '81_03': { hp: 3, intent: { t: 'one', a: [E('dmg', 1)] }, summon: ['acid', 'spike'], rw: { g: 1, card: 1 } },
  '81_04': { hp: 4, intent: { t: 'die', r: { 12: [E('str', 1)], 34: [E('dmg', 2)], 56: [E('dmg', 2)] } }, pas: { curl: 2 }, summon: ['gl', 'rl'], rw: { g: 1, card: 1 } },
  '81_05': { hp: 9, intent: { t: 'cube', rows: [{ a: [E('aoe', 2)] }, { a: [E('dmg', 4), E('daze', 2)] }, { a: [E('summonNext', 'acid')] }] }, rw: { g: 1, pot: 1, card: 1 } },
  '81_06': { hp: 2, intent: { t: 'one', a: [E('dmg', 2)] }, summon: ['grem3'], rw: { g: 1, pot: 1, card: 1 } },
  '81_07': { hp: 4, intent: { t: 'one', a: [E('dmg', 1)] }, pas: { angry: 1 }, summon: ['grem3'], rw: { g: 2, card: 1 } },
  '81_08': { hp: 10, intent: { t: 'die', r: { 12: [E('dmg', 2), E('weak', 1)], 34: [E('dmg', 3)], 56: [E('dmg', 2), E('daze', 1)] } }, rw: { g: 2, card: 1 } },
  '81_09': { hp: 10, intent: { t: 'die', r: { 12: [E('dmg', 2), E('daze', 1)], 34: [E('dmg', 2), E('vuln', 1)], 56: [E('dmg', 3)] } }, pas: { last: 1 }, rw: { g: 1, card: 1 } },
  '81_10': { hp: 7, intent: { t: 'cube', rows: [{ g: 1, a: [E('dmg', 2)] }, { g: 1, a: [E('dmg', 3), E('block', 1)] }, { g: 1, a: [E('loseGold', 2), E('leave', 1)] }] }, summon: ['acid'], rw: { pot: 1, card: 1 } },
  '81_11': { hp: 7, intent: { t: 'die', r: { 12: [E('dmg', 2), E('block', 1)], 34: [E('block', 2), E('str', 1)], 56: [E('dmg', 3)] } }, summon: ['spike'], rw: { g: 1, card: 1 } },
  // A10 Bosse
  '34_00': { boss: 1, hpPP: [38, 80, 118, 160], start: [E('hexAll', 3)], pas: { hexBurn: 1 }, intent: { t: 'cube', rows: [{ g: 1, a: [E('aoeWeak', 1), E('hexAll', 3)] }, { a: [E('aoe', 4), E('hexAll', 1)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('aoe', 2), E('str', 1), E('hexAll', 2)] }] }, rw: { g: 2, bossRelic: 1, rare: 1 } },
  '34_01': { boss: 1, hpPP: [35, 72, 111, 152], intent: { t: 'cube', rows: [{ g: 1, a: [E('aoe', 3), E('channel', 1)] }, { a: [E('aoe', 4)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('aoe', 4), E('block', 4)] }, { a: [E('str', 1), E('channel', 1)] }] }, pas: { orbBuff: 1 }, rw: { g: 2, bossRelic: 1, rare: 1 } },
  '34_02': { boss: 1, hpPP: [47, 100, 156, 218], intent: { t: 'cube', rows: [{ g: 1, a: [E('aoe', 3), E('drain', 1)] }, { g: 1, a: [E('aoe', 4)] }, { g: 1, a: [E('aoe', 3), E('wrath', 1)] }, { a: [E('aoeHits', [2, 2]), E('str', 1)] }] }, pas: { indignation: 1 }, rw: { g: 2, bossRelic: 1, rare: 1 } },
  // Beschwörungen
  '10_00': { hp: 4, intent: { t: 'cube', rows: [{ g: 1, a: [E('sleep', 0)] }, { a: [E('aoe', 3)] }] } },
  '10_01': { hp: 2, intent: { t: 'one', a: [E('dmg', 2)] } },
  '10_02': { hp: 3, intent: { t: 'one', a: [E('aoe', 1)] } },
  '10_05': { hp: 5, intent: { t: 'one', a: [E('dmg', 1)] }, pas: { angry: 1 } },
  '10_08': { hp: 3, intent: { t: 'die', r: { 12: [E('dmg', 1)], 34: [E('weak', 1)], 56: [E('dmg', 2)] } }, pas: { curl: 2 } },
  '10_09': { hp: 3, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('dmg', 1)], 56: [E('weak', 1)] } }, pas: { curl: 2 } },
  '10_10': { hp: 3, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('dmg', 1)], 56: [E('str', 1)] } }, pas: { curl: 2 } },
  '10_11': { hp: 5, intent: { t: 'die', r: { 12: [E('str', 2)], 34: [E('dmg', 2)], 56: [E('aoe', 1), E('str', 1)] } }, pas: { spore: 1 } },
  '10_12': { hp: 7, intent: { t: 'die3', r: { 123: [E('daze', 1)], 456: [E('dmg', 3)] } } },
  '10_13': { hp: 8, intent: { t: 'die3', r: { 123: [E('dmg', 3)], 456: [E('daze', 1)] } } },
  '10_23': { hp: 12, intent: { t: 'die', r: { 12: [E('dmg', 1), E('weak', 2)], 34: [E('dmg', 4)], 56: [E('dmg', 3), E('daze', 2)] } } },
  '10_24': { hp: 12, intent: { t: 'die', r: { 12: [E('dmg', 4)], 34: [E('dmg', 3), E('daze', 2)], 56: [E('dmg', 1), E('weak', 2)] } } },
  '10_25': { hp: 12, intent: { t: 'die', r: { 12: [E('dmg', 3), E('daze', 2)], 34: [E('dmg', 1), E('weak', 2)], 56: [E('dmg', 4)] } } },
  '10_26': { hp: 12, intent: { t: 'die', r: { 12: [E('dmg', 1), E('weak', 2)], 34: [E('dmg', 4)], 56: [E('dmg', 3), E('daze', 2)] } } },
  '10_27': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('weak', 1)], 56: [E('dmg', 2), E('daze', 1)] } } },
  '10_28': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 2), E('daze', 1)], 34: [E('dmg', 2)], 56: [E('weak', 1)] } } },
  '10_29': { hp: 5, intent: { t: 'die', r: { 12: [E('weak', 1)], 34: [E('dmg', 2), E('daze', 1)], 56: [E('dmg', 2)] } } },
  '10_30': { hp: 5, intent: { t: 'die', r: { 12: [E('weak', 1)], 34: [E('dmg', 2)], 56: [E('dmg', 2), E('daze', 1)] } } },
  '10_31': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 1), E('vuln', 1)], 34: [E('dmg', 1), E('daze', 1)], 56: [E('dmg', 2)] } } },
  '10_32': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 1), E('daze', 1)], 34: [E('dmg', 1), E('vuln', 1)], 56: [E('dmg', 2)] } } },
  '10_33': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 1), E('vuln', 1)], 34: [E('dmg', 2)], 56: [E('dmg', 1), E('daze', 1)] } } },
  '10_34': { hp: 5, intent: { t: 'die', r: { 12: [E('dmg', 2)], 34: [E('dmg', 1), E('daze', 1)], 56: [E('dmg', 1), E('vuln', 1)] } } },
  '10_35': { hp: 9, intent: { t: 'cube', rows: [{ g: 1, a: [E('sleep', 0)] }, { g: 1, a: [E('dmg', 4), E('die', 1)] }] } },
};
const SUMMON = {
  gl: ['10_08', '10_09'], rl: ['10_10'], fungi: ['10_11'],
  acid: ['10_27', '10_28', '10_29', '10_30'], spike: ['10_31', '10_32', '10_33', '10_34'],
  grem: ['10_00', '10_01', '10_02', '10_05'], sentryA: ['10_12'], sentryB: ['10_13'],
  large: ['10_23', '10_24', '10_25', '10_26'], orb: ['10_35'],
};
const ACT_POOLS = {}; function actPool(S) { return ACT_POOLS[S.act] || ACT1; } // Akt ohne eigene Gegner: vorerst Akt 1
const ACT1 = {
  first: ['74_00', '74_01', '74_02', '74_03'],
  enc: ['76_00', '76_01', '76_02', '76_03', '76_04', '76_05', '76_06', '76_07', '76_08', '76_09', '76_10', '76_11'],
  elite: ['78_00', '78_01', '78_02'],
  boss: ['14_00', '14_01', '14_02'],
  eliteA1: ['68_03', '68_04', '68_05'], eliteA12: ['85_00', '85_01', '85_02'],
  encA7: ['81_00', '81_01', '81_02', '81_03', '81_04', '81_05', '81_06', '81_07', '81_08', '81_09', '81_10', '81_11'],
  bossA10: ['34_00', '34_01', '34_02'],
};
