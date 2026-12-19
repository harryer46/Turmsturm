/* =====================================================================
   HELD „WÄCHTER-GOLEM“ (Code GU) – nur Mechanik, neutrale IDs (Downfall-Mod).
   Start 19 (verb. 40) · Belohnung 02 (verb. 29) · Selten 17 (verb. 31) · Edelsteine 55
   Modus: atk (Angriff) / def (Verteidigung). Schwung-Marken: gewinnen, „ausgeben“ →
   diesen Zug +1 Schaden je Angriff (Angriffsmodus) bzw. +1 Block je Karte (Verteidigung).
   Edelsteine stecken in Sockel-Karten und wirken mit, wenn die Karte gespielt wird.
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('GU', '19', '40'), rw = heroAdder('GU', '02', '29'), rr = heroAdder('GU', '17', '31', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  const M = (m, then, els) => E('ifMode', 0, { m, then, else: els }), vig = n => E('vigor', n || 1), shift = () => E('mayShift', 0), gem = n => E('gainGem', n || 1);
  const G = { socket: 1, gem: 1 };

  st(0, { t: 'S', c: 2, e: [E('block', 2), M('def', [vig()])] }, { e: [E('blockAny', 3), M('def', [vig()])] });
  [1, 2, 3, 4].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));
  [5, 6, 7, 8].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));
  st(9, { t: 'A', c: 2, atkMode: 1, e: [E('dmg', 2), M('atk', [E('dmg', 1)])] }, { e: [E('dmg', 2), M('atk', [E('dmg', 3)])] });

  rw(0, { t: 'A', c: 2, e: [M('atk', [E('dmg', 3), E('block', 1)], [E('dmg', 1), E('block', 3)])] }, { e: [M('atk', [E('dmg', 4), E('block', 1)], [E('dmg', 1), E('block', 4)])] });
  rw(1, { t: 'S', c: 2, e: [E('block', 3), M('def', [E('blockPerPower', 1)])] }, { e: [E('block', 4), M('def', [E('blockPerPower', 1)])] });
  rw(2, { t: 'S', c: 1, e: [E('draw', 4), E('selfDaze', 1)] }, { e: [E('draw', 5), E('selfDaze', 1)] });
  rw(3, Object.assign({ t: 'S', c: 1, e: [E('blockAny', 1)] }, G), { e: [E('blockAny', 2)] });
  rw(4, Object.assign({ t: 'A', c: 1, e: [E('aoe', 1)] }, G), { e: [E('aoe', 2)] });
  rw(5, { t: 'S', c: 2, atkMode: 1, e: [E('block', 2), M('atk', [E('nextAttackFreeSelf', 1)])] }, { e: [E('block', 3), M('atk', [E('nextAttackFreeSelf', 1)])] });
  rw(6, { t: 'S', c: 3, exhaust: 1, e: [1, 2, 3, 4].map(() => E('blockAny', 1)) }, { e: [1, 2, 3, 4, 5].map(() => E('blockAny', 1)) });
  rw(7, { t: 'A', c: 1, atkMode: 1, e: [E('dmgBlockBack', 1)] }, { e: [E('dmgBlockBack', 2)] });
  rw(8, { t: 'A', c: 2, atkMode: 1, e: [E('aoe', 3), M('atk', [vig(), E('selfDaze', 1)])] }, { e: [E('aoe', 4), M('atk', [vig(), E('selfDaze', 1)])] });
  rw(9, Object.assign({ t: 'S', c: 2, e: [E('block', 1), E('vuln', 1)] }, G), { e: [E('block', 2), E('vuln', 1)] });
  pair(10, { t: 'S', c: 1, exhaust: 1, e: [vig()] }, { exhaust: 0 });
  pair(12, Object.assign({ t: 'A', c: 1, e: [E('dmg', 1), E('draw', 1)] }, G), { e: [E('dmg', 2), E('draw', 1)] });
  pair(14, Object.assign({ t: 'A', c: 3, e: [E('dmg', 5)] }, G), { e: [E('dmg', 7)] });
  pair(16, { t: 'A', c: 1, e: [E('dmg', 2), M('def', [E('block', 1)])] }, { e: [E('dmg', 3), M('def', [E('block', 1)])] });
  pair(18, { t: 'S', c: 1, e: [E('draw', 2), shift()] }, { e: [E('draw', 3), shift()] });
  pair(20, { t: 'A', c: 1, atkMode: 1, e: [E('dmg', 2), M('atk', [gem()])] }, { e: [E('dmg', 3), M('atk', [gem()])] });
  pair(22, { t: 'A', c: 1, atkMode: 1, e: [M('atk', [E('vigorSpend', 1)]), E('dmg', 2)] }, { e: [M('atk', [E('vigorSpend', 1)]), E('dmg', 3)] });
  pair(24, { t: 'S', c: 0, e: [E('block', 1), shift()] }, { e: [E('block', 2), shift()] });
  pair(26, { t: 'S', c: 1, e: [E('block', 1), M('def', [E('blockAny', 1)])] }, { e: [E('block', 2), M('def', [E('blockAny', 1)])] });
  pair(28, Object.assign({ t: 'S', c: 1, e: [E('block', 1), E('blockIfGem', 1)] }, G), { e: [E('block', 2), E('blockIfGem', 1)] });
  pair(30, { t: 'S', c: 1, atkMode: 1, e: [E('block', 2), M('atk', [E('draw', 2)])] }, { e: [E('block', 3), M('atk', [E('draw', 2)])] });
  pair(32, Object.assign({ t: 'A', c: 2, e: [E('hits', [1, 1])] }, G), { e: [E('hits', [1, 1, 1])] });
  pair(34, { t: 'A', c: 1, e: [E('dmgBlock', 0)] }, { e: [E('aoeBlock', 0)] });
  pair(36, { t: 'T', c: 0, ticket: 1 }, {});
  rw(38, { t: 'P', c: 2, pw: { orbwalk: 1 } }, { c: 1 });
  rw(39, { t: 'A', c: 'X', e: [M('atk', [E('aoeXv', 0)], [E('blockAnyX', 0)])] }, { e: [M('atk', [E('aoeXv', 1)], [E('blockAnyX', 1)])] });
  rw(40, { t: 'S', c: 1, atkMode: 1, e: [M('atk', [E('vuln', 1)], [E('weak', 1)])] }, { e: [M('atk', [E('aoeVuln', 1)], [E('aoeWeak', 1)])] });
  rw(41, { t: 'P', c: 2, pw: { turbo: 1 } }, { c: 1 });
  rw(42, { t: 'A', c: 0, retain: 1, e: [E('dmg', 1), shift()] }, { e: [E('dmg', 2), shift()] });
  rw(43, { t: 'P', c: 2, pw: { chargeUp: 2 } }, { pw: { chargeUp: 3 } });
  rw(44, { t: 'A', c: 1, exhaust: 1, atkMode: 1, e: [E('hits', [1, 1]), M('atk', [E('draw', 2)])] }, { e: [E('hits', [1, 1]), M('atk', [E('draw', 4)])] });
  rw(45, Object.assign({ t: 'P', c: 1, pw: { crystal: 1 } }, G), { c: 0 });
  rw(46, { t: 'A', c: 1, e: [E('dmg', 2), E('vigorIfBlock', 3)] }, { e: [E('dmg', 3), E('vigorIfBlock', 3)] });
  rw(47, { t: 'A', c: 1, e: [E('dmg', 2), E('freeGems', 1)] }, { e: [E('dmg', 2), E('freeGems', 2)] });
  rw(48, Object.assign({ t: 'S', c: 2, e: [E('blockAny', 3)] }, G), { e: [E('blockAny', 4)] });
  rw(49, Object.assign({ t: 'A', c: 'X', playIf: 'xPos', e: [E('hitsX', 1, { plus: 0 })] }, G), { e: [E('hitsX', 1, { plus: 1 })] });
  rw(50, { t: 'A', c: 1, e: [E('dmgPerPower', 2, { per: 1 })] }, { e: [E('dmgPerPower', 2, { per: 2 })] });
  rw(51, { t: 'A', c: 2, e: [E('dmg', 3), M('def', [E('freePowerPlay', 0)])] }, { e: [E('dmg', 4), M('def', [E('freePowerPlay', 0)])] });
  rw(52, { t: 'P', c: 1, pw: { laser: 1 } }, { pw: { laserRow: 1 } });
  rw(53, { t: 'P', c: 1, pw: { futurePlans: 1 } }, { c: 0 });
  rw(54, { t: 'S', c: 1, e: [E('draw', 2), E('vigorIfSpent', 1)] }, { e: [E('draw', 3), E('vigorIfSpent', 1)] });
  rw(55, { t: 'P', c: 1, pw: { gemBlock: 1 } }, { c: 0 });
  rw(56, { t: 'P', c: 1, pw: { startGem: 1 }, e: [E('selfDaze', 1)] }, { c: 0 });
  rw(57, { t: 'P', c: 1, pw: { construct: 1 } }, { c: 0 });
  rw(58, { t: 'P', c: 1, pw: { keepBlock: 2 } }, { pw: { keepBlock: 3 } });
  rw(59, { t: 'S', c: 0, e: [E('unspend', 0)] }, { retain: 1 });
  rw(60, { t: 'A', c: 1, atkMode: 1, e: [E('hits', [1, 1]), M('atk', [E('selfToTop', 1)])] }, { e: [E('hits', [1, 1, 1]), M('atk', [E('selfToTop', 1)])] });
  rw(61, { t: 'S', c: 0, exhaust: 1, e: [E('draw', 1), E('nextCostOne', 1)] }, { e: [E('draw', 2), E('nextCostOne', 1)] });

  rr(0, Object.assign({ t: 'A', c: 2, bauble: 1, e: [E('dmg', 2)] }, G), { e: [E('dmg', 4)] });
  rr(1, { t: 'A', c: 1, e: [E('bodyCrash', 0)] }, { c: 0 });
  rr(2, { t: 'P', c: 2, pw: { spiker: 3 } }, { pw: { spiker: 4 } });
  rr(3, { t: 'S', c: 1, exhaust: 1, e: [E('block', 2), M('def', [E('doubleBlock', 0)])] }, { e: [E('block', 3), M('def', [E('doubleBlock', 0)])] });
  rr(4, { t: 'A', c: 2, atkMode: 1, e: [M('atk', [E('aoe', 5), E('lockMode', 0)])] }, { e: [M('atk', [E('aoe', 7), E('lockMode', 0)])] });
  rr(5, { t: 'P', c: 2, pw: { revenge: 1 } }, { c: 1 });
  rr(6, { t: 'P', c: 3, pw: { armored: 2 } }, { pw: { armored: 3 } });
  rr(7, { t: 'P', c: 1, pw: { gemFinder: 3 } }, { pw: { gemFinder: 4 } });
  rr(8, Object.assign({ t: 'S', c: 0, exhaust: 1, e: [gem()] }, G), { e: [gem(2)] });
  rr(9, { t: 'P', c: 3, pw: { stasisEngine: 1 } }, { c: 2 });
  rr(10, { t: 'P', c: 3, ethereal: 1, pw: { constructionForm: 1 } }, { c: 2 });
  rr(11, Object.assign({ t: 'P', c: 2, pw: { floatingOrbs: 1 } }, G), { c: 1 });
  rr(12, { t: 'S', c: 2, exhaust: 1, e: [E('vigorPerPower', 1)] }, { c: 1 });
  rr(13, { t: 'A', c: 3, retain: 1, e: [E('dmgPerGemInHand', 4, { per: 4 })] }, { e: [E('dmgPerGemInHand', 5, { per: 5 })] });
  rr(14, { t: 'A', c: 0, e: [M('atk', [E('hits', [0, 0, 0])], [E('block', 0), E('block', 0), E('block', 0)])] }, { e: [M('atk', [E('hits', [0, 0, 0, 0])], [E('block', 0), E('block', 0), E('block', 0), E('block', 0)])] });
  rr(15, { t: 'P', c: 2, pw: { forecast: 2 } }, { c: 1 });

  // Edelsteine (Bogen 55): Effekt, der beim Ausspielen der Sockel-Karte zusätzlich wirkt
  const GEM = {}; const g2 = (a, eff) => { GEM['55_' + String(a).padStart(2, '0')] = eff; };
  [[0, [shift()]], [2, [E('weak', 1)]], [4, [E('vuln', 1)]], [6, [M('def', [E('draw', 2)])]], [8, [E('dmg', 1)]], [10, [E('block', 1)]], [12, [E('vigorSpend', 1)]], [14, [M('atk', [E('draw', 2)])]], [18, [E('gemIfFirst', 1)]]]
    .forEach(([i, e]) => { g2(i, e); g2(i + 1, e); });
  g2(16, [vig(), E('noMorePlays', 0)]); g2(17, [E('blockPerGemInHand', 1)]); g2(20, [E('exhaustHandOpt', 3)]); g2(21, [E('cleanseAny', 0)]); g2(22, [E('freePowerNext', 1)]); g2(23, [E('dmgIfGem', 2)]);

  CHARS.GU = { label: 'Wächter-Golem', hp: 9, energy: 3, maxBlock: 10, color: '#c98a2b', blurb: '9 LP · Angriffs-/Verteidigungsmodus · Edelsteine',
    starter: idRange('19', 10), reward: idRange('02', 62), rare: idRange('17', 16) };
  BOARDS.GU = { mod: 'df', guid: '9ee996', ratio: 2398 / 1205, energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 }, hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 9 },
    modes: { def: [0.742, 0.723], atk: [0.897, 0.723] }, spent: [0.820, 0.567] };

  const mode = p => p.cb.mode || 'atk';
  const gemsInHand = (b, ex) => b.hand.filter(u => u !== ex && C(b.cards[u]).gem).length;
  function shiftMode(S, p) { const b = p.cb; if (b.lockMode) return; b.mode = mode(p) === 'atk' ? 'def' : 'atk'; }
  function gainGem(S, p) { const b = p.cb; if (!b.gemDeck.length) b.gemDeck = shuffle(S, Object.keys(GEM)); const g = b.gemDeck.pop();
    const all = [...b.hand, ...b.draw, ...b.disc].filter(u => C(b.cards[u]).socket && !b.sockets[u]); if (all.length) b.sockets[all[0]] = g; else b.gemPending.push(g); }
  function gemEffects(p, u) { const g = p.cb.sockets[u]; return g ? GEM[g] : null; }
  Object.assign(EXT, {
    ifMode(S, p, it, e, b, ctx) { const l = mode(p) === e.m ? e.then : e.else; if (l) queue2front(p, l, ctx); return true; },
    mayShift(S, p, it, e, b) { if (b.lockMode) return true; if (ask(p, it, { kind: 'choice', why: `Modus wechseln? (jetzt: ${mode(p) === 'atk' ? 'Angriff' : 'Verteidigung'})`, opts: ['Wechseln', 'Bleiben'] })) return false; if (+it.ans === 0) shiftMode(S, p); return true; },
    vigor(S, p, it, e, b) { b.vigor = Math.min(6, (b.vigor || 0) + e.n); return true; },
    vigorSpend(S, p, it, e, b) { b.f.spent = (b.f.spent || 0) + e.n; return true; },
    vigorIfBlock(S, p, it, e, b) { if (b.block >= e.n) b.vigor = Math.min(6, (b.vigor || 0) + 1); return true; },
    vigorIfSpent(S, p, it, e, b) { if (b.f.spent) b.vigor = Math.min(6, (b.vigor || 0) + e.n); return true; },
    vigorPerPower(S, p, it, e, b) { b.vigor = Math.min(6, (b.vigor || 0) + e.n * b.powers.length); return true; },
    unspend(S, p, it, e, b) { b.vigor = Math.min(6, (b.vigor || 0) + (b.f.spent || 0)); b.f.spent = 0; return true; },
    gainGem(S, p, it, e) { for (let i = 0; i < e.n; i++) gainGem(S, p); return true; },
    gemIfFirst(S, p, it, e, b) { if ((b.f.played || 0) <= 1) gainGem(S, p); return true; },
    blockPerPower(S, p, it, e, b) { blockFromCard(S, p, e.n * b.powers.length); return true; },
    blockIfGem(S, p, it, e, b, ctx) { if (gemsInHand(b, ctx.src)) blockFromCard(S, p, e.n); return true; },
    blockPerGemInHand(S, p, it, e, b, ctx) { blockFromCard(S, p, e.n * gemsInHand(b, ctx.src)); return true; },
    dmgIfGem(S, p, it, e, b, ctx) { if (!gemsInHand(b, ctx.src)) return true; it.e = { k: 'dmg', n: e.n }; return doEffect(S, p, it); },
    dmgPerGemInHand(S, p, it, e, b, ctx) { it.e = { k: 'dmg', n: e.n + e.per * gemsInHand(b, ctx.src) }; return doEffect(S, p, it); },
    dmgPerPower(S, p, it, e, b) { it.e = { k: 'dmg', n: e.n + e.per * b.powers.length }; return doEffect(S, p, it); },
    dmgBlockBack(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx); if (!t) return false; if (t.none) return true; const hp = t.hp; attack(S, p, t, [e.n], ctx); if (mode(p) === 'atk') blockFromCard(S, p, Math.max(0, hp - t.hp)); return true; },
    aoeBlock(S, p, it, e, b) { if (b.block) rowEnemies(S, rowOf(S, p)).forEach(t => attack(S, p, t, [b.block], {}, true)); return true; },
    aoeXv(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; if (n > 0) rowEnemies(S, rowOf(S, p)).forEach(t => attack(S, p, t, [n], ctx, true)); return true; },
    blockAnyX(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; if (!n) return true; it.e = { k: 'blockAny', n: n + (b.f.spent || 0) }; return doEffect(S, p, it); },
    freeGems(S, p, it, e, b) { b.f.freeGems = (b.f.freeGems || 0) + e.n; return true; },
    freePowerNext(S, p, it, e, b) { b.f.freePower = 1; return true; },
    freePowerPlay(S, p, it, e, b, ctx) { const only = [...b.hand, ...b.disc].filter(u => u !== ctx.src && C(b.cards[u]).t === 'P'); if (!only.length) return true;
      if (ask(p, it, { kind: 'draw', why: 'Kraft aus Hand oder Ablage gratis spielen', only, canStop: true })) return false; if (it.ans === 'stop') return true;
      const u = it.ans; b.disc = b.disc.filter(x => x !== u); if (!b.hand.includes(u)) b.hand.push(u); playCard(S, p, u, null, { free: true, nested: true }); return true; },
    lockMode(S, p, it, e, b) { b.lockMode = 1; return true; },
    bodyCrash(S, p, it, e, b) { const x = b.block; b.block = 0; if (!x) return true; it.e = { k: 'hits', n: [x, x] }; return doEffect(S, p, it); },
  });
  HOOKS.GU = {
    startCombat(S, p) { const b = p.cb; b.mode = 'atk'; b.vigor = 0; b.sockets = {}; b.gemPending = []; b.gemDeck = shuffle(S, Object.keys(GEM)); b.lockMode = 0; },
    startRound(S, p) { const b = p.cb; b.f.canShift = !b.lockMode;
      if (b.keepPart) { addBlock(S, p, b.keepPart); b.keepPart = 0; }
      const cu = b.powers.find(id => C(id).pw.chargeUp); if (cu) { b.vigor = Math.min(6, (b.vigor || 0) + C(cu).pw.chargeUp); b.powers = b.powers.filter(x => x !== cu); }
      for (let i = 0; i < pwSum(p, 'startGem'); i++) gainGem(S, p);
      if (hasPw(p, 'revenge') && mode(p) === 'atk') b.f.freeA = true;
      const gf = pwSum(p, 'gemFinder'); if (gf) { const top = b.draw.slice(-gf); top.filter(u => C(b.cards[u]).gem).forEach(u => { b.draw = b.draw.filter(x => x !== u); b.hand.push(u); }); }
      if (b.floatGem && GEM[b.floatGem]) queue(S, p, GEM[b.floatGem], {});
      (b.zeroNext || []).length && (b.f.zeroU = b.zeroNext.slice()); b.zeroNext = []; },
    endTurn(S, p) { const b = p.cb;
      if (hasPw(p, 'turbo')) { if (mode(p) === 'atk') b.vigor = Math.min(6, (b.vigor || 0) + pwSum(p, 'turbo')); else b.powers = b.powers.filter(x => !C(x).pw.turbo); }
      if (hasPw(p, 'laser') || hasPw(p, 'laserRow')) queue(S, p, [{ k: 'aoeRow', n: b.powers.length }], {});
      if (hasPw(p, 'construct') && b.block >= 4) b.vigor = Math.min(6, (b.vigor || 0) + 1);
      const sp = pwSum(p, 'spiker'); if (sp) rowEnemies(S, rowOf(S, p)).forEach(t => { if (currentIntent(S, t).some(f => f.k === 'dmg' || f.k === 'aoe' || f.k === 'aoeHits')) damageEnemy(S, p, t, sp, false); });
      const kb = pwSum(p, 'keepBlock'); if (kb) b.keepPart = Math.min(kb, b.block);
      if (hasPw(p, 'stasisEngine')) queue(S, p, [E('retainPick', 1), { k: 'gu_zeroNext' }], {});
      if (hasPw(p, 'forecast') && mode(p) === 'def') { const before = b.hand.slice(); drawCards(S, p, pwSum(p, 'forecast')); b.f.keepU = (b.f.keepU || []).concat(b.hand.filter(u => !before.includes(u))); }
      if (hasPw(p, 'futurePlans')) b.f.keepU = (b.f.keepU || []).concat(b.hand.filter(u => C(b.cards[u]).atkMode)); },
    attackBonus(S, p) { const b = p.cb; return mode(p) === 'atk' ? (b.f.spent || 0) * (hasPw(p, 'orbwalk') ? 2 : 1) : 0; },
    blockBonus(S, p) { return mode(p) === 'def' ? (p.cb.f.spent || 0) : 0; },
    cost(S, p, u, d, c) { const b = p.cb; if (typeof c !== 'number') return;
      if ((b.f.zeroU || []).includes(u)) return 0;
      if (d.t === 'P' && (b.f.freePower || hasPw(p, 'constructionForm'))) return 0;
      if (d.gem && b.f.freeGems) return 0; },
    onPlay(S, p, d, u, ctx) { const b = p.cb; b.f.played = (b.f.played || 0) + 1; b.f.canShift = false;
      if (d.t === 'P' && b.f.freePower) b.f.freePower = 0;
      if (d.t === 'P' && hasPw(p, 'constructionForm') && !d.pw.constructionForm) addBlock(S, p, 1);
      if (d.gem) { if (b.f.freeGems) b.f.freeGems--; const gb = pwSum(p, 'gemBlock'); if (gb) addBlock(S, p, gb); }
      if (d.socket && !b.sockets[u] && b.gemPending.length) b.sockets[u] = b.gemPending.shift();
      const ge = gemEffects(p, u); if (ge) { queue(S, p, ge, ctx); if (d.bauble) queue(S, p, ge, ctx); if (d.pw && d.pw.crystal) b.crystalGem = b.sockets[u]; if (d.pw && d.pw.floatingOrbs) b.floatGem = b.sockets[u]; }
      if (d.basic === 'str' && b.crystalGem && GEM[b.crystalGem]) queue(S, p, GEM[b.crystalGem], ctx); },
    preventLoss(S, p) { const b = p.cb; const id = b.powers.find(x => C(x).pw.armored); if (!id) return false; b.vigor = Math.min(6, (b.vigor || 0) + C(id).pw.armored); b.powers = b.powers.filter(x => x !== id); return true; },
    action(S, p, a) { const b = p.cb;
      if (a === 'spend' && b.vigor > 0) { b.vigor--; b.f.spent = (b.f.spent || 0) + 1; }
      if (a === 'shift' && b.f.canShift && !b.lockMode) { shiftMode(S, p); b.f.canShift = false; } },
    ui(S, p) { const b = p.cb, m = mode(p), bd = BOARDS.GU;
      const btn = (b.vigor ? `<button class="hres mir" data-a="heroact" data-v="spend">🔥${b.vigor}<small>ausgeben</small></button>` : '') + (b.f.spent ? `<span class="hres">Ausgegeben ${b.f.spent}</span>` : '') +
        (b.f.canShift ? `<button class="hres" data-a="heroact" data-v="shift">⇄ Modus</button>` : '');
      return { marks: [{ x: bd.modes[m][0], y: bd.modes[m][1], cube: 'energy' }], imgPanel: btn, panel: `<span class="hres">${m === 'atk' ? '⚔ Angriff' : '🛡 Verteidigung'}</span>` + btn }; },
  };
  EXT.gu_zeroNext = (S, p, it, e, b) => { b.zeroNext = (b.f.keepU || []).slice(-1); return true; };
})();
