/* =====================================================================
   EIGENE, NEUTRALE BESCHREIBUNGEN DER MECHANIKEN (für Platzhalter)
   ===================================================================== */
'use strict';
const TYPE_LABEL = { A: 'Angriff', S: 'Fertigkeit', P: 'Kraft', L: 'Schleim', X: 'Status', T: 'Ticket' };
const ICON = { dmg: '⚔', block: '🛡', str: '💪', weak: '⤵', vuln: '💔', aoe: '💥', daze: '🌀', hex: '🕯', energy: '⚡' };
function n2(n) { return Array.isArray(n) ? n.join('+') : n; }
function descEff(e) {
  const c = e.if === 'retainInHand' ? ' (wenn Behalten-Karte in der Hand)' : e.if === 'tackleInHand' ? ' (wenn Rempler in der Hand)' : '';
  switch (e.k) {
    case 'dmg': return `${e.n} ${ICON.dmg}` + c;
    case 'hits': return `${n2(e.n)} ${ICON.dmg} (Treffer)` + c;
    case 'aoe': return `${e.n} ${ICON.dmg} an alle in deiner Reihe` + c;
    case 'block': return `${e.n} ${ICON.block}` + c;
    case 'blockAny': return `${e.n} ${ICON.block} an einen Spieler`;
    case 'draw': return `Ziehe ${e.n}`;
    case 'energy': return `+${e.n} ${ICON.energy}`;
    case 'weak': return `${e.n} Schwäche ${ICON.weak}` + c;
    case 'vuln': return `${e.n} Verwundbar ${ICON.vuln}` + c;
    case 'aoeWeak': return `Schwäche ${ICON.weak} an alle in deiner Reihe`;
    case 'grow': return e.n > 1 ? `${e.n}× Wachsen` : 'Wachsen';
    case 'growUpTo': return `Bis zu ${e.n} verschiedene Schleime wachsen`;
    case 'growCmd': return 'Ein Schleim wächst, dann Befehl an ihn';
    case 'cmd': return 'Befehl';
    case 'cmdUpTo': return `Befehl an bis zu ${e.n} verschiedene Schleime`;
    case 'cmdAll': return 'Befehl an alle Schleime';
    case 'cmdX': return `Befehl an X${e.n ? '+' + e.n : ''} verschiedene Schleime`;
    case 'cmdOneX': return 'Befehl X-mal an einen Schleim (X = Behalten-Karten in der Hand)';
    case 'slimeStr': return `Ein Schleim erhält +${e.n} ${ICON.str}`;
    case 'slimeStrTempCmd': return `Ein Schleim erhält +${e.n} ${ICON.str} bis Zugende, dann Befehl`;
    case 'dmgPerSlime': return `${e.n} ${ICON.dmg} je Schleim im Spiel`;
    case 'blockPerSlime': return `+${e.n} ${ICON.block} je Schleim im Spiel`;
    case 'blockX': return `${ICON.block} = höchste Schleim-Stufe +${e.n}`;
    case 'exhaustHand': return `Verbanne eine Handkarte; kostet sie 2+: ${e.hi.map(descEff).join(', ')}`;
    case 'nextAttackFree': return 'Der nächste Angriff (alle Spieler) kostet 0';
    case 'discountNext': return e.n >= 9 ? 'Nächste Kraft/Schleimkarte kostet 0' : 'Nächste Kraft/Schleimkarte kostet 1 weniger';
    case 'slimeTap': return 'Wähle einen Schleim: ziehe Karten und erhalte ⚡ in Höhe seiner Stufe';
    case 'overexert': return `Ziehe ${e.n}, dann spiele eine Handkarte gratis (Angriffe doppelt)`;
    case 'replicate': return 'Spiele einen Schleim aus dem Nachziehstapel gratis' + (e.n ? ' und lass ihn wachsen' : '');
  }
  return e.k;
}
const PW_TEXT = {
  tackleBonus: n => `Rempler: +${n} ${ICON.dmg} je Treffer`, onTackleBlock: n => `Nach jedem Rempler: +${n} ${ICON.block}`,
  crush: n => `Nächster Zugbeginn: ${n} Schaden, dann ablegen`, playbook: n => `1× pro Zug nach einem Rempler: ziehe ${n}, +1 ${ICON.energy}`,
  doubleAttack: () => '1× pro Zug: der nächste Angriff wirkt doppelt', startCmd: () => 'Zugbeginn: Befehl', startGrow: () => 'Zugbeginn: Wachsen',
  retainCmdBuddy: () => 'Spielst du eine Behalten-Karte: Befehl an deinen Begleiter',
};
const PAS_TEXT = { endTurnCmd: 'Zugende: Befehl an diesen Schleim', onGrowCmd: 'Wächst ein Schleim: Befehl an diesen', onSpend2Cmd: 'Gibst du 2+ ⚡ für eine Karte aus: Befehl an diesen', onStrCmd: '1× pro Zug: bekommt er 💪 → Befehl an ihn' };
function cardTitle(id) { const d = CARDS[id]; if (!d) return id; if (id === 'X_DAZE') return 'Benommen'; if (id === 'X_HEX') return 'Fluch'; return `${TYPE_LABEL[d.t] || ''} ${id.replace('_', '-')}${id.endsWith('+') ? '' : ''}`; }
function cardLines(id) {
  const d = CARDS[id]; if (!d) return [];
  const L = [];
  if (d.ticket) return ['Zeigt beim Aufdecken eine seltene Karte'];
  if (id === 'X_DAZE') return ['Unspielbar', 'Flüchtig'];
  if (id === 'X_HEX') return ['Unspielbar', 'Zugende (Boss im Kampf): 1 LP Verlust'];
  if (d.tackle) L.push('〔Rempler〕');
  if (d.retain) L.push('Behalten');
  if (d.t === 'L') { d.lv.forEach((l, i) => L.push(`St.${i + 1}: ${l.map(descEff).join(', ')}`)); if (d.onPlay) L.push('Beim Ausspielen: ' + d.onPlay.map(descEff).join(', ')); if (d.pas) for (const k in d.pas) L.push(PAS_TEXT[k] || k); }
  else if (d.t === 'P') { for (const k in d.pw) L.push(PW_TEXT[k] ? PW_TEXT[k](d.pw[k]) : k); }
  else (d.e || []).forEach(e => L.push(descEff(e)));
  if (d.freeIfSpent2) L.push('Kostet 0, wenn du diesen Zug 2+ ⚡ für eine andere Karte ausgegeben hast');
  if (d.retainDiscount) L.push('−1 Kosten je Behalten-Karte in der Hand');
  if (d.tackleDiscount) L.push('−1 Kosten je anderem Rempler in der Hand');
  if (d.exhaust) L.push('Verbannen');
  return L;
}
function intentText(effs) {
  return effs.map(e => {
    switch (e.k) {
      case 'dmg': return `${ICON.dmg}${e.n}`; case 'aoe': return `${ICON.aoe}${e.n}`; case 'aoeHits': return `${ICON.aoe}${e.n.join('+')}`;
      case 'block': return `${ICON.block}${e.n}`; case 'str': return `${ICON.str}+${e.n}`; case 'weak': return `${ICON.weak}${e.n}`; case 'aoeWeak': return `${ICON.aoe}${ICON.weak}${e.n}`;
      case 'vuln': return `${ICON.vuln}${e.n}`; case 'daze': return `${ICON.daze}${e.n}`; case 'hexAll': return `${ICON.hex}${e.n}`; case 'sleep': return '💤';
      case 'summonNext': return '➕ Beschwörung'; case 'channel': return '➕ Kugeln'; case 'leave': return '🏃 flieht'; case 'loseGold': return `−${e.n}💰`;
      case 'enrage': return '😡 Wut'; case 'wrath': return '🔥 Zorn'; case 'drain': return '🛡=Schaden'; case 'die': return '✖ vergeht';
    }
    return e.k;
  }).join(' ');
}
function enemyLabel(id) { const d = EN[id]; return (d.boss ? 'Boss ' : d.elite ? 'Elite ' : 'Gegner ') + id.replace('_', '-'); }
function enemyPassives(id) {
  const p = EN[id].pas || {}; const L = [];
  if (p.curl) L.push(`Beim 1. Treffer: +${p.curl}${ICON.block}`); if (p.angry) L.push('Bei Angriffstreffer: +1💪'); if (p.spore) L.push('Beim Tod: Verwundbar an Spieler seiner Reihe');
  if (p.last) L.push('Handelt zuletzt'); if (p.hexBurn) L.push('Zugende: 1 LP Verlust je Fluch in der Hand'); if (p.indignation) L.push('Im Zorn: jede Runde +1 Verwundbar');
  return L;
}
