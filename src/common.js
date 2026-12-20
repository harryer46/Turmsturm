/* =====================================================================
   GEMEINSAME KARTEN: Flüche, Status, Gaben des Herzens (Start-Bonus)
   ===================================================================== */
'use strict';
Object.assign(CARDS, {
  '12_00': { t: 'C', c: 0, unplayable: 1 },
  '12_02': { t: 'C', c: 0, unplayable: 1, ethereal: 1 },
  '12_04': { t: 'C', c: 0, unplayable: 1, onRemove: [E('loseHp', 2)] },
  '12_06': { t: 'C', c: 0, unplayable: 1, retain: 1 },
  '12_08': { t: 'C', c: 1, exhaust: 1, e: [] },
  '12_09': { t: 'C', c: 0, unplayable: 1, endTurnInHand: [E('selfWeak', 1)] },
  '12_10': { t: 'C', c: 0, unplayable: 1, endTurnInHand: [E('loseHp', 1, { if: 'hand2' })] },
  '12_11': { t: 'C', c: 0, unplayable: 1, endTurnInHand: [E('loseBlock', 1)] },
  '12_12': { t: 'C', c: 0, unplayable: 1, endTurnInHand: [E('selfDmg', 1)] },
  '12_13': { t: 'C', c: 1, e: [E('draw', 1)] },
  '12_15': { t: 'C', c: 0, unplayable: 1, endTurnInHand: [E('selfDaze', 1), E('exhaustSelf', 1)] },
  '12_16': { t: 'C', c: 1, exhaust: 1, e: [], endTurnInHand: [E('topOfDraw', 1)] },
  '12_17': { t: 'C', c: 0, unplayable: 1, normality: 1 },
  '12_18': { t: 'C', c: 0, e: [E('draw', 1), E('selfDmg', 1)] },
  '12_19': { t: 'C', c: 1, exhaust: 1, haunted: 1, e: [] },
  '12_20': { t: 'C', c: 0, exhaust: 1, e: [E('draw', 1), E('loseHp', 1)] },
  '12_21': { t: 'C', c: 0, exhaust: 1, e: [E('exhaustTopDraw', 1)] },
  '60_00': { t: 'C', c: 0, unplayable: 1, ethereal: 1, noRemove: 1 },
});
const CURSE_POOL = ['12_00', '12_00', '12_02', '12_02', '12_04', '12_04', '12_06', '12_06', '12_08', '12_09', '12_10', '12_11', '12_12', '12_13', '12_13', '12_15', '12_16', '12_17', '12_18', '12_19', '12_20', '12_21'];

/* Gaben des Herzens (vor dem ersten Kampf): Basis + 1 von 3 Optionen */
const NEOW = {
  '39_00': [[E('colorlessReward', 1)], [E('gold', 2), E('potion', 2)], [E('upgradeStarter', 1, { str: 1, def: 1 }), E('maxHp', -1)]],
  '39_01': [[E('cardReward', 1)], [E('gold', 8), E('maxHp', -1)], [E('upgradeStarter', 1, { str: 1, def: 1 }), E('loseGold', 3)]],
  '39_02': [[E('removeCard', 1)], [E('relic', 1), E('maxHp', -1)], [E('transform', 1, { upgrade: 1 }), E('loseHp', 2)]],
  '39_03': [[E('upgradeStarter', 1, { str: 2 }), E('loseHp', 1)], [E('potion', 2)], [E('colorlessReward', 1, { upgrade: 1 }), E('loseHp', 3)]],
  '39_04': [[E('transform', 1)], [E('randomRare', 1)], [E('cardReward', 1, { upgrade: 1 }), E('maxHp', -2)]],
  '39_05': [[E('cardReward', 1)], [E('relic', 1), E('maxHp', -1)], [E('removeCard', 2), E('loseGold', 3)]],
  '39_06': [[E('gold', 2), E('potion', 2)], [E('upgradeStarter', 1, { str: 2 }), E('loseHp', 1)], [E('removeCard', 2), E('maxHp', -2)]],
  '39_07': [[E('transform', 1)], [E('upgradeStarter', 1, { str: 2 }), E('loseHp', 1)], [E('rareReward', 1), E('curse', 1)]],
  '39_08': [[E('upgradeAny', 1)], [E('transform', 1)], [E('rareReward', 1), E('maxHp', -2)]],
  '39_09': [[E('upgradeAny', 1)], [E('relic', 1), E('maxHp', -1)], [E('gold', 11), E('maxHp', -2)]],
  '39_10': [[E('removeStarterDef', 2)], [E('upgradeAny', 1)], [E('transform', 1, { upgrade: 1 }), E('maxHp', -1)]],
  '39_11': [[E('gold', 8), E('maxHp', -1)], [E('removeCard', 1)], [E('transform', 1, { upgrade: 1 }), E('loseGold', 3)]],
  '39_12': [[E('upgradeAny', 1)], [E('randomRare', 1)], [E('chooseRelic', 3), E('curse', 1)]],
  '39_13': [[E('gold', 3), E('potion', 1)], [E('gold', 11), E('maxHp', -2)], [E('cardReward', 1, { upgrade: 1 }), E('curse', 1)]],
  '39_14': [[E('removeCard', 1)], [E('randomColorless', 2)], [E('chooseRelic', 3), E('maxHp', -2)]],
  '39_15': [[E('colorlessReward', 1)], [E('gold', 8), E('maxHp', -1)], [E('randomRewardCards', 2)]],
  '39_16': [[E('randomRare', 1)], [E('relic', 1), E('loseGold', 3)], [E('randomColorless', 1, { upgrade: 1 }), E('maxHp', -1)]],
  '39_17': [[E('gold', 5)], [E('colorlessReward', 1)], [E('gold', 3), E('cardReward', 1), E('maxHp', -1)]],
  '39_18': [[E('potion', 3)], [E('upgradeAny', 1)], [E('cardReward', 1, { upgrade: 1 }), E('loseHp', 3)]],
  '39_19': [[E('gold', 3), E('potion', 1)], [E('removeStarterDef', 2)], [E('rareReward', 1, { look: 5 }), E('loseGold', 1), E('loseHp', 1)]],
};
const NEOW_BASE = [E('gold', 3), E('cardReward', 1)];

/* Lage der drei Options-Banner auf den Neow-Karten (Anteil der Kartenhöhe, automatisch vermessen) */
const NEOW_Y = {"39_00":[[0.726,0.785],[0.796,0.856],[0.868,0.979]],"39_01":[[0.726,0.785],[0.796,0.856],[0.868,0.979]],"39_02":[[0.726,0.785],[0.796,0.856],[0.865,0.975]],"39_03":[[0.726,0.785],[0.796,0.856],[0.865,0.975]],"39_04":[[0.755,0.813],[0.827,0.886],[0.899,0.959]],"39_05":[[0.755,0.814],[0.827,0.886],[0.899,0.959]],"39_06":[[0.755,0.813],[0.827,0.886],[0.899,0.959]],"39_07":[[0.743,0.802],[0.815,0.873],[0.887,0.945]],"39_08":[[0.743,0.802],[0.815,0.873],[0.887,0.945]],"39_09":[[0.743,0.802],[0.815,0.873],[0.887,0.945]],"39_10":[[0.726,0.785],[0.796,0.856],[0.865,0.975]],"39_11":[[0.726,0.785],[0.796,0.855],[0.865,0.975]],"39_12":[[0.726,0.785],[0.798,0.858],[0.871,0.981]],"39_13":[[0.755,0.814],[0.827,0.885],[0.899,0.959]],"39_14":[[0.726,0.785],[0.796,0.856],[0.865,0.975]],"39_15":[[0.726,0.785],[0.796,0.855],[0.865,0.975]],"39_16":[[0.726,0.785],[0.796,0.856],[0.865,0.975]],"39_17":[[0.755,0.813],[0.827,0.885],[0.899,0.959]],"39_18":[[0.755,0.813],[0.827,0.885],[0.899,0.959]],"39_19":[[0.726,0.785],[0.796,0.855],[0.865,0.975]]};

// Ereigniskarten: Höhenbereiche der Optionen (Anteil der Kartenhöhe), automatisch vermessen
const EVENT_Y = {"58_00":[[0.7305,0.7911],[0.7825,0.9365]],"58_01":[[0.6073,0.9143]],"58_02":[[0.7161,0.8373],[0.8287,0.8864],[0.8778,0.9326]],"58_03":[[0.7334,0.8056],[0.7969,0.8547],[0.846,0.9172],[0.9086,0.9548]],"58_04":[[0.7498,0.8624],[0.8537,0.9471]],"58_05":[[0.7642,0.8383],[0.8296,0.9028],[0.8941,0.949]],"58_06":[[0.7132,0.9086],[0.8999,0.9548]],"58_07":[[0.6102,0.95]],"58_08":[[0.7594,0.8912],[0.8826,0.9355]],"58_09":[[0.7267,0.795],[0.7863,0.8576],[0.8489,0.9201],[0.9115,0.9586]],"58_10":[[0.6102,0.9423]],"58_11":[[0.7218,0.8085],[0.7998,0.9095]],"58_12":[[0.7026,0.7767],[0.768,0.8412],[0.8325,0.9105],[0.9018,0.9538]],"58_13":[[0.6121,0.9374]],"58_14":[[0.7218,0.8133],[0.8046,0.9086]],"58_15":[[0.7652,0.847],[0.8383,0.8912]],"58_16":[[0.7209,0.8691],[0.8604,0.9143]],"59_00":[[0.7016,0.7661],[0.7575,0.8345],[0.8258,0.9288]],"59_01":[[0.7661,0.8412],[0.8325,0.9038],[0.8951,0.9528]],"59_02":[[0.7093,0.9028],[0.8941,0.9442]],"59_03":[[0.6776,0.9095],[0.9009,0.9519]]};
