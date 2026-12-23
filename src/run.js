/* =====================================================================
   LAUF-SYSTEME AUSSERHALB DES KAMPFES
   Gaben des Herzens, Spielplan, Belohnungen, Händler, Schatz, Rast,
   Ereignisse, Boss-Relikte, Ascension (Akt 1)
   Jeder Spieler arbeitet eine Liste offener Aufgaben (p.tasks) ab.
   ===================================================================== */
'use strict';
const SHOP_PRICE = { C: 2, U: 3, R: 6 }; // Händler-Tafel: grau 2, blau 3, gold 6
function cardRarity(id) { const d = CARDS[id] || {}; if (d.rare) return 'R'; const base = Object.keys(CARDS).find(k => CARDS[k].up === id) || id; return (typeof RARITY !== 'undefined' && (RARITY[id] || RARITY[base])) || 'C'; } // Bannerfarbe (aus den Kartenbildern erkannt)
function cardPrice(id) { return SHOP_PRICE[cardRarity(id)]; }
const REMOVE_PRICE = 3, REMOVE_PRICE_A8 = 4;                            // Annahme Basis; A8 laut Regelheft 4
const ASC_TEXT = ['Normal', 'Stärkere Elites', '−1 max. LP', 'Härtere Ereignisse', 'Nur 2 Tränke', 'Start mit Curse', 'Nach Boss nur +4 LP', 'Härtere Begegnungen', 'Entfernen kostet 4', 'Start mit −1 LP', 'Härtere Bosse', 'Härterer Akt 4', 'Noch stärkere Elites', 'Doppelter Akt-3-Boss'];
const ASC_DESC = [
  'Das Grundspiel ohne Zusatzregeln – ideal zum Lernen.',
  'Elite-Kämpfe ziehen aus einem stärkeren Elite-Stapel.',
  'Jeder Held startet mit 1 maximalem Lebenspunkt weniger.',
  'Zusätzliche, gemeinere Ereigniskarten kommen in den Ereignisstapel.',
  'Jeder Held kann nur 2 statt 3 Tränke tragen.',
  'Jeder Held beginnt mit einer Fluchkarte im Deck.',
  'Zu Beginn von Akt 2 und 3 heilt man nur 4 LP statt voll.',
  'Normale Kämpfe ziehen aus einem härteren Begegnungsstapel.',
  'Karte entfernen im Laden kostet 4 statt 3 Gold.',
  'Jeder Held startet mit 1 LP unter seinem Maximum.',
  'Am Ende des Akts wartet eine stärkere Boss-Variante.',
  'Der vierte Akt wird schwerer. (Noch nicht im Spiel.)',
  'Elite-Kämpfe ziehen aus dem härtesten Elite-Stapel.',
  'Am Ende von Akt 3 kommen zwei Bosse. (Noch nicht im Spiel.)'];

function relicIds(p) { return (p.relics || []).map(r => r.id); }
function hasRelic(p, id) { return (p.relics || []).some(r => r.id === id); }
function relicPas(p, key) { return (p.relics || []).reduce((a, r) => { const v = (RELICS[r.id].pas || {})[key]; return v ? (typeof v === 'number' ? a + v : v) : a; }, 0); }
function potionMax(S, p) { return (S.asc >= 4 ? 2 : 3) + relicPas(p, 'potionSlots'); }
function drawFrom(S, key, pool, n) { // gemeinsamer Stapel: oben ziehen; leer → nur neu mischen, was nicht gerade im Spiel ist
  S.piles = S.piles || {}; let pile = S.piles[key];
  const out = [];
  for (let i = 0; i < n; i++) { if (!pile || !pile.length) pile = S.piles[key] = shuffle(S, minusAll(pool, inUse(S, key).concat(out))); if (!pile.length) break; out.push(pile.shift()); }
  return out;
}
function minusAll(pool, used) { const m = {}; used.forEach(x => { m[x] = (m[x] || 0) + 1; }); return pool.filter(x => { if (m[x]) { m[x]--; return false; } return true; }); } // jede Karte nur so oft wie vorhanden
function baseCard(id) { return Object.keys(CARDS).find(k => CARDS[k].up === id) || id; }
function inUse(S, key) { // was von diesem Stapel gerade bei Spielern, im Laden oder in offenen Auswahlen liegt
  const P = S.players || [], tasks = P.flatMap(p => p.tasks || []), sh = S.shop || {};
  if (key === 'relic' || key === 'bossRelic') return P.flatMap(p => (p.relics || []).map(r => r.id)).concat(sh.relics || [], S.evRelics || [], S.bossOffer || [], tasks.filter(t => t.k === 'pickRelic').flatMap(t => t.opts || [])).filter(Boolean);
  if (key === 'pot') return P.flatMap(p => p.potions || []).concat(sh.potions || [], tasks.filter(t => t.k === 'pickPotion').flatMap(t => t.opts || []), tasks.filter(t => t.k === 'potionFull').map(t => t.id)).filter(Boolean);
  if (key === 'curse' || key === 'col' || key === 'colR') return P.flatMap(p => p.deck || []).map(baseCard).concat(tasks.filter(t => t.k === 'pickCard' || t.k === 'shop').flatMap(t => (t.opts || []).concat(t.cards || [], t.col || [])).map(baseCard));
  return [];
}
function backTo(S, key, ids) { S.piles = S.piles || {}; (S.piles[key] = S.piles[key] || []).push(...(ids || []).filter(Boolean)); } // unter den Stapel

/* ---------- Spielplan (vorerst generiert; Original-Plan folgt) ---------- */
function makeActMap(S) {
  // Fester Akt-1-Plan wie auf der Brett-Tafel; leere Kreise bekommen Plättchen aus schwarzem/weißem Beutel
  const B = MAP_BOARDS[S.act] || MAP_BOARD_1, bags = { dark: shuffle(S, B.bags.dark.slice()), light: shuffle(S, B.bags.light.slice()) };
  const nodes = B.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, slot: n.slot, token: n.slot === 'dark' || n.slot === 'light',
    type: n.slot === 'dark' || n.slot === 'light' ? bags[n.slot].pop() : n.slot, next: [] }));
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  B.edges.forEach(([a, b]) => byId[a].next.push(b));
  // Stufe = längster Weg vom Start (für Fortschritt/Anzeige)
  const f = { [B.start]: 0 }; const order = [B.start];
  for (let k = 0; k < order.length; k++) { const n = byId[order[k]]; n.next.forEach(id => { if (f[id] == null || f[id] < f[n.id] + 1) { f[id] = f[n.id] + 1; order.push(id); } }); }
  nodes.forEach(n => n.f = f[n.id] || 0);
  const F = Math.max(...nodes.map(n => n.f)) + 1;
  const elites = nodes.filter(n => n.type === 'elite'); if (elites.length) pick(S, elites).burning = true;
  nodes.push({ id: 'boss', f: F, x: B.boss[0], y: B.boss[1], type: 'boss', next: [] });
  B.top.forEach(id => byId[id].next = ['boss']);
  return { nodes, pos: null, path: [], floors: F, board: MAP_BOARDS[S.act] ? S.act : 1 };
}
function mapNext(S) { const m = S.mapA; if (!m.pos) return m.nodes.filter(n => n.f === 0).map(n => n.id); const cur = m.nodes.find(n => n.id === m.pos); if (cur && m.portal) return m.nodes.filter(n => n.f > cur.f && n.id !== 'boss').map(n => n.id); return cur ? cur.next : []; }

/* ---------- Lauf starten ---------- */
function startRunFull(S) {
  if (S.phase !== 'lobby' || !S.players.length) return;
  S.act = 1; S.mapA = makeActMap(S); S.keys = { ruby: false, sapphire: false, emerald: false };
  S.players.forEach(p => {
    const cd = CHARS[p.ch];
    p.rewardPile = shuffle(S, cd.reward.slice()); p.rarePile = shuffle(S, cd.rare.slice());
    p.relics = []; p.potions = []; p.gold = 0; p.tasks = []; p.ready = false; // Regel: kein Startgold, Neows rote Gabe gibt +3
    p.maxHp = cd.hp - (S.asc >= 2 ? 1 : 0); p.maxHpBase = p.maxHp; p.hp = p.maxHp - (S.asc >= 9 ? 1 : 0);
    if (S.asc >= 5) p.deck.push('60_00');
    const bg = ['IC', 'SI', 'DE', 'WA'].includes(p.ch); // Grundspiel-Helden: Neows Segen · Downfall-Schurken: Gaben des Herzens
    const neow = bg ? drawFrom(S, 'neowBG', Object.keys(NEOW_BG), 1)[0] : drawFrom(S, 'neow', Object.keys(NEOW), 1)[0];
    // erst die Belohnung oben auf der Karte antippen (Gold + Kartenbelohnung), danach die Wahl
    p.tasks.push({ k: 'option', title: bg ? 'Neows Segen' : 'Gabe des Herzens', src: neow, opts: bg ? NEOW_BG[neow] : NEOW[neow], pre: NEOW_BASE });
  });
  S.phase = 'tasks'; S.after = 'map';
  log(S, 'Neow und das Herz warten mit ihren Gaben.');
}

/* ---------- Effekte außerhalb des Kampfes ---------- */
function applyAll(S, p, effs) { (effs || []).forEach(e => applyOOC(S, p, e)); }
function addCardToDeck(S, p, id) {
  if (CARDS[id] && CARDS[id].t === 'C' && relicPas(p, 'noCurses')) return;
  const auto = (p.relics || []).find(r => RELICS[r.id].pas && RELICS[r.id].pas.autoUpgrade === CARDS[id].t && (r.uses || 0) < 3);
  if (auto && CARDS[id].up) { auto.uses = (auto.uses || 0) + 1; id = CARDS[id].up; }
  p.deck.push(id);
}
function gainRelic(S, p, id) {
  p.relics.push({ id, uses: 0 });
  applyAll(S, p, RELICS[id].obtain);
  if (RELICS[id].consumed) p.relics = p.relics.filter(r => r.id !== id);
}
function gainPotion(S, p, n) {
  if (relicPas(p, 'noPotions')) return;
  drawFrom(S, 'pot', POTION_POOL, n).forEach(id => { if (p.potions.length < potionMax(S, p)) p.potions.push(id); else p.tasks.unshift({ k: 'potionFull', id }); });
}
function applyOOC(S, p, e) {
  const n = e.n;
  switch (e.k) {
    case 'gold': if (!relicPas(p, 'noGold')) p.gold += n; break;
    case 'loseGold': p.gold = Math.max(0, p.gold - n); break;
    case 'loseAllGold': p.gold = 0; break;
    case 'goldAll': S.players.forEach(x => x.gold += n); break;
    case 'upgradeRevealed': (p.evRev || []).forEach(j => { const id = p.deck[j]; if (id && CARDS[id].up) p.deck[j] = CARDS[id].up; }); break;
    case 'revealAgain': { const t2 = { k: 'option', title: 'Ereignis', src: '58_00', opts: EVENTS['58_00'].opts }; revealFor(S, p, t2, { k: 'deck', n: 1 }, p.evSeen); if (t2.rev.length) p.tasks.unshift(t2); break; } // nächste Karte aufdecken
    case 'removeRevealed': if ((p.evRev || []).length) p.tasks.push({ k: 'pickDeck', why: 'remove', only: p.evRev.slice(), title: 'Eine der aufgedeckten Karten entfernen' }); break;
    case 'cardRewardMatch': { const type = p.evRev && p.deck[p.evRev[0]] && CARDS[p.deck[p.evRev[0]]].t; const k = p.tasks.length; applyOOC(S, p, E('cardReward', 1)); const t2 = p.tasks[k]; if (t2) { t2.matchType = type; t2.matchGold = n; t2.noSkip = true; } break; }
    case 'chooseRevealedRelic': if (S.evRelics && S.evRelics.length) p.tasks.push({ k: 'pickRelic', opts: S.evRelics.slice(), shared: true, title: 'Eines der aufgedeckten Relikte' }); break;
    case 'chanceGold': if (rnd(S) < .5) p.gold += n; break;
    case 'maxHp': if (n > 0) p.maxHpBase = (p.maxHpBase || p.maxHp) + n; p.maxHp = Math.max(1, p.maxHp + n); p.hp = Math.min(p.hp, p.maxHp); if (n > 0) p.hp += n; break;
    case 'loseHp': p.hp = Math.max(1, p.hp - n); break;
    case 'loseHpQueue': p.hp = Math.max(1, p.hp - n - (S.templeCount = (S.templeCount || 0) + 1) + 1); break;
    case 'heal': p.hp = Math.min(p.maxHp, p.hp + n); break;
    case 'potion': gainPotion(S, p, n); break;
    case 'potionOne': if (p === S.players[0]) gainPotion(S, p, n); break;
    case 'relic': for (let i = 0; i < n; i++) { const id = drawFrom(S, 'relic', RELIC_POOL, 1)[0]; if (id) gainRelic(S, p, id); } break;
    case 'relicOne': if (p === S.players[0]) applyOOC(S, p, E('relic', 1)); break;
    case 'chooseRelic': p.tasks.push({ k: 'pickRelic', opts: drawFrom(S, 'relic', RELIC_POOL, n), back: 'relic' }); break;
    case 'curse': for (let i = 0; i < n; i++) { const id = drawFrom(S, 'curse', CURSE_POOL, 1)[0]; if (id) addCardToDeck(S, p, id); if (relicPas(p, 'curseStr')) { } } break;
    case 'cardReward': for (let i = 0; i < n; i++) { const cs = drawReward(S, p, e.look || 3); p.tasks.push({ k: 'pickCard', opts: e.upgrade ? cs.map(x => CARDS[x].up || x) : cs, back: 'reward', title: 'Kartenbelohnung' }); } break;
    case 'rareReward': { const o = drawRare(S, p, e.look || 3); p.tasks.push({ k: 'pickCard', opts: e.upgrade ? o.map(x => CARDS[x].up || x) : o, back: 'rare', title: e.upgrade ? 'Seltene Karte (verbessert)' : 'Seltene Karte' }); break; }
    case 'colorlessReward': for (let i = 0; i < n; i++) { const cs = drawFrom(S, 'col', COLORLESS_POOL.concat(COLORLESS_RARE), 3); p.tasks.push({ k: 'pickCard', opts: e.upgrade ? cs.map(x => CARDS[x].up || x) : cs, back: 'col', title: 'Farblose Karte' }); } break;
    case 'rareColorless': p.tasks.push({ k: 'pickCard', opts: drawFrom(S, 'colR', COLORLESS_RARE, 3), back: 'colR', title: 'Seltene farblose Karte' }); break;
    case 'randomRare': { const r = drawRare(S, p, 1)[0]; if (r) addCardToDeck(S, p, r); break; }
    case 'randomColorless': for (let i = 0; i < n; i++) { const c = drawFrom(S, 'col', COLORLESS_POOL, 1)[0]; if (c) addCardToDeck(S, p, e.upgrade ? CARDS[c].up || c : c); } break;
    case 'randomRewardCards': drawReward(S, p, n).forEach(c => addCardToDeck(S, p, e.upgrade ? CARDS[c].up || c : c)); break;
    case 'losePotion': backTo(S, 'pot', p.potions.splice(0, n)); break;
    case 'restoreMaxHp': if (p.maxHpBase && p.maxHp < p.maxHpBase) p.maxHp = p.maxHpBase; break;
    case 'removeCurses': p.deck = p.deck.filter(id => CARDS[id].t !== 'C' || CARDS[id].noRemove); break;
    case 'mazalethOffer': { const js = (p.evRev && p.evRev.length ? p.evRev.slice() : shuffle(S, p.deck.map((_, j) => j)).slice(0, n)).sort((a, b) => b - a); let ups = 0; js.forEach(j => { const id = p.deck[j]; if (!CARDS[id].noRemove) { if (!CARDS[id].up && Object.values(CARDS).some(c => c.up === id)) ups++; removeCardAt(S, p, j); } }); for (let i = 0; i < ups; i++) gainRelic(S, p, drawFrom(S, 'relic', RELIC_POOL, 1)[0]); break; }
    case 'mazalethEmpower': (p.evRev && p.evRev.length ? p.evRev.slice() : shuffle(S, p.deck.map((_, j) => j)).slice(0, n)).forEach(j => { const id = p.deck[j]; if (CARDS[id].up) p.deck[j] = CARDS[id].up; else p.gold += 3; }); break;
    case 'bonfire': p.tasks.push({ k: 'pickDeck', why: 'bonfire', title: 'Karte opfern (selten: volle Heilung · ungewöhnlich: +3 LP · Curse: −1 LP)' }); break;
    case 'redMask': if (S.players.some(q => (q.relics || []).some(r => RELICS[r.id] && RELICS[r.id].redMask))) p.gold += n; break;
    case 'sellRelic': if (p.relics.length) { const k = Math.floor(rnd(S) * p.relics.length); const id = p.relics[k].id; p.relics.splice(k, 1); p.gold += (RELICS[id] && RELICS[id].p) || 6; } break;
    case 'portal': S.mapA.portal = true; break;
    case 'loseRelic': for (let i = 0; i < n && p.relics.length; i++) p.relics.splice(Math.floor(rnd(S) * p.relics.length), 1); break;
    case 'removeRare': p.tasks.push({ k: 'pickDeck', why: 'remove', filter: 'nonBasic', title: 'Seltene/ungewöhnliche Karte entfernen' }); break;
    case 'upgradeOne': for (let i = 0; i < n; i++) p.tasks.push({ k: 'pickDeck', why: 'upgrade', filter: e.type, title: 'Karte verbessern' }); break;
    case 'starterToColorless': p.tasks.push({ k: 'pickDeck', why: 'remove', filter: 'basic', title: 'Startkarte abgeben' }); { const c = drawFrom(S, 'col', COLORLESS_POOL, 1)[0]; if (c) addCardToDeck(S, p, c); } break;
    case 'removeStarterPick': for (let i = 0; i < n; i++) p.tasks.push({ k: 'pickDeck', why: 'remove', filter: 'basic', title: 'Startkarte entfernen', optional: 1 }); break;
    case 'otherReward': { const others = Object.keys(CHARS).filter(c => c !== p.ch && CHARS[c].reward && CHARS[c].reward.length); const oc = others[Math.floor(rnd(S) * others.length)];
      if (oc) p.tasks.push({ k: 'pickCard', opts: shuffle(S, CHARS[oc].reward.slice()).slice(0, 3), title: 'Karte eines anderen Helden' }); break; }
    case 'upgradeAny': for (let i = 0; i < n; i++) p.tasks.push({ k: 'pickDeck', why: 'upgrade', title: 'Karte verbessern' }); break;
    case 'upgradeRandom': for (let i = 0; i < n; i++) { const c = shuffle(S, p.deck.map((id, j) => j).filter(j => CARDS[p.deck[j]].up)); if (c.length) p.deck[c[0]] = CARDS[p.deck[c[0]]].up; } break;
    case 'upgradeStarter': { ['str', 'def'].forEach(kind => { for (let i = 0; i < (e[kind] || 0); i++) { const j = p.deck.findIndex(id => CARDS[id].basic === kind && CARDS[id].up); if (j >= 0) p.deck[j] = CARDS[p.deck[j]].up; } }); break; }
    case 'upgradeType': p.tasks.push({ k: 'pickDeck', why: 'upgrade', filter: e.type, title: 'Karte verbessern' }); p.tasks.push({ k: 'pickDeck', why: 'upgrade', filter: e.type, title: 'Weitere Karte verbessern' }); break;
    case 'removeCard': for (let i = 0; i < n; i++) p.tasks.push({ k: 'pickDeck', why: 'remove', title: 'Karte entfernen' }); break;
    case 'removeType': p.tasks.push({ k: 'pickDeck', why: 'remove', filter: e.type, title: 'Fertigkeit entfernen' }); break;
    case 'removeStarter': { const j = p.deck.findIndex(id => CARDS[id].basic === e.kind); if (j >= 0) p.deck.splice(j, 1); break; }
    case 'removeStarterDef': for (let i = 0; i < n; i++) { const j = p.deck.findIndex(id => CARDS[id].basic === 'def'); if (j >= 0) p.deck.splice(j, 1); } break;
    case 'transform': for (let i = 0; i < n; i++) p.tasks.push({ k: 'pickDeck', why: e.upgrade ? 'transformUp' : 'transform', title: 'Karte verwandeln' }); break;
    case 'rollEach': { const d = 1 + Math.floor(rnd(S) * 6); log(S, `${p.name} würfelt ${d}.`); evPush(S, { t: 'roll', pid: p.id, d }); applyAll(S, p, (e.r || {})[d]); break; }
    case 'partyDie': { if (p !== S.players[0]) break; const d = 1 + Math.floor(rnd(S) * 6); log(S, `Gruppe würfelt ${d}.`); evPush(S, { t: 'roll', pid: '*', d }); applyAll(S, p, (e.r || {})[d]); break; }
    case 'fight': S.pendingFight = e.n; break;
  }
}
function removeCardAt(S, p, j) { const id = p.deck[j]; if (!id || CARDS[id].noRemove) return false; p.deck.splice(j, 1); applyAll(S, p, CARDS[id].onRemove || []); return true; }
function transformAt(S, p, j, up) {
  const old = p.deck[j]; if (!old || CARDS[old].noRemove) return false;
  let nw = drawReward(S, p, 1)[0]; /* oberste Karte des Belohnungsstapels (Goldenes Ticket → seltene) */
  if (!nw) { const pool = CHARS[p.ch].reward.filter(x => x !== old && !CARDS[x].ticket); nw = pick(S, pool); } if (up && CARDS[nw].up) nw = CARDS[nw].up;
  p.deck[j] = nw; return true;
}

/* ---------- Räume ---------- */
const PARTY_ONCE = new Set(['fight', 'goldAll', 'partyDie', 'potionOne', 'relicOne', 'portal']);
function enterRoom(S, node) {
  const m = S.mapA; m.votes = {}; m.pos = node.id; (m.path = m.path || []).push(node.id); S.roomCount = (S.roomCount || 0) + 1;
  S.treasureSkip = 0; S.players.forEach(p => { p.tasks = []; p.ready = false; p.restNothing = false; (p.relics || []).forEach(r => r.roomUsed = false); });
  const t = node.type;
  if (t === 'enc' || t === 'elite' || t === 'boss') { S.burning = !!node.burning; return startCombat(S, t === 'enc' && !S.firstDone && S.act === 1 ? 'first' : t); }
  if (t === 'rest') { S.players.forEach(p => p.tasks.push({ k: 'rest' })); S.phase = 'tasks'; S.after = 'map'; return; }
  if (t === 'treasure') { S.players.forEach(p => p.tasks.push({ k: 'pickRelic', opts: drawFrom(S, 'relic', RELIC_POOL, 1), back: 'relic', treasure: 1 })); S.phase = 'tasks'; S.after = 'map'; return; }
  if (t === 'shop') return openShop(S);
  if (t === 'event') return openEvent(S);
}
function openShop(S) {
  S.shop = { relics: drawFrom(S, 'relic', RELIC_POOL, 3), potions: drawFrom(S, 'pot', POTION_POOL, 3) };
  S.players.forEach(p => { p.tasks = [{ k: 'shop', cards: drawReward(S, p, 3), col: [], removed: false }]; }); // je Spieler 3 Karten vom eigenen Belohnungsstapel
  S.phase = 'tasks'; S.after = 'map';
}
function returnCards(S, p, ids) { (ids || []).forEach(id => { if (!id || !CARDS[id]) return; const base = Object.keys(CARDS).find(k => CARDS[k].up === id) || id; if (CARDS[base].rare) p.rarePile.push(base); else if (CARDS[base].col) backTo(S, 'col', [base]); else p.rewardPile.push(base); }); }
function relicPrice(S, i, id) { return Math.max(0, (RELICS[id].p || 6) - (i === 0 ? 1 : 0)); }
function resolveRolls(S, p, o, d) { // Würfel-Effekte durch ihr Ergebnis ersetzen
  return o.flatMap(e => e.k === 'rollEach' ? (e.r || {})[d] || [] : e.k === 'partyDie' ? (p === S.players[0] ? (e.r || {})[d] || [] : []) : [e]); }
function revealFor(S, p, t, r, exclude) { // Ereignis deckt sofort etwas auf (vor der Wahl)
  if (r.k === 'relics') { t.revRelics = true; return; }
  const pool = shuffle(S, p.deck.map((_, j) => j).filter(j => !(exclude || []).includes(p.deck[j] + '@' + j)));
  t.rev = pool.slice(0, r.n); p.evRev = t.rev.slice(); p.evSeen = (exclude || []).concat(t.rev.map(j => p.deck[j] + '@' + j));
}
function openEvent(S) {
  let id;
  for (let g = 0; g < 6; g++) {
    let pool = (EVENT_DECKS[S.act] || []).concat(S.asc >= 3 ? EVENT_ASC[S.act] || [] : []); if (!pool.length) pool = EVENT_DECKS[1]; // Akt ohne eigene Ereignisse: vorerst Akt 1
    id = drawFrom(S, 'ev' + S.act, pool, 1)[0];
    if (!(EVENTS[id].firstRedraw && !S.eventSeen)) break;
  }
  S.eventSeen = true; const ev = EVENTS[id];
  if (ev.special === 'shop') return openShop(S);
  if (ev.special === 'fight') return startCombat(S, 'enc');
  S.players.forEach(p => { p.evRev = null; p.evSeen = null; }); S.evPartyD = 0;
  S.evRelics = ev.reveal && ev.reveal.k === 'relics' ? drawFrom(S, 'relic', RELIC_POOL, ev.reveal.n) : null; // für die Gruppe aufgedeckt
  (ev.party ? S.players.slice(0, 1) : S.players).forEach(p => { const t = { k: 'option', title: ev.party ? 'Ereignis – eine Wahl für die Gruppe' : 'Ereignis', src: id, opts: ev.opts, diff: ev.diff, party: ev.party, pre: ev.pre }; if (ev.reveal) revealFor(S, p, t, ev.reveal); p.tasks.push(t); }); // party: eine Wahl für alle
  S.eventTaken = {}; S.phase = 'tasks'; S.after = 'map';
}

/* ---------- Belohnungen nach dem Kampf ---------- */
function combatRewards(S, kind) {
  const cb = S.combat;
  S.players.forEach((p, i) => {
    const main = kind === 'boss' || kind === 'elite' ? cb.enemies[0] : cb.enemies.find(e => e.row === rowOf(S, p) && !SUMMON_IDS.has(e.id)) || cb.enemies[0];
    const rw = kind === 'bossA1' ? { relic: 1, card: 1 } : EN[main.id].rw || {};
    p.tasks = [];
    // Belohnungen liegen aus und werden einzeln angetippt (wie im Spiel)
    const items = [];
    if (rw.g) items.push({ k: 'gold', n: rw.g });
    if (rw.pot && !relicPas(p, 'noPotions')) items.push({ k: 'pot' });
    if (rw.card) items.push({ k: 'card' });
    if (rw.relic) items.push({ k: 'relic' });
    if (rw.rare) items.push({ k: 'rare' });
    if (items.length) p.tasks.push({ k: 'loot', items, title: kind === 'boss' ? 'Boss besiegt!' : kind === 'elite' ? 'Elite besiegt!' : 'Belohnung' });
    (p.relics || []).forEach(r => applyAll(S, p, (RELICS[r.id].endCombat || []).filter(x => x.k !== 'hpFloor')));
    p.ready = false; p.cb = null;
  });
  if (kind === 'boss') {
    if (S.bossOffer && S.bossOffer.length) backTo(S, 'bossRelic', S.bossOffer); // übrig gebliebene Boss-Relikte unter den Stapel
    const offer = drawFrom(S, 'bossRelic', BOSS_RELIC_POOL, S.players.length === 1 ? 3 : S.players.length + 1);
    S.bossOffer = offer; S.players.forEach(p => p.tasks.push({ k: 'pickBossRelic' }));
  }
  if (S.burning && S.emeraldTry) S.keys.emerald = true;
  S.phase = 'tasks'; S.after = kind === 'boss' ? 'actEnd' : 'map';
}
const SUMMON_IDS = new Set(Object.values(SUMMON).flat());

/* ---------- Aufgaben beantworten ---------- */
function taskAct(S, p, a) {
  const t = p.tasks[0]; if (!t) return;
  if (a.t === 'pre') { if (t.k !== 'option' || !t.pre || t.preDone) return; t.preDone = true; // Vorab-Belohnung: kommt vor der Wahl
    const rest = p.tasks.splice(0); const before = p.tasks.length; applyAll(S, p, t.pre); const got = p.tasks.splice(before); p.tasks.push(...got, ...rest); return; }
  if (t.k === 'loot') { // Belohnung antippen → erhalten; Karten/Tränke/Relikte als eigene Auswahl davor
    if (a.t === 'lootdone') { p.tasks.shift(); return; }
    if (a.t !== 'claim') return; const it = t.items[a.i]; if (!it) return; t.items.splice(a.i, 1);
    const rest = p.tasks.splice(0);
    if (it.k === 'gold') applyOOC(S, p, E('gold', it.n));
    else if (it.k === 'pot') p.tasks.push({ k: 'pickPotion', opts: drawFrom(S, 'pot', POTION_POOL, 1) });
    else if (it.k === 'card') applyOOC(S, p, E('cardReward', 1));
    else if (it.k === 'relic') p.tasks.push({ k: 'pickRelic', opts: drawFrom(S, 'relic', RELIC_POOL, 1), back: 'relic' });
    else if (it.k === 'rare') applyOOC(S, p, E('rareReward', 1));
    const got = p.tasks.splice(0); p.tasks.push(...got, ...(t.items.length ? rest : rest.slice(1))); return; }
  const done = () => { const t = p.tasks.shift(); if (t && t.after) applyAll(S, p, t.after); }; // after: Belohnung, die erst nach dieser Aufgabe kommt
  switch (t.k) {
    case 'option': {
      if (a.t === 'rollok') { if (!t.roll) return; const o = resolveRolls(S, p, t.opts[t.roll.i], t.roll.d); done(); // nach dem Wurf: erst jetzt die Folgen
        if (t.party) S.players.forEach(q => applyAll(S, q, o.filter(e => !PARTY_ONCE.has(e.k) || q === p))); else applyAll(S, p, o); break; }
      if (a.t !== 'opt' || t.roll || (t.pre && !t.preDone)) return; const o = t.opts[a.i]; if (!o) return; /* erst die Vorab-Belohnung */
      if (t.diff) { S.eventTaken = S.eventTaken || {}; if (S.eventTaken[a.i] && S.players.length <= t.opts.length) return; S.eventTaken[a.i] = 1; }
      const need = o.find(e => e.need); if (need && p.gold < need.need) return;
      if (o.some(e => (e.needPot && p.potions.length < e.needPot) || (e.needRelic && p.relics.length < e.needRelic))) return; // Trank/Relikt nötig
      const rl = o.find(e => e.k === 'rollEach' || e.k === 'partyDie');
      if (rl) { const d = rl.k === 'partyDie' ? (S.evPartyD = S.evPartyD || 1 + Math.floor(rnd(S) * 6)) : 1 + Math.floor(rnd(S) * 6); // Würfeln: Ereigniskarte bleibt, bis bestätigt
        t.roll = { i: a.i, d, party: rl.k === 'partyDie' }; log(S, `${rl.k === 'partyDie' ? 'Gruppe' : p.name} würfelt ${d}.`); evPush(S, { t: 'roll', pid: rl.k === 'partyDie' ? '*' : p.id, d }); return; }
      done(); if (t.party) S.players.forEach(q => applyAll(S, q, o.filter(e => !PARTY_ONCE.has(e.k) || q === p))); else applyAll(S, p, o); break; // Gruppenwahl: wirkt für alle (Gruppeneffekte nur einmal)
    }
    case 'pickCard': if ((a.t === 'take' && t.opts.includes(a.id)) || (a.t === 'skip' && !t.noSkip)) returnCards(S, p, t.opts.filter(x => x !== a.id)); // übrige Karten unter den Stapel
      if (a.t === 'take' && t.opts.includes(a.id)) { addCardToDeck(S, p, a.id); if (t.matchType && CARDS[a.id].t === t.matchType) p.gold += t.matchGold || 0; done(); } else if (a.t === 'skip' && !t.noSkip) { done(); } break;
    case 'pickRelic': if (a.t === 'take' && t.opts.includes(a.id) && (!t.shared || (S.evRelics || []).includes(a.id))) { gainRelic(S, p, a.id); if (t.shared) S.evRelics = S.evRelics.filter(x => x !== a.id); done(); } else if (a.t === 'skip') { if (!t.treasure && !t.shared) backTo(S, 'relic', t.opts); else { S.treasureSkip = (S.treasureSkip || 0) + 1; if (S.treasureSkip >= S.players.length) S.keys.sapphire = true; } done(); } break;
    case 'pickPotion': if (a.t === 'take') { gainPotion(S, p, 0); if (p.potions.length < potionMax(S, p)) p.potions.push(t.opts[0]); else p.tasks.splice(1, 0, { k: 'potionFull', id: t.opts[0] }); done(); } else if (a.t === 'skip') { backTo(S, 'pot', t.opts); done(); } break;
    case 'potionFull': if (a.t === 'swap' && p.potions[a.i] != null) { backTo(S, 'pot', [p.potions[a.i]]); p.potions[a.i] = t.id; done(); } else if (a.t === 'skip') { backTo(S, 'pot', [t.id]); done(); } break; // abgelegte Tränke unter den Trankstapel
    case 'pickBossRelic': if (a.t === 'take' && S.bossOffer.includes(a.id)) { S.bossOffer = S.bossOffer.filter(x => x !== a.id); gainRelic(S, p, a.id); done(); } else if (a.t === 'skip') done(); break;
    case 'pickDeck': {
      if (a.t === 'skip') { done(); break; }
      if (a.t !== 'deck' || p.deck[a.j] == null || (t.only && !t.only.includes(a.j))) return; const id = p.deck[a.j];
      const starter = (CHARS[p.ch].starter || []).some(x => x === id || CARDS[x].up === id); // Karte aus dem Startdeck (auch verbessert)
      if (t.filter && (t.filter === 'nonBasic' ? starter || CARDS[id].t === 'C' : t.filter === 'basic' ? !starter : CARDS[id].t !== t.filter)) return;
      if (t.why === 'upgrade') { if (!CARDS[id].up) return; p.deck[a.j] = CARDS[id].up; }
      else if (t.why === 'remove') { if (!removeCardAt(S, p, a.j)) return; }
      else if (t.why === 'bonfire') { const c = CARDS[id]; if (!removeCardAt(S, p, a.j)) return; if (c.t === 'C') p.hp = Math.max(1, p.hp - 1); else if (c.rare) p.hp = p.maxHp; else if (!starter) p.hp = Math.min(p.maxHp, p.hp + 3); }
      else if (!transformAt(S, p, a.j, t.why === 'transformUp')) return;
      done(); break;
    }
    case 'rest': {
      const ruby = a.t === 'nothing';
      if (a.t === 'heal' && !relicPas(p, 'noRest')) { p.hp = Math.min(p.maxHp, p.hp + 3 + relicPas(p, 'restHeal')); }
      else if (a.t === 'smith' && !relicPas(p, 'noSmith')) { done(); p.tasks.unshift({ k: 'pickDeck', why: 'upgrade', title: 'Karte verbessern' }); extraRest(p, 1); return; } /* Zusatz-Aktionen der Relikte erst NACH dem Verbessern (Ticket #2) */
      else if (!ruby) return;
      p.restNothing = ruby; done(); extraRest(p);
      if (S.players.every(x => x.restNothing)) S.keys.ruby = true;
      break;
    }
    case 'shop': return shopAct(S, p, t, a);
    case 'info': done(); break;
  }
}
function extraRest(p, at) { // at: Position in der Aufgabenliste (hinter der eigentlichen Rast-Aktion)
  let i = at || 0; (p.relics || []).forEach(r => { const x = RELICS[r.id].rest; if (x === 'remove') p.tasks.splice(i++, 0, { k: 'pickDeck', why: 'remove', opt: 1, title: 'Zusätzlich: Karte entfernen (optional)' }); if (x === 'transform') p.tasks.splice(i++, 0, { k: 'pickDeck', why: 'transform', opt: 1, title: 'Zusätzlich: Karte verwandeln (optional)' }); });
}
function shopAct(S, p, t, a) {
  const remove = S.asc >= 8 ? REMOVE_PRICE_A8 : REMOVE_PRICE;
  if (a.t === 'leave') { returnCards(S, p, t.cards); p.tasks.shift(); /* Nicht gekaufte Karten zurück unter den Stapel */
    if (S.shop && !S.players.some(q => (q.tasks || []).some(x => x.k === 'shop'))) { backTo(S, 'relic', S.shop.relics); backTo(S, 'pot', S.shop.potions); S.shop = null; } return; } // letzter verlässt den Laden: übrige Relikte/Tränke unter ihre Stapel
  if (a.t === 'giveGold') { const q = S.players.find(x => x.id === a.to && x !== p); const n = Math.min(p.gold, Math.max(1, a.n | 0)); if (q && n > 0) { p.gold -= n; q.gold += n; log(S, `${p.name} gibt ${q.name} ${n} Gold.`); } return; } // Gold teilen (Regel: Mitspieler dürfen Käufe mitbezahlen)
  if (a.t === 'buyCard') { const id = a.id, col = t.col.includes(id); const price = cardPrice(id); if ((t.cards.includes(id) || col) && p.gold >= price) { p.gold -= price; addCardToDeck(S, p, id); if (col) t.col = t.col.filter(x => x !== id); else t.cards = t.cards.filter(x => x !== id); } }
  if (a.t === 'buyRelic') { const i = S.shop.relics.indexOf(a.id); if (i >= 0) { const pr = relicPrice(S, i, a.id); if (p.gold >= pr) { p.gold -= pr; S.shop.relics[i] = null; gainRelic(S, p, a.id); } } }
  if (a.t === 'buyPotion') { const i = S.shop.potions.indexOf(a.id); if (i >= 0 && p.gold >= POTIONS[a.id].p && p.potions.length < potionMax(S, p)) { p.gold -= POTIONS[a.id].p; S.shop.potions[i] = null; p.potions.push(a.id); } }
  if (a.t === 'remove' && !t.removed && p.gold >= remove) { const j = a.j; if (p.deck[j] != null && removeCardAt(S, p, j)) { p.gold -= remove; t.removed = true; } }
}
/* Aktwechsel (Regel „Setup for Acts II & III“): neue Akt-Stapel und Plan, alle heilen voll, Belohnungsstapel neu mischen */
function nextAct(S) {
  S.act++; S.bossId = null; S.mapA = makeActMap(S); S.floor = 0;
  S.players.forEach(p => {
    const cd = CHARS[p.ch];
    p.hp = S.asc >= 6 ? Math.min(p.maxHp, p.hp + 4) : p.maxHp; // A6: statt voller Heilung nur +4
    p.rewardPile = shuffle(S, (p.rewardPile || []).slice()); // inkl. übersprungener Karten; genommene bleiben im Deck, seltene werden nicht gemischt
  });
  evPush(S, { t: 'act', act: S.act });
  log(S, `Akt ${S.act} beginnt.`); S.phase = 'map';
}
/* Nach allen Aufgaben weiter */
function tasksDone(S) {
  if (S.phase !== 'tasks' || !S.players.every(p => !p.tasks.length)) return;
  if (S.pendingFight) { const k = S.pendingFight; S.pendingFight = null; return startCombat(S, k); }
  if (S.after === 'actEnd') {
    if (S.act < 3) return nextAct(S);
    S.phase = 'win'; log(S, 'Akt 3 geschafft – der Turm ist bezwungen!'); return;
  }
  S.phase = 'map';
}
