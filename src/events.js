/* =====================================================================
   EREIGNISSE („?“-Räume) – nur Mechanik
   opts: Liste von Optionen [Effekte]; diff: jeder Spieler eine andere Option
   party: Effekt gilt einmal für die Gruppe · special: shop / fight / elite
   firstRedraw: ist es das erste „?“ im Akt → neu ziehen
   ===================================================================== */
'use strict';
const EVENTS = {
  // Akt 1
  '58_00': { reveal: { k: 'deck', n: 1 }, opts: [[E('upgradeRevealed', 1)], [E('loseGold', 1), E('revealAgain', 1)]] }, // oberste Karte aufgedeckt: nehmen oder weiterspielen
  '58_01': { reveal: { k: 'deck', n: 1 }, opts: [[E('cardRewardMatch', 2)]] }, // Karte aufgedeckt, gleiche Kartenart wie die neue Karte → Gold
  '58_02': { opts: [[E('colorlessReward', 1)], [E('maxHp', -1), E('upgradeAny', 1)], [E('loseHp', 3), E('rareColorless', 1)]] },
  '58_03': { diff: 1, opts: [[E('cardReward', 1)], [E('loseHp', 1), E('upgradeAny', 1)], [E('potion', 2)], [E('removeType', 1, { type: 'S' })]] },
  '58_04': { reveal: { k: 'relics', n: 4 }, opts: [[E('heal', 3), E('randomRewardCards', 1)], [E('loseHp', 3), E('chooseRevealedRelic', 1)]] }, // 4 Relikte für die Gruppe aufgedeckt
  '58_05': { opts: [[E('removeCard', 1)], [E('transform', 1)], [E('upgradeAny', 1)]] },
  '58_06': { opts: [[E('relic', 1), E('loseHpQueue', 1)], []] },
  '58_07': { approx: 1, opts: [[E('removeCard', 1), E('heal', 3)]] },
  '58_08': { opts: [[E('cardReward', 1, { look: 5 })], [E('heal', 3)]] },
  '58_09': { diff: 1, opts: [[E('heal', 2)], [E('upgradeStarter', 1, { str: 1 })], [E('relic', 1), E('curse', 1)], [E('removeStarter', 1, { kind: 'str' })]] },
  '58_10': { opts: [[E('rollEach', 0, { r: { 1: [E('heal', 99)], 2: [E('curse', 1)], 3: [E('removeCard', 1)], 4: [E('relic', 1)], 5: [E('gold', 4)], 6: [E('loseHp', 2)] } })]] },
  '58_11': { opts: [[E('transform', 1)], [E('transform', 2), E('curse', 1)]] },
  '58_12': { opts: [[E('loseGold', 1, { need: 1 }), E('heal', 3)], [E('loseGold', 2, { need: 2 }), E('upgradeAny', 1)], [E('loseGold', 3, { need: 3 }), E('removeCard', 1)], []] },
  '58_13': { pre: [E('potion', 1)], opts: [[E('partyDie', 0, { r: { 4: [E('potionOne', 1)], 5: [E('potionOne', 1)], 6: [E('potionOne', 1)] } })]] },
  '58_14': { opts: [[E('upgradeAny', 1)], [E('upgradeRandom', 2), E('loseHp', 2)]] },
  '58_15': { opts: [[E('removeCard', 1), E('loseHp', 2)], [E('gold', 2)]] },
  '58_16': { opts: [[E('relic', 1), E('rollEach', 0, { r: { 1: [E('curse', 1)], 2: [E('curse', 1)], 3: [E('curse', 1)] } })], [E('upgradeAny', 1), E('loseHp', 2)]] },
  // Akt 2
  '53_00': { diff: 1, opts: [[E('removeCard', 1), E('loseHp', 2)], [E('randomColorless', 2)], [E('relic', 2), E('curse', 1)], [E('heal', 99), E('maxHp', -1)]] },
  '53_01': { opts: [[E('losePotion', 1, { needPot: 1 }), E('relic', 1)], [E('losePotion', 2, { needPot: 2 }), E('upgradeRandom', 3)], [E('potion', 1)]] },
  '53_02': { opts: [[E('loseHp', 2), E('starterToColorless', 1)], [E('loseRelic', 1, { needRelic: 1 }), E('removeStarterPick', 2)], []] },
  '53_03': { opts: [[E('gold', 3)], [E('upgradeOne', 1, { type: 'A' })], [E('removeCard', 2), E('curse', 1)]] },
  '53_04': { opts: [[E('randomRewardCards', 1), E('heal', 3)], [E('randomRewardCards', 1, { upgrade: 1 })], [E('randomRewardCards', 1), E('removeCard', 1)]] },
  '53_05': { opts: [[E('potion', 1), E('loseHp', 1)], [E('gold', 3), E('loseHp', 1)], [E('cardReward', 1), E('loseHp', 1)],
    [E('potion', 1), E('gold', 3), E('loseHp', 2)], [E('potion', 1), E('cardReward', 1), E('loseHp', 2)], [E('gold', 3), E('cardReward', 1), E('loseHp', 2)]] }, // „eine oder zwei Optionen“
  '53_06': { opts: [[E('loseGold', 4, { need: 4 }), E('relic', 1)], [E('loseRelic', 1, { needRelic: 1 }), E('relic', 1)], [E('removeRare', 1), E('relic', 1)], []] },
  '53_07': { opts: [[E('rollEach', 0, { r: { 1: [E('heal', 99)], 2: [E('curse', 1)], 3: [E('removeCard', 1)], 4: [E('relic', 1)], 5: [E('gold', 4)], 6: [E('loseHp', 2)] } })]] },
  '53_08': { opts: [[E('loseGold', 2, { need: 2 }), E('upgradeAny', 1)], [E('loseGold', 3, { need: 3 }), E('removeCard', 1)], [E('loseGold', 5, { need: 5 }), E('removeCard', 1), E('upgradeAny', 1)], [E('loseHp', 1)]] },
  '53_09': { opts: [[E('rareReward', 1), E('curse', 1)], [E('randomRare', 1), E('loseHp', 2)], [E('cardReward', 1), E('loseHp', 1)]] },
  '53_10': { opts: [[E('upgradeAny', 1), E('loseHp', 1)], [E('transform', 2), E('loseHp', 2)], []] },
  '53_11': { party: 1, opts: [[E('fight', 'enc')], [E('fight', 'elite')]] },
  '53_12': { opts: [[E('removeCard', 1)], [E('upgradeStarter', 1, { str: 1, def: 1 })]] },
  '53_13': { approx: 1, opts: [[E('transform', 1)], [E('otherReward', 1)]] }, // Tausch mit Mitspieler vereinfacht als Verwandeln
  '53_14': { opts: [[E('loseGold', 2, { need: 2 }), E('rollEach', 0, { r: { 4: [E('gold', 6)], 5: [E('gold', 6)], 6: [E('gold', 6)] } })], [E('loseRelic', 1, { needRelic: 1 }), E('rollEach', 0, { r: { 4: [E('gold', 6)], 5: [E('gold', 6)], 6: [E('gold', 6)] } })], [E('losePotion', 1, { needPot: 1 }), E('rollEach', 0, { r: { 4: [E('gold', 6)], 5: [E('gold', 6)], 6: [E('gold', 6)] } })], []] },
  '53_15': { opts: [[E('loseGold', 1, { need: 1 }), E('potion', 1)], [E('loseGold', 2, { need: 2 }), E('potion', 2)], [E('loseHp', 1)]] },
  '53_16': { opts: [[E('loseRelic', 1, { needRelic: 1 }), E('rareReward', 1)], [E('losePotion', 1, { needPot: 1 }), E('randomRare', 1)], []] },
  '53_17': { opts: [[E('gold', 2)], [E('gold', 7), E('curse', 1)]] },
  '53_18': { opts: [[E('loseGold', 2, { need: 2 }), E('removeCard', 1)], []] },
  // Akt 3
  '35_00': { opts: [[E('curse', 1), E('loseHp', 2), E('removeCard', 2)], [E('curse', 1), E('restoreMaxHp', 0), E('heal', 99)], [E('curse', 1), E('chooseRelic', 3)]] },
  '35_01': { opts: [[E('transform', 1)], [E('transform', 1, { upgrade: 1 })], [E('removeRare', 1), E('randomRare', 1), E('relic', 1)]] },
  '35_02': { reveal: { k: 'deck', n: 2 }, opts: [[E('mazalethOffer', 2)], [E('loseHp', 2), E('mazalethEmpower', 2)]] },
  '35_03': { diff: 1, opts: [[E('upgradeOne', 1, { type: 'A' }), E('upgradeOne', 1, { type: 'S' })], [E('potion', 3)], [E('loseRelic', 1, { needRelic: 1 }), E('relic', 1)], [E('curse', 1), E('rareReward', 1, { upgrade: 1 })]] },
  '35_04': { opts: [[E('bonfire', 1)]] },
  '35_05': { opts: [[E('rollEach', 0, { r: { 1: [E('heal', 99)], 2: [E('curse', 1)], 3: [E('removeCard', 1)], 4: [E('relic', 1)], 5: [E('gold', 4)], 6: [E('loseHp', 2)] } })]] },
  '35_06': { opts: [[E('removeCard', 1)], [E('removeCurses', 0)]] },
  '35_07': { reveal: { k: 'deck', n: 3 }, opts: [[E('removeRevealed', 1)]] }, // oberste 3 Karten aufgedeckt, eine davon entfernen
  '35_08': { approx: 1, opts: [[E('transform', 1)], [E('otherReward', 1)]] },
  '35_09': { opts: [[E('colorlessReward', 1)], [E('colorlessReward', 2), E('loseHp', 2)]] },
  '35_10': { opts: [[E('relic', 1), E('loseRelic', 1)], [E('loseRelic', 1, { needRelic: 1 }), E('relic', 1)]] },
  '35_11': { party: 1, opts: [[E('loseAllGold', 1), E('relic', 1)], [E('redMask', 6)], []] },
  '35_12': { opts: [[E('sellRelic', 1, { needRelic: 1 })], [E('heal', 99), E('loseHp', 2)]] },
  '35_13': { party: 1, opts: [[E('gold', 5)], [E('heal', 99), E('curse', 1)], [E('upgradeAny', 2), E('loseHp', 3)], [E('fight', 'bossA1')]] },
  '35_14': { opts: [[E('randomRewardCards', 2)], [E('heal', 3), E('curse', 1)], [E('loseHp', 2)]] },
  '35_15': { party: 1, opts: [[E('portal', 0)]] },
  // Akt 1 – ab Ascension 3
  '59_00': { asc: 3, opts: [[E('gold', 8), E('curse', 1)], [E('cardReward', 1), E('loseHp', 2)], [E('removeCard', 1), E('loseAllGold', 1)]] },
  '59_01': { asc: 3, opts: [[E('gold', 3), E('loseHp', 2)], [E('relic', 1), E('curse', 1)], [E('loseGold', 1)]] },
  '59_02': { asc: 3, approx: 1, opts: [[E('loseHp', 1), E('rollEach', 0, { r: { 3: [E('gold', 2)], 4: [E('gold', 2)], 5: [E('relic', 1)], 6: [E('relic', 1)] } })], []] },
  '59_03': { asc: 3, party: 1, firstRedraw: 1, opts: [[E('partyDie', 0, { r: { 1: [E('fight', 'elite')], 2: [E('fight', 'elite')], 3: [E('goldAll', 2)], 4: [E('goldAll', 2)], 5: [E('relicOne', 1)], 6: [E('relicOne', 1)] } })], []] },
  '59_04': { asc: 3, firstRedraw: 1, special: 'shop' },
  '59_05': { asc: 3, firstRedraw: 1, special: 'fight' },
  '59_06': { asc: 3, firstRedraw: 1, special: 'fight' },
};
const EVENT_DECKS = { 1: Object.keys(EVENTS).filter(k => k.startsWith('58_')), 2: Object.keys(EVENTS).filter(k => k.startsWith('53_')), 3: Object.keys(EVENTS).filter(k => k.startsWith('35_')) };
const EVENT_ASC = { 1: Object.keys(EVENTS).filter(k => k.startsWith('59_')), 2: [], 3: [] };
