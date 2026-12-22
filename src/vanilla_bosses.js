/* Vanilla-Bosse aus dem Grundspiel (Basis-Mod) – Daten selbst erfasst, Bilder per Import.
   Wer gegen wen kämpft: nur Vanilla-Helden → Vanilla-Bosse, nur Downfall-Monster → Downfall-Bosse, gemischt → beide. */
'use strict';
const VANILLA_HEROES = new Set(['IC', 'SI', 'DE', 'WA', 'HE']); // Hermit ist ein Held, kein Monster → wie die Vanilla-Helden
if (typeof SUMMON !== 'undefined') Object.assign(SUMMON, {
  bronze: ['11_07', '11_08', '11_09', '11_10'], torch: ['11_11', '11_12', '11_13', '11_14', '11_15', '11_16', '11_17', '11_18'],
  cultistAO: ['13_08', '13_09', '13_10', '13_11', '11_03', '11_04', '11_05', '11_06'],
});
['13_08', '13_09', '13_10', '13_11'].forEach(id => { if (!EN[id] && EN['11_03']) EN[id] = EN['11_03']; }); // Kultisten im Akt-3-Beschwörungsstapel
const VB = (hpPP, rows, x) => Object.assign({ boss: 1, hpPP, intent: Object.assign({ t: 'cube', rows }, x && x.modes ? { modes: 1 } : {}) }, x || {});
Object.assign(EN, {
  // Akt 1
  'V14_00': VB([22, 44, 66, 88], [{ a: [E('aoeSlimed', 3)] }, { a: [E('aoe', 3), E('aoeSlimed', 2)] }, { a: [E('aoe', 6)] }], { pas: { split: 1 } }), // Schleimkönig
  'V34_00': VB([23, 46, 68, 92], [{ a: [E('aoeSlimed', 4)] }, { a: [E('aoe', 3), E('aoeSlimed', 2)] }, { a: [E('aoe', 6)] }], { pas: { split: 1, splitStr: 1 } }),
  'V14_01': VB([36, 75, 112, 150], [{ a: [E('aoe', 1), E('aoeBurn', 1)] }, { a: [E('aoeHits', [2, 2]), E('aoeBurn', 1)] }, { a: [E('aoeBurn', 2)] }, { a: [E('aoe', 3), E('block', 5)] }, { a: [E('aoe', 2), E('aoeBurn', 1)] }, { a: [E('aoeHits', [3, 3]), E('aoeBurn', 2), E('str', 1)] }]), // Sechsflammengeist
  'V34_01': VB([38, 80, 120, 160], [{ a: [E('aoe', 1), E('aoeBurn', 2)] }, { a: [E('aoeHits', [2, 2]), E('aoeBurn', 1)] }, { a: [E('aoeBurn', 2)] }, { a: [E('aoe', 4), E('block', 5)] }, { a: [E('aoe', 3), E('aoeBurn', 1)] }, { a: [E('aoeHits', [3, 3]), E('aoeBurn', 2), E('str', 1)] }]),
  'V14_02': VB([40, 80, 120, 160], [{ m: 'a', a: [E('aoe', 2), E('blockPP', 5)] }, { m: 'a', shift: 'd', a: [E('aoe', 6)] }, { m: 'd', a: [E('aoe', 2)] }, { m: 'd', toMode: 'a', a: [E('aoe', 4), E('str', 1)] }], { modes: 1, pas: { sharpHide: 'd' } }), // Wächter
  'V34_02': VB([40, 80, 120, 160], [{ m: 'a', a: [E('aoe', 2), E('blockPP', 6)] }, { m: 'a', shift: 'd', a: [E('aoe', 7)] }, { m: 'd', a: [E('aoe', 3)] }, { m: 'd', toMode: 'a', a: [E('aoe', 4), E('str', 1)] }], { modes: 1, pas: { sharpHide: 'd' } }),
  // Akt 2
  'V25_00': VB([55, 110, 165, 220], [{ a: [E('str', 1)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('str', 1), E('cleanseSelf', 1)] }, { a: [E('aoe', 7)] }], { start: [E('summonRows', 'bronze')] }), // Bronzeautomat
  'V49_00': VB([60, 120, 180, 240], [{ a: [E('str', 1), E('cleanseSelf', 1)] }, { a: [E('aoeHits', [1, 1])] }, { a: [E('str', 1), E('cleanseSelf', 1)] }, { a: [E('aoe', 9)] }], { start: [E('summonRows', 'bronze')] }),
  'V25_01': VB([57, 114, 171, 228], [{ a: [E('fillRows', 'torch', { c: 2 })] }, { a: [E('aoe', 3), E('strAll', 1)] }, { a: [E('aoe', 5)] }, { g: 1, a: [E('aoeWeak', 2), E('aoeDaze', 2), E('aoeBurn', 2)] }]), // Sammler
  'V49_01': VB([60, 120, 180, 240], [{ a: [E('fillRows', 'torch', { c: 2 })] }, { a: [E('aoe', 3), E('strAll', 1)] }, { a: [E('aoe', 6)] }, { g: 1, a: [E('aoeWeak', 2), E('aoeDaze', 2), E('aoeBurn', 3)] }]),
  'V25_02': VB([40, 80, 120, 160], [{ m: 'n', a: [E('aoe', 4)] }, { m: 'n', a: [E('aoeWeak', 1), E('str', 1)] }, { m: 'n', a: [E('aoe', 5), E('block', 3)] }, { m: 'f', g: 1, a: [E('cleanseSelf', 1)] }, { m: 'f', a: [E('aoeHits', [4, 4])] }, { m: 'f', a: [E('str', 1)] }], { modes: 1, pas: { anger: 40 } }), // Champion
  'V49_02': VB([45, 90, 135, 180], [{ m: 'n', a: [E('aoe', 4)] }, { m: 'n', a: [E('aoeWeak', 1), E('str', 1)] }, { m: 'n', a: [E('aoe', 6), E('block', 3)] }, { m: 'f', g: 1, a: [E('cleanseSelf', 1)] }, { m: 'f', a: [E('aoeHits', [4, 4])] }, { m: 'f', a: [E('str', 2)] }], { modes: 1, pas: { anger: 45 } }),
  // Akt 3
  'V20_00': VB([50, 100, 150, 200], [{ a: [E('aoe', 3)] }, { a: [E('aoe', 5)] }, { a: [E('aoeHits', [2, 2])] }], { start: [E('summonRows', 'cultistAO', { c: 2 })], pas: { curiosity: 1, awaken: 'V00_00' } }), // Erwachter
  'V57_00': VB([50, 100, 150, 200], [{ a: [E('aoe', 3)] }, { a: [E('aoe', 6)] }, { a: [E('aoeHits', [2, 2])] }], { start: [E('summonRows', 'cultistAO', { c: 2 })], pas: { curiosity: 1, awaken: 'V06_00' } }),
  'V00_00': VB([50, 100, 150, 200], [{ a: [E('aoe', 7)] }, { a: [E('aoe', 4), E('aoeSlimed', 2)] }, { a: [E('aoeHits', [3, 3]), E('str', 1)] }], { pas: { voidSlime: 1 } }), // zweite Phase
  'V06_00': VB([50, 100, 150, 200], [{ a: [E('aoe', 6)] }, { a: [E('aoe', 4), E('aoeSlimed', 2)] }, { a: [E('aoeHits', [3, 3]), E('str', 1)] }], { pas: { voidSlime: 1, rebirth: 1 } }),
  'V20_01': VB([50, 100, 150, 200], [{ a: [E('strAll', 1)] }, { a: [E('aoeHits', [3, 3])] }], { start: [E('summonLeft', 'V00_01')] }), // Ring (+ Kristall)
  'V57_01': VB([55, 110, 165, 220], [{ a: [E('strAll', 1)] }, { a: [E('aoeHits', [3, 3])] }], { start: [E('summonLeft', 'V06_01')] }),
  'V00_01': VB([50, 100, 150, 200], [{ a: [E('aoeHits', [3, 3])] }, { a: [E('aoeDaze', 1), E('aoeSlimed', 1)] }]), // Kristall
  'V06_01': VB([55, 110, 165, 220], [{ a: [E('aoeHits', [3, 3])] }, { a: [E('aoeDaze', 1), E('aoeSlimed', 2)] }]),
  'V20_02': VB([60, 120, 180, 240], [{ clock: 5, a: [E('aoeHits', [2, 2])] }, { clock: 4, a: [E('aoeSlimed', 3)] }, { clock: 3, a: [E('aoe', 6), E('str', 1)] }], { pas: { timeWarp: 1, haste: 30 } }), // Zeitfresser
  'V57_02': VB([64, 128, 192, 256], [{ clock: 5, a: [E('aoeHits', [3, 3])] }, { clock: 4, a: [E('aoeSlimed', 3)] }, { clock: 3, a: [E('aoe', 6), E('aoeDaze', 1), E('str', 1)] }], { pas: { timeWarp: 1, haste: 32 } }),
});
Object.assign(ACT1, { bossV: ['V14_00', 'V14_01', 'V14_02'], bossVA10: ['V34_00', 'V34_01', 'V34_02'] });
if (ACT_POOLS[2]) Object.assign(ACT_POOLS[2], { bossV: ['V25_00', 'V25_01', 'V25_02'], bossVA10: ['V49_00', 'V49_01', 'V49_02'] });
if (ACT_POOLS[3]) Object.assign(ACT_POOLS[3], { bossV: ['V20_00', 'V20_01', 'V20_02'], bossVA10: ['V57_00', 'V57_01', 'V57_02'] });
function heroSide(S) { const v = S.players.filter(p => VANILLA_HEROES.has(p.ch)).length; return !v ? 'd' : v === S.players.length ? 'v' : 'mix'; }
function bossPool(S, A, a10) { // Boss-Auswahl nach Helden: Vanilla / Downfall / gemischt
  const df = (a10 && A.bossA10) || A.boss, va = (a10 && A.bossVA10) || A.bossV || [], side = heroSide(S);
  return side === 'v' && va.length ? va : side === 'd' ? df : df.concat(va);
}
// Würfelfelder (Mitte x/y, Breite) und LP-Kästchen der Karten
Object.assign(ENEMY_ROWS, {"V14_00": ["c", [[0.081, 0.6797, 0.056], [0.081, 0.7915, 0.056], [0.081, 0.9004, 0.056]]], "V14_01": ["c", [[0.0865, 0.3203, 0.057], [0.0865, 0.4206, 0.057], [0.0865, 0.5209, 0.057], [0.0865, 0.6212, 0.057], [0.0865, 0.7222, 0.057], [0.0865, 0.8232, 0.057]]], "V14_02": ["c", [[0.074, 0.6522, 0.056], [0.074, 0.7597, 0.056], [0.5285, 0.6522, 0.057], [0.5285, 0.7597, 0.057]]], "V34_00": ["c", [[0.081, 0.6797, 0.056], [0.081, 0.7915, 0.056], [0.081, 0.9004, 0.056]]], "V34_01": ["c", [[0.0865, 0.3203, 0.057], [0.0865, 0.4206, 0.057], [0.0865, 0.5209, 0.057], [0.0865, 0.6212, 0.057], [0.0865, 0.7222, 0.057], [0.0865, 0.8232, 0.057]]], "V34_02": ["c", [[0.074, 0.6522, 0.056], [0.074, 0.7597, 0.056], [0.5285, 0.6522, 0.057], [0.5285, 0.7597, 0.057]]], "V25_00": ["c", [[0.106, 0.3802, 0.056], [0.106, 0.482, 0.056], [0.106, 0.5851, 0.056], [0.106, 0.6876, 0.056]]], "V25_01": ["c", [[0.079, 0.3341, 0.056], [0.079, 0.4545, 0.056], [0.079, 0.575, 0.056], [0.079, 0.6934, 0.056]]], "V25_02": ["c", [[0.076, 0.2071, 0.056], [0.076, 0.3074, 0.056], [0.076, 0.4069, 0.056], [0.0765, 0.7107, 0.057], [0.076, 0.8117, 0.056], [0.0765, 0.9149, 0.057]]], "V49_00": ["c", [[0.106, 0.3802, 0.056], [0.106, 0.482, 0.056], [0.106, 0.5851, 0.056], [0.106, 0.6876, 0.056]]], "V49_01": ["c", [[0.079, 0.3341, 0.056], [0.079, 0.4545, 0.056], [0.079, 0.575, 0.056], [0.079, 0.6934, 0.056]]], "V49_02": ["c", [[0.076, 0.2071, 0.056], [0.076, 0.3074, 0.056], [0.076, 0.4069, 0.056], [0.0765, 0.7107, 0.057], [0.076, 0.8117, 0.056], [0.0765, 0.9149, 0.057]]], "V20_00": ["c", [[0.1005, 0.6789, 0.057], [0.1005, 0.7879, 0.057], [0.1005, 0.8954, 0.057]]], "V20_01": ["c", [[0.0975, 0.4235, 0.057], [0.098, 0.5418, 0.056]]], "V20_02": ["c", [[0.0795, 0.6811, 0.057], [0.079, 0.7886, 0.056], [0.079, 0.8975, 0.056]]], "V57_00": ["c", [[0.1005, 0.6768, 0.057], [0.1005, 0.785, 0.057], [0.1005, 0.8932, 0.057]]], "V57_01": ["c", [[0.0975, 0.4235, 0.057], [0.098, 0.5418, 0.056]]], "V57_02": ["c", [[0.0795, 0.6811, 0.057], [0.079, 0.7886, 0.056], [0.079, 0.8975, 0.056]]], "V00_00": ["c", [[0.224, 0.684, 0.056], [0.224, 0.7835, 0.056], [0.224, 0.8838, 0.056]]], "V00_01": ["c", [[0.0835, 0.5483, 0.057], [0.084, 0.6616, 0.056]]], "V06_00": ["c", [[0.124, 0.6847, 0.056], [0.1245, 0.785, 0.057], [0.1245, 0.886, 0.057]]], "V06_01": ["c", [[0.0835, 0.5483, 0.057], [0.084, 0.6616, 0.056]]]});
if (typeof HPPP_ID !== 'undefined') Object.assign(HPPP_ID, { 'V00_01': [[0.043, 0.0433, 0.108, 0.1227], [0.043, 0.127, 0.108, 0.2063], [0.043, 0.2107, 0.108, 0.29], [0.043, 0.2944, 0.108, 0.3737]], 'V06_01': [[0.043, 0.0433, 0.108, 0.1227], [0.043, 0.127, 0.108, 0.2063], [0.043, 0.2107, 0.108, 0.29], [0.043, 0.2944, 0.108, 0.3737]] });
