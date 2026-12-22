/* =====================================================================
   EIGENE, NEUTRALE BESCHREIBUNGEN DER MECHANIKEN (für Platzhalter)
   ===================================================================== */
'use strict';
const TYPE_LABEL = { A: 'Angriff', S: 'Fertigkeit', P: 'Kraft', L: 'Schleim', X: 'Status', T: 'Ticket' };
const ICON = { dmg: '⚔', block: '🛡', str: '💪', weak: '⤵', vuln: '💔', aoe: '💥', daze: '🌀', hex: '🕯', energy: '⚡' };
function n2(n) { return Array.isArray(n) ? n.join('+') : n; }
function descEff(e) {
  const CT = { retainInHand: 'wenn Retain-Karte in der Hand', tackleInHand: 'wenn Rempler in der Hand', retainedLast: 'wenn letzten Zug behalten', noAttackInHand: 'wenn kein Angriff in der Hand', hp4: 'wenn du 4 LP oder weniger hast', noBlock: 'wenn du keinen Block hast', hp5: 'ab 5 LP', hand2: 'wenn 2 oder weniger Handkarten' };
  const c = e.if && CT[e.if] ? ` (${CT[e.if]})` : '';
  switch (e.k) {
    case 'dmg': return `${e.n} ${ICON.dmg}` + (e.strMult ? ` (jede 💪 zählt ${e.strMult}×)` : '') + (e.onKill ? ` · tötet es: ${e.onKill.map(descEff).join(', ')}` : '') + c;
    case 'hits': return `${n2(e.n)} ${ICON.dmg} (Treffer)` + c;
    case 'aoe': return `${e.n} ${ICON.dmg} an alle in deiner Reihe` + c;
    case 'block': return `${e.n} ${ICON.block}` + c;
    case 'blockAny': return `${e.n} ${ICON.block} an einen Spieler`;
    case 'draw': return `Ziehe ${e.n}`;
    case 'energy': return `+${e.n} ${ICON.energy}`;
    case 'weak': return `${e.n} Weak ${ICON.weak}` + c;
    case 'vuln': return `${e.n} Vulnerable ${ICON.vuln}` + c;
    case 'aoeWeak': return `Weak ${ICON.weak} an alle in deiner Reihe`;
    case 'grow': return e.n > 1 ? `${e.n}× Wachsen` : 'Wachsen';
    case 'growUpTo': return `Bis zu ${e.n} verschiedene Schleime wachsen`;
    case 'growCmd': return 'Ein Schleim wächst, dann Command an ihn';
    case 'cmd': return 'Command';
    case 'cmdUpTo': return `Command an bis zu ${e.n} verschiedene Schleime`;
    case 'cmdAll': return 'Command an alle Schleime';
    case 'cmdX': return `Command an X${e.n ? '+' + e.n : ''} verschiedene Schleime`;
    case 'cmdOneX': return 'Command X-mal an einen Schleim (X = Retain-Karten in der Hand)';
    case 'slimeStr': return `Ein Schleim erhält +${e.n} ${ICON.str}`;
    case 'slimeStrTempCmd': return `Ein Schleim erhält +${e.n} ${ICON.str} bis Zugende, dann Command`;
    case 'dmgPerSlime': return `${e.n} ${ICON.dmg} je Schleim im Spiel`;
    case 'blockPerSlime': return `+${e.n} ${ICON.block} je Schleim im Spiel`;
    case 'blockX': return `${ICON.block} = höchste Schleim-Stufe +${e.n}`;
    case 'exhaustHand': return `Exhauste eine Handkarte; kostet sie 2+: ${e.hi.map(descEff).join(', ')}`;
    case 'nextAttackFree': return 'Der nächste Angriff (alle Spieler) kostet 0';
    case 'discountNext': return e.n >= 9 ? 'Nächste Kraft/Schleimkarte kostet 0' : 'Nächste Kraft/Schleimkarte kostet 1 weniger';
    case 'slimeTap': return 'Wähle einen Schleim: ziehe Karten und erhalte ⚡ in Höhe seiner Stufe';
    case 'overexert': return `Ziehe ${e.n}, dann spiele eine Handkarte gratis (Angriffe doppelt)`;
    case 'replicate': return 'Spiele einen Schleim aus dem Nachziehstapel gratis' + (e.n ? ' und lass ihn wachsen' : '');
  }
  return (typeof EFF2 !== 'undefined' && EFF2[e.k]) ? EFF2[e.k](e) + c : e.k;
}
const PW_TEXT = {
  tackleBonus: n => `Rempler: +${n} ${ICON.dmg} je Treffer`, onTackleBlock: n => `Nach jedem Rempler: +${n} ${ICON.block}`,
  crush: n => `Nächster Zugbeginn: ${n} Schaden, dann ablegen`, playbook: n => `1× pro Zug nach einem Rempler: ziehe ${n}, +1 ${ICON.energy}`,
  doubleAttack: () => '1× pro Zug: der nächste Angriff wirkt doppelt', startCmd: () => 'Zugbeginn: Command', startGrow: () => 'Zugbeginn: Wachsen',
  retainCmdBuddy: () => 'Spielst du eine Retain-Karte: Command an deinen Begleiter',
};
const PAS_TEXT = { endTurnCmd: 'Zugende: Command an diesen Schleim', onGrowCmd: 'Wächst ein Schleim: Command an diesen', onSpend2Cmd: 'Gibst du 2+ ⚡ für eine Karte aus: Command an diesen', onStrCmd: '1× pro Zug: bekommt er 💪 → Command an ihn' };
function cardTitle(id) { const d = CARDS[id]; if (!d) return id; if (id === 'X_DAZE') return 'Dazed'; if (id === 'X_HEX') return 'Curse'; if (id === 'X_SLIMED') return 'Slimed'; if (id === 'X_BURN') return 'Burn'; return `${TYPE_LABEL[d.t] || ''} ${id.replace('_', '-')}${id.endsWith('+') ? '' : ''}`; }
function cardLines(id) {
  const d = CARDS[id]; if (!d) return [];
  const L = [];
  if (d.ticket) return ['Zeigt beim Aufdecken eine seltene Karte'];
  if (id === 'X_DAZE') return ['Unplayable', 'Ethereal'];
  if (id === 'X_SLIMED') return ['Kosten 1', 'Exhaust'];
  if (id === 'X_BURN') return ['Unplayable', 'Zugende auf der Hand: 1 Schaden'];
  if (id === 'X_HEX') return ['Unplayable', 'Zugende (Boss im Kampf): 1 LP Verlust'];
  if (d.tackle) L.push('〔Rempler〕');
  if (d.retain) L.push('Retain');
  if (d.t === 'L') { d.lv.forEach((l, i) => L.push(`St.${i + 1}: ${l.map(descEff).join(', ')}`)); if (d.onPlay) L.push('Beim Ausspielen: ' + d.onPlay.map(descEff).join(', ')); if (d.pas) for (const k in d.pas) L.push(PAS_TEXT[k] || k); }
  else if (d.t === 'P') { for (const k in d.pw || {}) L.push(PW_TEXT[k] ? PW_TEXT[k](d.pw[k]) : k); (d.e || []).forEach(e => L.push('Beim Ausspielen: ' + descEff(e))); }
  else (d.e || []).forEach(e => L.push(descEff(e)));
  if (d.freeIfSpent2) L.push('Kostet 0, wenn du diesen Zug 2+ ⚡ für eine andere Karte ausgegeben hast');
  if (d.retainDiscount) L.push('−1 Kosten je Retain-Karte in der Hand');
  if (d.tackleDiscount) L.push('−1 Kosten je anderem Rempler in der Hand');
  if (d.playIf === 'allAttacks') L.unshift('Nur spielbar, wenn alle Handkarten Angriffe sind');
  if (d.playIf === 'drawEmpty') L.unshift('Nur spielbar bei leerem Nachziehstapel');
  if (d.costIfLost != null) L.push(`Kostet ${d.costIfLost}, wenn du in diesem Kampf LP verloren hast`);
  if (d.onExhaust) L.push('Wird sie geexhaustet: ' + d.onExhaust.map(descEff).join(', '));
  if (d.ethereal) L.push('Ethereal');
  if (d.exhaust) L.push('Exhaust');
  return L;
}
function intentText(effs) {
  return effs.map(e => {
    switch (e.k) {
      case 'dmg': return `${ICON.dmg}${e.n}`; case 'aoe': return `${ICON.aoe}${e.n}`; case 'aoeHits': return `${ICON.aoe}${e.n.join('+')}`;
      case 'block': return `${ICON.block}${e.n}`; case 'str': return `${ICON.str}+${e.n}`; case 'weak': return `${ICON.weak}${e.n}`; case 'aoeWeak': return `${ICON.aoe}${ICON.weak}${e.n}`;
      case 'vuln': return `${ICON.vuln}${e.n}`; case 'daze': return `${ICON.daze}${e.n}`; case 'hexAll': return `${ICON.hex}${e.n}`; case 'sleep': return '💤';
      case 'summonNext': return '➕ Beschwörung'; case 'channel': return '➕ Orbs'; case 'leave': return '🏃 flieht'; case 'loseGold': return `−${e.n}💰`;
      case 'hits': return `${ICON.dmg}${e.n.join('+')}`; case 'confused': return `🌀Kosten ${e.n}`; case 'healAll': return `💚+${e.n} alle`; case 'strAll': return `${ICON.str}+${e.n} alle`;
      case 'blockAll': return `${ICON.block}${e.n} alle`; case 'blockTo': return `${ICON.block}${e.n}→`; case 'reviveGrem': case 'reviveOrbs': return '♻ belebt';
      case 'aoeVuln': return `${ICON.aoe}${ICON.vuln}${e.n}`; case 'aoeDaze': return `${ICON.aoe}${ICON.daze}${e.n}`; case 'aoeSlimed': return `${ICON.aoe}🟢${e.n}`; case 'aoeBurn': return `${ICON.aoe}🔥${e.n}`;
      case 'bufferPP': case 'bufferMaster': return `🔷+${e.n}`; case 'orbsPP': return '➕ Orbs'; case 'summonAll': return '➕ Beschwörung'; case 'summonRows': case 'fillRows': case 'summonLeft': return '➕ Beschwörung'; case 'blockPP': return `${ICON.block}${e.n} je Spieler`; case 'cleanseSelf': return '✖ Schwäche/Verwundbar'; case 'doubleBarrier': return '🔥×2';
      case 'enrage': return '😡 Wut'; case 'wrath': return '🔥 Wrath'; case 'drain': return '🛡=Schaden'; case 'die': return '✖ vergeht';
    }
    return e.k;
  }).join(' ');
}
function enemyLabel(id) { const d = EN[id]; return (d.boss ? 'Boss ' : d.elite ? 'Elite ' : 'Gegner ') + id.replace('_', '-'); }
function enemyPassives(id) {
  const p = EN[id].pas || {}; const L = [];
  if (p.curl) L.push(`Beim 1. Treffer: +${p.curl}${ICON.block}`); if (p.angry) L.push('Bei Angriffstreffer: +1💪'); if (p.spore) L.push('Beim Tod: Vulnerable an Spieler seiner Reihe');
  if (p.last) L.push('Handelt zuletzt'); if (p.hexBurn) L.push('Zugende: 1 LP Verlust je Curse in der Hand'); if (p.indignation) L.push('Im Wrath: jede Runde +1 Vulnerable');
  return L;
}

/* ---------- Relikte, Tränke, Effekte außerhalb des Kampfes ---------- */
const OOC_TEXT = {
  restoreMaxHp: () => 'max. LP wiederherstellen', removeCurses: () => 'alle Curses entfernen', mazalethOffer: e => `${e.n} Zufallskarten entfernen (Relikt je verbesserte)`, mazalethEmpower: e => `${e.n} Zufallskarten verbessern (sonst +3 Gold)`,
  bonfire: () => 'Karte opfern', redMask: e => `+${e.n} Gold, falls jemand die Rote Maske hat`, sellRelic: () => 'Relikt gegen seinen Preis abgeben', portal: () => 'Sprung zu beliebigem Raum weiter oben',
  gold: e => `+${e.n} Gold`, loseGold: e => `−${e.n} Gold`, loseAllGold: () => 'Alles Gold verlieren', goldAll: e => `Alle +${e.n} Gold`, chanceGold: e => `vielleicht +${e.n} Gold`,
  maxHp: e => e.n > 0 ? `+${e.n} max. LP` : `${e.n} max. LP`, loseHp: e => `−${e.n} LP`, loseHpQueue: () => '−1 LP (+1 je Spieler vor dir)', heal: e => e.n >= 99 ? 'Voll heilen' : `+${e.n} LP`,
  potion: e => `${e.n} ${e.n === 1 ? 'Trank' : 'Tränke'}`, potionOne: () => 'ein Spieler +1 Trank', relic: e => `${e.n} Relikt`, relicOne: () => 'ein Spieler +1 Relikt', chooseRelic: e => `1 von ${e.n} Relikten wählen`,
  curse: e => `${e.n} Curse`, cardReward: e => `Kartenbelohnung${e.look ? ` (aus ${e.look})` : ''}${e.upgrade ? ' (verbessert)' : ''}`, rareReward: e => `Seltene Karte${e.look ? ` (aus ${e.look})` : ''}`,
  colorlessReward: e => `${e.n > 1 ? e.n + ' farblose Karten' : 'Farblose Karte'}${e.upgrade ? ' (verbessert)' : ''}`, rareColorless: () => 'Seltene farblose Karte', randomRare: () => 'Zufällige seltene Karte', randomColorless: e => `${e.n} zufällige farblose Karte(n)`,
  randomRewardCards: e => `${e.n} zufällige Belohnungskarten`, upgradeAny: e => `${e.n} Karte verbessern`, upgradeRandom: e => `${e.n} zufällige Karte(n) verbessern`,
  upgradeStarter: e => `Starter verbessern (${e.str ? e.str + '× Angriff' : ''}${e.def ? ' + Verteidigung' : ''})`, upgradeType: () => 'Starter-Karte + eine weitere verbessern',
  removeCard: e => `${e.n} ${e.n === 1 ? 'Karte' : 'Karten'} entfernen`, removeType: () => 'Fertigkeit entfernen', removeStarter: () => 'Starter-Angriff entfernen', removeStarterDef: e => `${e.n} Starter-Verteidigungen entfernen`,
  transform: e => `${e.n} ${e.n === 1 ? 'Karte' : 'Karten'} verwandeln${e.upgrade ? ' + verbessern' : ''}`, rollEach: () => 'Würfeln (Ergebnis zählt)', partyDie: () => 'Gruppenwurf', fight: () => 'Kampf!',
};
function oocText(e) { return OOC_TEXT[e.k] ? OOC_TEXT[e.k](e) : descEff(e); }
const PAS_R = { restHeal: n => `Rast heilt +${n}`, strikeBonus: n => `Starter-Angriffe +${n} Schaden`, powerBlock: n => `Kraft gespielt: +${n} Block`, shopRestock: () => 'Händler: Ware nachlegen', keepEnergy: () => 'Übrige Energie bleibt (max. 6)', eventGold: n => `Bei „?“: +${n} Gold`, curseStr: () => 'Curse gezogen: +1 Strength (Zug)', noCurses: () => 'Keine Curses', flyPath: n => `${n}× Pfad ignorieren`, autoUpgrade: v => `Neue ${TYPE_LABEL[v]} wird verbessert (3×)`, potionSlots: n => `+${n} Trankplätze`, noGold: () => 'Kein Gold mehr', zeroAttackBonus: () => '0-Kosten-Angriffe +1 Schaden', noRest: () => 'Kein Ausruhen', noSmith: () => 'Kein Schmieden', noPotions: () => 'Keine Tränke' };
function relicText(id) {
  const R = RELICS[id]; if (!R) return id; const L = [];
  if (R.start) L.push('Kampfbeginn: ' + R.start.map(descEff2).join(', '));
  if (R.bossStart) L.push('Bosskampf-Beginn: ' + R.bossStart.map(descEff2).join(', '));
  if (R.turn) L.push('Zugbeginn: ' + R.turn.map(descEff2).join(', '));
  if (R.endTurn) L.push('Zugende: ' + R.endTurn.map(descEff2).join(', '));
  if (R.endCombat) L.push('Kampfende: ' + R.endCombat.map(descEff2).join(', '));
  if (R.die) L.push(Object.entries(R.die).map(([d, a]) => `🎲${d}: ` + a.map(descEff2).join(', ')).join(' · '));
  if (R.once) L.push('1× pro Kampf' + (R.once.cost ? ` (${R.once.cost}⚡)` : '') + ': ' + R.once.a.map(descEff2).join(', '));
  if (R.room) L.push('1× pro Raum: ' + { reroll: 'Würfel neu werfen', dieUp: 'Würfel +1', dieDown: 'Würfel −1' }[R.room]);
  if (R.rest) L.push('Rast: zusätzlich ' + (R.rest === 'remove' ? 'Karte entfernen' : 'Karte verwandeln'));
  if (R.obtain) L.push('Sofort: ' + R.obtain.map(oocText).join(', '));
  if (R.pas) for (const k in R.pas) if (PAS_R[k]) L.push(PAS_R[k](R.pas[k]));
  return (R.boss ? 'Boss-Relikt · ' : '') + L.join(' · ') + (R.approx ? ' (vereinfacht)' : '');
}
function potionText(id) { const P = POTIONS[id]; if (!P) return id; if (P.fairy) return `Fällst du auf 0 LP: stattdessen ${P.fairy} LP`; return (P.a || []).map(descEff2).join(', ') + (P.outOfCombat ? ' (auch außerhalb des Kampfes)' : '') + (P.approx ? ' (vereinfacht)' : ''); }
const EFF2 = { panicBlock: e => `${e.n} ${ICON.block}`, swapRow: () => 'Reihe mit einem Mitspieler tauschen (optional)', strAny: e => `+${e.n} 💪 an einen Spieler`, heal: e => `+${e.n} LP`, gold: e => `+${e.n} Gold`, tempStr: e => `+${e.n} 💪 bis Zugende`, tempStrAttack: e => `+${e.n} 💪 für einen Angriff`, str: e => `+${e.n} 💪`, blockAll: e => `${e.n} 🛡 an alle (solo 3)`, capLoss: () => 'Diese Runde max. 1 LP Verlust', nextAttackTwice: () => 'Nächster Angriff doppelt', nextSkillTwice: () => 'Nächste Fertigkeit doppelt', nextAttackFreeSelf: () => 'Nächster Angriff kostet 0', nextFree: () => 'Nächste Karte kostet 0', nextCostOne: () => 'Nächste Karte kostet 1', keepBlock: () => 'Block bleibt', retainAll: () => 'Alle Karten behalten', cubes: e => `${e.n} Würfel → je 1 ⚡`, selfDaze: e => `${e.n} Benommen`, loseHp: e => `−${e.n} LP`, maxHp: e => `+${e.n} max. LP`, cleanse: () => 'Weak/Vulnerable entfernen', drawPerExhaust: () => 'Ziehe je geexhausteter Karte', drawTo: e => `Ziehe bis ${e.n} Handkarten`, allDraw: e => `Alle ziehen ${e.n} (solo ${e.n * 2})`, blockPerAttackInHand: e => `${e.n} 🛡 je Angriff in der Hand`, dmgGold: e => `${e.n} ⚔ (+5 ab 7 Gold)`, dmgGoldAll: () => 'Schaden = dein Gold', aoeRow: e => `${e.n} ⚔ an eine Reihe`, byDie: () => 'Je nach Würfel: 4 ⚔ / ziehe 3 / +2 ⚡', setDie: () => 'Würfel frei festlegen', discardN: e => `${e.n} Karten abwerfen`, exhaustHandOpt: e => `Bis zu ${e.n} Handkarten exhausten` + (e.then ? ' → ' + e.then.map(descEff2).join(', ') : ''), exhaustStatusDraw: () => 'Status/Curses exhausten, je 1 ziehen', exhaustToHand: () => 'Verbannte Karte zurück (kostet 0)', discardToHand: () => 'Abgelegte Karte zurück (kostet 0)', scry: e => `Scry ${e.n}`, playTop: e => `Spiele die obersten ${e.n} gratis`, transformHand: () => 'Handkarte verwandeln', potion: e => `${e.n} ${e.n === 1 ? 'Trank' : 'Tränke'}`, discardPotion: () => 'Trank abwerfen', hpFloor: e => `LP unter ${e.n} → ${e.n}`, hits: e => `${e.n.join('+')} ⚔` };
function descEff2(e) { return EFF2[e.k] ? EFF2[e.k](e) : descEff(e); }

Object.assign(EFF2, {
  exhaustPick: e => `Exhauste ${e.n} Handkarte${e.n > 1 ? 'n' : ''}`, selfToTop: () => 'Diese Karte oben auf den Nachziehstapel',
  discToTop: () => 'Lege eine Karte aus dem Ablagestapel oben auf den Nachziehstapel', dmgBlock: () => `${ICON.dmg} = dein Block`,
  dmgPerStrike: e => `${e.n} ${ICON.dmg}, +${e.per || 1} je anderer „Schlag“-Karte in der Hand`,
  flameBarrier: e => `${e.n} Schaden an jeden Gegner deiner Reihe je angekündigtem Angriff`, noDraw: () => 'Diesen Zug keine weiteren Karten ziehen',
  strAnyDie: e => `+${e.n} 💪 an einen Spieler, wenn der Würfel 1–${e.max} zeigt`, aoeX: e => `X${e.n ? '+' + e.n : ''}× 1 ${ICON.dmg} an alle in deiner Reihe`,
  dazeDraw: e => `${e.n} ${ICON.daze} in deinen Nachziehstapel`, selfDaze: e => `${e.n} ${ICON.daze} in deinen Ablagestapel`, aoeVuln: e => `${e.n} ${ICON.vuln} an alle in deiner Reihe`,
  fiendFire: e => `Exhauste deine Hand; je Karte ${e.n} ${ICON.dmg}`, exhume: () => 'Nimm eine Karte aus dem Exhaust-Stapel auf die Hand',
  doubleStr: () => 'Verdopple deine 💪 (max. 8)', doubleBlock: () => 'Verdopple deinen Block (max. 20)',
  secondWind: e => `Exhauste alle Nicht-Angriffe der Hand; je Karte ${e.n} ${ICON.block}`, playTopExhaust: () => 'Ziehe 1 und spiele sie gratis; danach geexhaustet (außer Kraft)',
  choose: e => e.opts.map(o => o.map(descEff).join(' + ')).join(' – oder – '), loseHp: e => `Verliere ${e.n} LP`,
  handToTop: () => 'Lege eine Handkarte oben auf den Nachziehstapel', blockPerAttackInHand: e => `${e.n} ${ICON.block} je Angriff in der Hand`,
  dmgPerExhaust: e => `${e.n} ${ICON.dmg} je Karte im Exhaust-Stapel`, nextAttackTwice: () => 'Dein nächster Angriff diesen Zug wirkt doppelt',
});
Object.assign(PW_TEXT, {
  onExhaustBlock: n => `Exhaustest du eine Karte: +${n} ${ICON.block}`, onExhaustDraw: n => `Exhaustest du eine Karte: ziehe ${n}`,
  onExhaustRow: n => `Exhaustest du eine Karte: ${n} Schaden an eine Reihe`, onStatusDraw: n => `Ziehst du einen Status: ziehe ${n}`,
  onStatusRow: n => `Ziehst du Status oder Curse: ${n} Schaden an eine Reihe`, endBlock: n => `Zugende: +${n} ${ICON.block}`,
  endRow: n => `Zugende: ${n} Schaden an eine Reihe (vereinfacht: automatisch)`, barricade: () => 'Block verfällt nicht (max. 20)',
  startStr: n => `Zugbeginn: +${n} 💪`, onBlockDmg: n => `Erhältst du Block: ${n} Schaden an einen Gegner deiner Reihe`,
  corruption: () => 'Fertigkeiten kosten 0 und werden geexhaustet',
});
