/* Deutsche Beschreibungen für die Effekte und Kräfte der Helden-Module (nach den Helden laden) */
'use strict';
(function () {
  const I = ICON, L = l => (l || []).map(descEff).join(', ');
  const ORB = { L: 'Blitz', F: 'Frost', D: 'Dunkel' }, ST = { calm: 'Ruhe', wrath: 'Zorn', neutral: 'Neutral' };
  const COND = { shiv: 'mit Wurfmesser auf der Hand', discarded: 'wenn du diesen Zug abgeworfen hast', wrath: 'im Zorn', retained: 'wenn letzten Zug behalten', orbs3: 'bei 3+ Kugeln', poisoned: 'wenn das Ziel vergiftet ist', fullHp: 'wenn das Ziel volle LP hat' };
  Object.assign(EFF2, {
    shiv: e => `${e.n} Wurfmesser auf die Hand`, poison: e => `${e.n} ☠ Gift`, aoePoison: e => `${e.n} ☠ Gift an alle in deiner Reihe`,
    energyIf: e => `+${e.n} ${I.energy} ${COND[e.cond] || ''}`, blockIf: e => `+${e.n} ${I.block} ${COND[e.cond] || ''}`,
    dmgT: e => e.cond === 'choke' ? `${e.n} ${I.dmg}, +${e.plus} je ${I.weak} und ☠ auf dem Ziel` : `${e.n} ${I.dmg}, +${e.plus} ${COND[e.cond] || ''}`,
    aoeHits: e => `${n2(e.n)} ${I.dmg} an alle in deiner Reihe`, hitsX: e => `${e.n} ${I.dmg} × (X${e.plus ? '+' + e.plus : ''})`,
    discardAnyFor: e => `Beliebig viele Karten abwerfen; je Karte: ${L(e.per)}${e.bonus ? ` (+${e.bonus}×)` : ''}`,
    gamble: () => 'Hand abwerfen, gleich viele ziehen', poisonMult: e => `☠ Gift eines Gegners ×${e.n}`, exhaustSelf: () => 'diese Karte verbannen',
    escapePlan: e => `Ziehe 1; ist es eine Fertigkeit: +${e.n} ${I.block}`, finisher: e => `${e.n} ${I.dmg} je anderem Angriff dieses Zugs`,
    flechettes: e => `1 ${I.dmg} je Fertigkeit in der Hand${e.n ? ' +' + e.n : ''}`, drawAny: e => `Ein Spieler zieht ${e.n}`, energyAny: e => `+${e.n} ${I.energy} an einen Spieler`,
    bulletTime: () => 'Handkarten kosten diesen Zug 0; keine weiteren Karten ziehen', unload: e => `Alle Wurfmesser sofort einsetzen, je +${e.n} ${I.dmg}`,
    malaise: e => `X${e.n ? '+' + e.n : ''}× ${I.weak} und ☠ auf einen Gegner`, corpse: e => `Anheften: stirbt das Ziel, ${e.n} ${I.dmg} an seine Reihe`,
    doppel: () => 'Kopie des letzten Angriffs/der letzten Fertigkeit dieses Zugs mit Kosten X spielen',
    channel: e => `${e.n > 1 ? e.n + '× ' : ''}${ORB[e.o]}-Kugel kanalisieren`, evoke: e => `Erste Kugel ${e.n}× auslösen`, multicast: e => `Erste Kugel X${e.n ? '+' + e.n : ''}× auslösen`,
    barrage: e => `1 ${I.dmg} je Kugel${e.n ? ' +' + e.n : ''}`, drawPerOrbType: () => 'Ziehe 1 je Kugelart', cardToHandFrom: e => e.why || 'Karte auf die Hand',
    blockXp: e => `X${e.n ? '+' + e.n : ''} ${I.block}`, scrape: () => 'Oberste Ablagekarte mit Kosten 0 zurück auf die Hand', removeOrbs: () => 'Alle Kugeln entfernen',
    dieSplit: e => `Würfel 1–3: ${L(e.lo)} · 4–6: ${L(e.hi)}`, dieSplitW: e => `Würfel 1–3: ${L(e.lo)} · 4–6: ${L(e.hi)}`,
    claw: e => `Roter Würfel +1; X ${I.dmg} (X = rote Würfel diesen Kampf${e.n ? ' +' + e.n : ''})`, steam: e => `+${e.n} ${I.block}, wenn oberste Ablagekarte 0 kostet`,
    ftl: e => `Ziehe ${e.n}, wenn es deine erste Karte diesen Zug ist`, melt: () => 'Block des Ziels entfernen', recycle: () => 'Karte verbannen, Energie = ihre Kosten (X: Energie verdoppeln)',
    chaos: () => 'Kugel nach Würfel: 1–2 Blitz, 3–4 Frost, 5–6 Dunkel', recursion: () => 'Erste Kugel auslösen und gleiche Art neu kanalisieren',
    tempest: e => `X${e.n ? '+' + e.n : ''} Blitz-Kugeln`, stack: e => `${I.block} = Anzahl Kugeln${e.n ? ' +' + e.n : ''} an einen Spieler`,
    retainPick: e => `Bis zu ${e.n} Karte(n) behalten`, blizzard: e => `${e.n} ${I.dmg} je Frost-Kugel an alle in deiner Reihe`,
    doubleEnergy: () => `${I.energy} verdoppeln (max. 6)`, cleanseAny: () => `${I.weak}/${I.vuln} eines Spielers entfernen`, cleanseAll: () => `${I.weak}/${I.vuln} aller Spieler entfernen`,
    aoePerOrb: e => `${e.n} ${I.dmg} je ${ORB[e.o]}-Kugel an alle in deiner Reihe`, allForOne: () => 'Alle 0-Kosten-Karten aus der Ablage auf die Hand',
    fission: e => `Alle Kugeln ${e.n ? 'auslösen' : 'entfernen'}; je Kugel +1 ${I.energy} und ziehe 1`, shuffleDraw: () => 'Nachziehstapel mischen',
    stance: e => `Haltung: ${ST[e.s]}`, miracle: e => `${e.n} Wunder`, miracleX: e => `X${e.n ? '+' + e.n : ''} Wunder`,
    dmgPerMiracle: e => `${e.n ? e.n + ' ' + I.dmg + ', ' : ''}+${e.per} ${I.dmg} je Wunder`, blockPerMiracle: e => `${e.n} ${I.block} je Wunder`,
    flurry: e => `${e.n} ${I.dmg}; Haltung gewechselt: +${e.extra}× 1 ${I.dmg}`, wallop: e => `${e.n} ${I.dmg}; Block = nicht geblockter Schaden`,
    ifStance: e => `In ${ST[e.s]}: ${L(e.then)}${e.else ? ' · sonst: ' + L(e.else) : ''}`, copyOther: () => 'Kopie des letzten Angriffs eines Mitspielers',
    sands: e => `${e.n} ${I.dmg}, +${e.per} je anderer Behalten-Karte in der Hand`, blockIfRetained: e => `+${e.n} ${I.block}, wenn letzten Zug behalten`,
    dmgIfRetained: e => `+${e.n} ${I.dmg}, wenn letzten Zug behalten`, noMorePlays: () => 'Danach keine weiteren Karten diesen Zug', dmgAsk: e => `${e.n} ${I.dmg} (beliebiges Ziel)`,
    tempStrX: () => `+X 💪 bis Zugende`, judgment: e => `Gegner mit ≤${e.n} LP sofort besiegen`, blasphemy: () => 'Nächster Angriff 3×; Nachziehstapel verbannen',
    blockPerHand: e => `${e.n} ${I.block} je Handkarte`, vault: () => `Alle Karten ohne Behalten abwerfen, ziehe 5, +3 ${I.energy}`,
    omni: () => 'Angriff/Fertigkeit aus dem Nachziehstapel 2× gratis spielen, dann verbannen', blade: e => `X+${e.n} Würfel: deine Start-Schläge +1 ${I.dmg} je Würfel`,
    advance: e => `Hitze +${e.n}`, retract: e => `Hitze −${e.n}`, advanceX: e => `Hitze +X${e.n ? '+' + e.n : ''}`, flame: e => `+${e.n} Geisterflamme`,
    heatDmg: e => `${e.n} ${I.dmg}; ab Hitze ${e.min}: +${e.plus}`, aoeHeat: e => `${e.n} ${I.dmg} an alle; ab Hitze ${e.min}: +${e.plus}`,
    ifHeat: e => `Ab Hitze ${e.min}: ${L(e.then)}${e.else ? ' · sonst: ' + L(e.else) : ''}`, ifExh2: e => `Bei 2+ verbannten Karten: ${L(e.then)}`,
    flameBonus: e => `Nächste Geisterflamme diesen Zug +${e.n} ${I.dmg}`, ifUsedFlame: e => `Geisterflamme diesen Zug genutzt: ${L(e.then)}`,
    aoePerExh: e => `${e.n} ${I.dmg} an alle, +1 je verbannter Karte`, exhNext: () => 'Nächste Karte diesen Zug wird verbannt', blockHeat: () => `${I.block} = Hitze`,
    aoeHeatX: () => '', divider: e => `1 ${I.dmg} × Hitze${e.n ? '+' + e.n : ''}`, echoLast: () => 'Kopie des letzten Angriffs dieses Zugs spielen',
    flameAll: e => `Alle Geisterflammen einsetzen${e.row ? ' (an ganze Reihe)' : ''}${e.refund ? '; danach wieder erhalten' : ''}`,
    strPerExhAttack: e => `+${e.n} 💪 je verbanntem Angriff`, exhaustHandAll: () => 'Ganze Hand verbannen', exhToTop: e => `Bis zu ${e.n} verbannte Karten oben auf den Nachziehstapel`,
    ifMode: e => `${e.m === 'atk' ? 'Angriffsmodus' : 'Verteidigungsmodus'}: ${L(e.then)}${e.else ? ' · sonst: ' + L(e.else) : ''}`,
    vigor: e => `+${e.n} 🔥 Schwung`, vigorSpend: e => `+${e.n} 🔥 sofort ausgegeben`, mayShift: () => 'Modus wechseln (optional)', gainGem: e => `${e.n} Edelstein einsetzen`,
    blockPerPower: e => `${e.n} ${I.block} je Kraft im Spiel`, blockIfGem: e => `+${e.n} ${I.block} mit weiterer Edelstein-Karte in der Hand`,
    blockPerGemInHand: e => `${e.n} ${I.block} je anderer Edelstein-Karte in der Hand`, dmgIfGem: e => `${e.n} ${I.dmg} mit weiterer Edelstein-Karte in der Hand`,
    dmgPerGemInHand: e => `${e.n} ${I.dmg}, +${e.per} je Edelstein-Karte in der Hand`, dmgPerPower: e => `${e.n} ${I.dmg}, +${e.per} je Kraft im Spiel`,
    dmgBlockBack: e => `${e.n} ${I.dmg}; Angriffsmodus: Block = Schaden`, aoeBlock: () => `${I.dmg} = dein Block an alle in deiner Reihe`,
    aoeXv: e => `X${e.n ? '+' + e.n : ''} ${I.dmg} an alle (Angriff)`, blockAnyX: e => `X${e.n ? '+' + e.n : ''} ${I.block} an einen Spieler (Fertigkeit)`,
    vigorIfBlock: e => `+1 🔥, wenn dein Block ≥ ${e.n}`, freeGems: e => `Nächste ${e.n} Edelstein-Karte(n) kosten 0`, freePowerPlay: () => 'Kraft aus Hand/Ablage gratis spielen',
    vigorIfSpent: e => `+${e.n} 🔥, wenn diesen Zug Schwung ausgegeben`, unspend: () => 'Ausgegebenen Schwung zurückholen', bodyCrash: () => `Ganzen Block abgeben: 2× X ${I.dmg}`,
    lockMode: () => 'Kein Moduswechsel mehr in diesem Kampf', vigorPerPower: e => `+${e.n} 🔥 je Kraft im Spiel`, gemIfFirst: () => 'Edelstein, wenn erste Karte dieses Zugs', freePowerNext: () => 'Nächste Kraft diesen Zug kostet 0',
    load: e => e.n >= 9 ? 'Beliebig viele Karten laden' : `${e.upTo ? 'Bis zu ' : ''}${e.n} Karte(n) in die Kammer laden`, dmgDO: e => `${e.n} ${I.dmg}; Volltreffer: ${e.mode === 'block' ? 'Block = Schaden' : e.mode === 'draw' ? 'ziehe so viele wie Schaden' : `bei ${I.vuln} 4-fach statt doppelt`}`,
    rapidNext: () => 'Nächster Angriff diesen Zug: Schnellfeuer', deadOn: e => `Volltreffer: ${L(e.then)}`, aoeCurse: e => `${e.n} ${I.dmg} an alle; +1 mit Fluch in der Kammer`,
    mayLoadSelf: () => 'Aus der Hand gespielt: darf geladen werden', fireChamber: () => 'Kammer-Karte gratis spielen', blockIfCurseCh: e => `+${e.n} ${I.block} mit Fluch in der Kammer`,
    grudge: e => `${e.n} ${I.dmg}, +2 je ${I.weak}/${I.vuln} auf dem Ziel`, dmgX: e => `X${e.n ? '+' + e.n : ''} ${I.dmg}`, dmgPerCurse: e => `${e.n} ${I.dmg}, +${e.per} je Fluch in Hand/Kammer`,
    discardChamber: () => 'Kammer-Karte abwerfen', loadFromDisc: () => 'Karte aus dem Ablagestapel laden', fireAll: () => 'Alle Kammer-Karten gratis spielen',
    cheat: e => `${e.n} Würfel-Relikt(e) auslösen`, discardHand: () => 'Hand abwerfen', roulette: () => 'Würfeleffekt (1–6)', bounty: () => 'Steckbrief: stirbt das Ziel, +1 💪',
  });
  Object.assign(PW_TEXT, {
    debuffBlock: n => `1× pro Zug: Marker auf Gegner → +${n} ${I.block}`, endRetain: n => `Zugende: bis zu ${n} Karte(n) behalten`, shivDmg: n => `Wurfmesser +${n} ${I.dmg}`,
    startShiv: n => `Zugbeginn: ${n} Wurfmesser`, startPoison: n => `Zugbeginn: ${n} ☠`, startPoisonAoe: n => `Zugbeginn: ${n} ☠ an alle in deiner Reihe`,
    blockBonus: n => `Block deiner Karten +${n}`, envenom: () => 'Dein Schaden gibt zusätzlich 1 ☠', shuffleRow: n => `Beim Mischen: ${n} Schaden an eine Reihe`,
    startDrawDiscard: () => 'Zugbeginn: ziehe 1, wirf 1 ab', wraith: n => `Max. 1 LP Verlust pro Runde (${n} Runden)`, discardBlock: n => `1× pro Zug beim Abwerfen: +${n} ${I.block}`,
    startEnergy: n => `Zugbeginn: +${n} ${I.energy}`, startDraw: n => `Zugbeginn: ziehe ${n}`, powerDraw: n => `Kraft gespielt: ziehe ${n}`, loop: n => `Zugende: erste Kugel ${n}× zusätzlich`,
    orbSlots: n => `+${n} Kugelplätze`, startLightning: n => `Zugbeginn: ${n} Blitz-Kugel`, evokePlus: n => `Kugel-Auslösung +${n}`, lightPassive: n => `Blitz am Zugende +${n}`,
    orbPassive: n => `Kugeln am Zugende +${n}`, buffer: n => `Verhindert den nächsten LP-Verlust (${n}×)`, echo: () => 'Erster Angriff/Fertigkeit je Zug wirkt doppelt',
    lightRow: () => 'Blitze treffen die ganze Reihe', darkPlus: n => `Dunkel-Kugeln +${n} beim Auslösen`, wrathDmg: n => `Im Zorn +${n} ${I.dmg}`, foresight: n => `Zugbeginn: Vorschau ${n}`,
    scryBlock: n => `Bei Vorschau: +${n} ${I.block}`, hymn: n => `Zugende: ${n} Schaden an eine Reihe (Zorn doppelt)`, rushdown: n => `Erstes Mal Zorn je Zug: ziehe ${n}`,
    likeWater: n => `Zugende in Ruhe: +${n} ${I.block}`, fortress: n => `Haltungswechsel: +${n} ${I.block}`, study: n => `Zugbeginn in Ruhe: ziehe ${n}`,
    devotion: n => `Zugbeginn: Würfel, 1 Wunder, ziehe 1 (endet nach ${n})`, omega: n => `Zugende: ${n} Schaden an eine Reihe`, startMiracle: n => `Zugbeginn: ${n} Wunder`,
    establish: n => `Behaltene Karten kosten ${n} weniger`, flameBlock: n => `1× pro Zug bei Geisterflamme: +${n} ${I.block}`, startAdvance: n => `Zugbeginn: Hitze +${n}`,
    payFlame: () => `1× pro Zug: 1 ${I.energy} → 1 Geisterflamme`, exhaustFlame: () => '1× pro Zug beim Verbannen: +1 Geisterflamme', advanceBlock: n => `Hitze erhöht: +${n} ${I.block}`,
    startSacrifice: () => `Zugbeginn: 1 Karte verbannen, +1 ${I.block}`, devilsDance: () => `Zugbeginn: +1 ${I.energy}, ziehe 1, Hitze −1`,
    infernal: n => `Zugbeginn: bei Hitze 6 → Hitze 1 und +${n} 💪, sonst Hitze +2`, heatMoveDmg: n => `Hitze ändert sich: ${n} Schaden`, unleash: () => 'Zugende: Schaden = verbannte Karten an eine Reihe',
    crispy: () => '1× pro Zug: Geisterflamme doppelt', orbwalk: () => 'Angriffsmodus: Schwung gibt +2 statt +1', turbo: () => 'Zugende: Angriffsmodus +1 🔥, sonst endet die Kraft',
    chargeUp: n => `Nächster Zugbeginn: +${n} 🔥 (dann weg)`, crystal: () => 'Start-Schläge lösen den Edelstein dieser Karte aus', laser: () => 'Zugende: Schaden = Kräfte im Spiel', laserRow: () => 'Zugende: Schaden = Kräfte im Spiel an eine Reihe',
    futurePlans: () => 'Karten mit Angriffsmodus-Effekt werden behalten', gemBlock: n => `Edelstein-Karte gespielt: +${n} ${I.block}`, startGem: () => 'Zugbeginn: 1 Edelstein',
    construct: () => 'Zugende bei Block ≥ 4: +1 🔥', keepBlock: n => `Bis zu ${n} Block in die nächste Runde`, spiker: n => `Zugende: ${n} Schaden an angreifende Gegner`,
    revenge: () => 'Angriffsmodus: erster Angriff je Zug kostet 0', armored: n => `Verhindert nächsten LP-Verlust, +${n} 🔥`, gemFinder: n => `Zugbeginn: Edelstein-Karten aus den obersten ${n} auf die Hand`,
    stasisEngine: () => 'Zugende: 1 Karte behalten, kostet nächsten Zug 0', constructionForm: () => `Andere Kräfte kosten 0; beim Spielen +1 ${I.block}`, floatingOrbs: () => 'Zugbeginn: Edelstein dieser Karte auslösen',
    forecast: n => `Zugende im Verteidigungsmodus: ziehe ${n} und behalte sie`, chamberSlot: n => `+${n} Kammerplatz`, endLoad: n => `Zugende: ${n} Karte laden`,
    overwhelm: n => `Nach 2 Angriffen im Zug: ziehe ${n} (1×)`, showdown: n => `Schnellfeuer-Angriffe +${n} ${I.dmg}`, determination: () => '1× pro Zug beim Laden eines Fluchs: +1 💪',
    maintenance: () => 'Start-Schläge kosten 0', loneWolf: n => `Volltreffer-Karte geladen: +${n} ${I.block}`, shadowCloak: n => `1× pro Zug: Fluch abwerfen → +${n} ${I.block}`,
    calledShot: () => 'Zugbeginn: eine Kammer-Karte kostet 0', blackWind: () => '1× pro Zug: Kammer-Karte abwerfen, 1 laden', noHolds: n => `Schnellfeuer +${n}`,
    eternalForm: () => 'Zugbeginn: 1 Karte laden, kostet diesen Zug 0', highNoon: n => n > 1 ? 'Start-Schläge und -Abwehr: Schnellfeuer' : 'Start-Schläge: Schnellfeuer',
    snipe: () => `Zugbeginn mit Volltreffer-Angriff in der Kammer: 1 ${I.vuln}`, smokingBarrel: n => `Zugbeginn: Kammer-Karte abwerfen → ziehe ${n}`, combo: n => `1× pro Zug bei Volltreffer: ziehe ${n}, lade 1`,
  });
  const _cl = cardLines;
  cardLines = function (id) {
    const d = CARDS[id] || {}; const L2 = _cl(id).slice();
    if (d.rapid) L2.push(`Schnellfeuer${d.rapid > 1 ? ' ×' + d.rapid : ''}`);
    if (d.rapidIfCurse) L2.push('Schnellfeuer, solange ein Fluch in der Kammer liegt'); if (d.rapidPerCurse) L2.push('Schnellfeuer je Fluch in Hand/Kammer');
    if (d.magnum) L2.push('Schnellfeuer je anderer Handkarte'); if (d.deadOnCost0) L2.push('Volltreffer: kostet 0');
    if (d.socket) L2.push('Sockel (Edelstein)'); if (d.bauble) L2.push('Edelstein wirkt doppelt');
    if (d.lessPerPower) L2.push('Kostet 1 weniger je Kraft im Spiel'); if (d.lessPerExh) L2.push('Kostet 1 weniger je verbannter Karte'); if (d.lessPerHeat) L2.push('Kostet 1 weniger je Hitze');
    if (d.lessPerChamberAttack) L2.push('Kostet 1 weniger je Angriff in der Kammer'); if (d.lessPerCurse) L2.push('Kostet 1 weniger je Fluch in Hand/Kammer');
    if (d.lessPerStarter) L2.push('Kostet 1 weniger je Start-Schlag/-Abwehr in Hand/Kammer'); if (d.lessPerAttackPlayed) L2.push('Kostet 1 weniger je gespieltem Angriff');
    if (d.costIfLostUp != null) L2.push(`Kostet ${d.costIfLostUp}, wenn du in diesem Kampf LP verloren hast`);
    if (d.playIf === 'onlyAttack') L2.unshift('Nur spielbar, wenn sie der einzige Angriff in der Hand ist'); if (d.playIf === 'xPos') L2.unshift('X darf nicht 0 sein');
    if (d.weave) L2.push(`Bei Vorschau abgeworfen: stattdessen spielen (+${d.weave} ${ICON.dmg})`);
    if (d.onLoad) L2.push('Beim Laden: ' + d.onLoad.map(descEff).join(', ')); if (d.onDiscard) L2.push('Durch Effekt abgeworfen: ' + d.onDiscard.map(descEff).join(', '));
    if (d.shiv) return ['1 ' + ICON.dmg + ', zählt als Angriff', 'Wird nach Einsatz entfernt'];
    return L2;
  };
})();
