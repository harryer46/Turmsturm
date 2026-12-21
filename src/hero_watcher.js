/* =====================================================================
   HELDIN „SEHERIN“ (Code WA) – nur Mechanik, neutrale IDs (Basis-Mod).
   Start 2192 (verb. 2206) · Belohnung 3160 (verb. 3167) · Selten 3161 (verb. 3166)
   Stances: neutral / calm (Calm) / wrath (Wrath) · Miracle = Marke für +1 Energie
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('WA', '2192', '2206'), rw = heroAdder('WA', '3160', '3167'), rr = heroAdder('WA', '3161', '3166', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  const stance = s => E('stance', 0, { s }), mir = n => E('miracle', n);

  [0, 1, 2, 3].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));
  [4, 5, 6, 7].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));
  st(8, { t: 'S', c: 2, e: [E('blockAny', 2), stance('calm')] }, { e: [E('blockAny', 3), stance('calm')] });
  st(9, { t: 'A', c: 2, e: [E('dmg', 2), stance('wrath')] }, { c: 1 });

  pair(0, { t: 'S', c: 1, exhaust: 1, e: [mir(2)] }, { e: [mir(3)] });
  pair(2, { t: 'A', c: 0, e: [E('aoe', 1)] }, { e: [E('aoe', 2)] });
  rw(4, { t: 'A', c: 1, e: [E('dmgPerMiracle', 2, { per: 1 })] }, { e: [E('dmgPerMiracle', 2, { per: 2 })] });
  rw(5, { t: 'P', c: 2, pw: { wrathDmg: 1 } }, { pw: { wrathDmg: 2 } });
  pair(6, { t: 'A', c: 0, e: [E('dieSplitW', 0, { lo: [E('dmg', 1), E('scry', 1)], hi: [E('dmg', 1), E('block', 1)] })] },
    { e: [E('dieSplitW', 0, { lo: [E('dmg', 2), E('scry', 2)], hi: [E('dmg', 2), E('block', 1)] })] });
  pair(8, { t: 'S', c: 0, retain: 1, exhaust: 1, e: [stance('wrath')] }, { e: [stance('wrath'), E('draw', 1)] });
  pair(10, { t: 'S', c: 1, retain: 1, exhaust: 1, e: [stance('calm')] }, { c: 0 });
  pair(12, { t: 'S', c: 1, e: [E('block', 2), stance('neutral')] }, { e: [E('block', 3), stance('neutral')] });
  pair(14, { t: 'A', c: 1, e: [E('dmg', 2), stance('neutral')] }, { e: [E('dmg', 3), stance('neutral')] });
  pair(16, { t: 'A', c: 0, e: [E('flurry', 1, { extra: 1 })] }, { e: [E('flurry', 1, { extra: 2 })] });
  pair(18, { t: 'S', c: 1, e: [E('block', 2), E('scry', 3)] }, { e: [E('block', 3), E('scry', 5)] });
  pair(20, { t: 'A', c: 1, e: [E('dmg', 1), E('scry', 2), E('draw', 1)] }, { e: [E('dmg', 2), E('scry', 3), E('draw', 1)] });
  pair(22, { t: 'S', c: 2, retain: 1, e: [E('blockAny', 3)] }, { e: [E('blockAny', 4)] });
  pair(24, { t: 'A', c: 1, retain: 1, e: [E('hits', [1, 1])] }, { e: [E('hits', [1, 1, 1])] });
  pair(26, { t: 'S', c: 0, e: [E('block', 1), E('blockIf', 1, { cond: 'wrath' })] }, { e: [E('block', 1), E('blockIf', 2, { cond: 'wrath' })] });
  pair(28, { t: 'T', c: 0, ticket: 1 }, {});
  rw(30, { t: 'A', c: 2, e: [E('wallop', 2)] }, { e: [E('wallop', 3)] });
  rw(31, { t: 'S', c: 1, e: [mir(1), E('draw', 2), E('noDraw', 1)] }, { e: [mir(2), E('draw', 2), E('noDraw', 1)] });
  rw(32, { t: 'S', c: 1, e: [E('block', 1), mir(1)] }, { e: [E('block', 2), mir(1)] });
  rw(33, { t: 'A', c: 2, playIf: 'onlyAttack', e: [E('dmg', 6)] }, { e: [E('dmg', 8)] });
  rw(34, { t: 'P', c: 1, pw: { foresight: 3 } }, { pw: { foresight: 4 } });
  rw(35, { t: 'A', c: 1, e: [E('dmg', 2), E('ifStance', 0, { s: 'wrath', then: [stance('calm')] })] }, { e: [E('dmg', 3), E('ifStance', 0, { s: 'wrath', then: [stance('calm')] })] });
  rw(36, { t: 'A', c: 1, e: [E('dmg', 2), stance('wrath'), E('selfToTop', 1)] }, { e: [E('hits', [1, 1]), stance('wrath'), E('selfToTop', 1)] });
  rw(37, { t: 'A', c: 2, e: [E('choose', 0, { opts: [[E('dmg', 3)], [E('copyOther', 0)]] })] }, { e: [E('choose', 0, { opts: [[E('dmg', 4)], [E('copyOther', 0)]] })] });
  rw(38, { t: 'S', c: 1, e: [E('ifStance', 0, { s: 'calm', then: [E('draw', 3)], else: [stance('calm')] })] }, { e: [E('ifStance', 0, { s: 'calm', then: [E('draw', 4)], else: [stance('calm')] })] });
  rw(39, { t: 'S', c: 1, e: [E('ifStance', 0, { s: 'wrath', then: [E('vuln', 1)], else: [stance('wrath')] })] }, { e: [E('ifStance', 0, { s: 'wrath', then: [E('aoeVuln', 1)], else: [stance('wrath')] })] });
  rw(40, { t: 'P', c: 1, pw: { scryBlock: 1 } }, { pw: { scryBlock: 2 } });
  rw(41, { t: 'A', c: 2, retain: 1, e: [E('sands', 3, { per: 2 })] }, { e: [E('sands', 3, { per: 3 })] });
  rw(42, { t: 'S', c: 1, retain: 1, e: [E('block', 1), E('blockIfRetained', 2)] }, { e: [E('block', 2), E('blockIfRetained', 2)] });
  rw(43, { t: 'S', c: 2, e: [E('block', 2), E('nextAttackFreeSelf', 1)] }, { e: [E('blockAny', 3), E('nextAttackFreeSelf', 1)] });
  rw(44, { t: 'P', c: 1, pw: { hymn: 1 } }, { pw: { hymn: 2 } });
  rw(45, { t: 'P', c: 1, pw: { rushdown: 2 } }, { pw: { rushdown: 3 } });
  rw(46, { t: 'P', c: 1, pw: { likeWater: 1 } }, { pw: { likeWater: 2 } });
  rw(47, { t: 'P', c: 1, pw: { fortress: 1 } }, { pw: { fortress: 2 } });
  rw(48, { t: 'P', c: 2, pw: { study: 2 } }, { c: 1 });
  rw(49, { t: 'A', c: 1, e: [E('dmg', 2), E('blockPerMiracle', 1)] }, { e: [E('dmg', 3), E('blockPerMiracle', 1)] });
  rw(50, { t: 'A', c: 1, e: [E('dmg', 2), E('ifStance', 0, { s: 'calm', then: [E('weak', 1)] })] }, { e: [E('dmg', 2), E('ifStance', 0, { s: 'calm', then: [E('weak', 2)] })] });
  rw(51, { t: 'A', c: 1, e: [E('aoeHits', [1, 1]), E('noMorePlays', 0)] }, { e: [E('aoeHits', [1, 1, 1]), E('noMorePlays', 0)] });
  rw(52, { t: 'S', c: 1, e: [E('cardToHandFrom', 0, { pile: 'disc', retain: 1, why: 'Karte aus dem Ablagestapel nehmen und behalten' }), stance('calm'), E('noMorePlays', 0)] },
    { e: [E('cardToHandFrom', 0, { pile: 'disc', retain: 1, why: 'Karte aus dem Ablagestapel nehmen und behalten' }), E('cardToHandFrom', 0, { pile: 'disc', retain: 1, why: 'Zweite Karte nehmen und behalten' }), stance('calm'), E('noMorePlays', 0)] });
  rw(53, { t: 'A', c: 0, weave: 5, e: [E('dmg', 1)] }, { weave: 6, e: [E('dmg', 2)] });
  rw(54, { t: 'A', c: 2, e: [E('dmgAsk', 3), E('dmgAsk', 3)] }, { e: [E('dmgAsk', 4), E('dmgAsk', 4)] });
  rw(55, { t: 'S', c: 1, e: [E('draw', 2), stance('neutral')] }, { e: [E('draw', 3), stance('neutral')] });
  rw(56, { t: 'A', c: 2, retain: 1, e: [E('dmg', 2), E('dmgIfRetained', 3)] }, { e: [E('dmg', 2), E('dmgIfRetained', 5)] });
  rw(57, { t: 'A', c: 1, e: [E('dmg', 1), E('ifStance', 0, { s: 'wrath', then: [E('vuln', 1)] })] }, { e: [E('dmg', 2), E('ifStance', 0, { s: 'wrath', then: [E('vuln', 1)] })] });
  rw(58, { t: 'S', c: 'X', exhaust: 1, e: [E('tempStrX', 0)] }, { exhaust: 0 });
  rw(59, { t: 'S', c: 'X', exhaust: 1, e: [E('miracleX', 1)] }, { retain: 1 });

  rr(0, { t: 'P', c: 1, pw: { devotion: 3 } }, { pw: { devotion: 4 } });
  rr(1, { t: 'P', c: 3, pw: { omega: 5 } }, { pw: { omega: 6 } });
  rr(2, { t: 'S', c: 0, exhaust: 1, e: [mir(2)] }, { e: [mir(3)] });
  rr(3, { t: 'S', c: 1, ethereal: 1, e: [E('judgment', 7)] }, { ethereal: 0, retain: 1, e: [E('judgment', 8)] });
  rr(4, { t: 'S', c: 2, exhaust: 1, e: [E('blasphemy', 0)] }, { retain: 1 });
  rr(5, { t: 'S', c: 1, exhaust: 1, e: [E('draw', 5)] }, { c: 0 });
  rr(6, { t: 'A', c: 3, e: [1, 2, 3, 4, 5].map(() => E('dmgAsk', 1)) }, { e: [1, 2, 3, 4, 5, 6].map(() => E('dmgAsk', 1)) });
  rr(7, { t: 'S', c: 2, exhaust: 1, e: [E('blockPerHand', 1)] }, { exhaust: 0 });
  rr(8, { t: 'S', c: 3, exhaust: 1, e: [E('choose', 0, { opts: [[E('str', 1)], [E('block', 10)], [mir(4)]] })] }, { e: [E('choose', 0, { opts: [[E('str', 2)], [E('block', 15)], [mir(5)]] })] });
  rr(9, { t: 'S', c: 3, exhaust: 1, e: [E('vault', 0)] }, { c: 2 });
  rr(10, { t: 'A', c: 1, e: [E('dmgPerMiracle', 0, { per: 2 })] }, { e: [E('dmgPerMiracle', 0, { per: 3 })] });
  rr(11, { t: 'P', c: 2, pw: { startMiracle: 1 } }, { pw: { startMiracle: 2 } });
  rr(12, { t: 'P', c: 1, pw: { establish: 1 } }, { pw: { establish: 2 } });
  rr(13, { t: 'S', c: 3, exhaust: 1, e: [E('omni', 0)] }, { c: 2 });
  rr(14, { t: 'P', c: 'X', pw: {}, e: [E('blade', 1)] }, { e: [E('blade', 2)] });

  CHARS.WA = { label: 'Seherin', hp: 9, energy: 3, maxBlock: 20, color: '#7d4bc4', blurb: '9 LP · Kampfstart: 1 Miracle · Calm & Wrath',
    start: [mir(1)], starter: idRange('2192', 10), reward: idRange('3160', 60), rare: idRange('3161', 15) };
  BOARDS.WA = { mod: 'base', guid: '60b3de', ratio: 2398 / 1205, energy: { x0: 0.0619, dx: 0.0512, y: 0.194, min: 0, max: 6 },
    block: { x0: 0.0619, dx: 0.0512, y: 0.495, min: 0, max: 10 }, hp: { x0: 0.0636, dx: 0.0641, y: 0.80, min: 1, max: 9 },
    stances: { calm: [0.771, 0.727], neutral: [0.852, 0.727], wrath: [0.933, 0.727] } };

  function enter(S, p, s) { const b = p.cb; const old = b.stance || 'neutral'; if (old === s) return;
    if (old === 'calm') b.energy = Math.min(6, b.energy + 2);
    b.stance = s; b.f.switched = 1;
    const mf = pwSum(p, 'fortress'); if (mf) addBlock(S, p, mf);
    if (s === 'wrath' && !b.f.rushed) { const r = pwSum(p, 'rushdown'); if (r) { b.f.rushed = 1; drawCards(S, p, r); } } }
  const miracles = p => p.cb.miracles || 0;
  Object.assign(EXT, {
    stance(S, p, it, e) { enter(S, p, e.s); return true; },
    miracle(S, p, it, e, b) { b.miracles = Math.min(5, miracles(p) + e.n); return true; }, // Regel: höchstens 5 Miracle
    miracleX(S, p, it, e, b, ctx) { b.miracles = Math.min(5, miracles(p) + (ctx.x || 0) + e.n); return true; },
    ifStance(S, p, it, e, b, ctx) { const l = (b.stance || 'neutral') === e.s ? e.then : e.else; if (l) queue2front(p, l, ctx); return true; },
    dmgPerMiracle(S, p, it, e) { it.e = { k: 'dmg', n: e.n + e.per * miracles(p) }; return doEffect(S, p, it); },
    blockPerMiracle(S, p, it, e) { blockFromCard(S, p, e.n * miracles(p)); return true; },
    dieSplitW(S, p, it, e, b, ctx) { queue2front(p, S.combat.die >= 4 ? e.hi : e.lo, ctx); return true; },
    flurry(S, p, it, e, b) { const h = [e.n]; if (b.f.switched) for (let i = 0; i < e.extra; i++) h.push(1); it.e = { k: 'hits', n: h }; return doEffect(S, p, it); },
    wallop(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx); if (!t) return false; if (t.none) return true; const hp = t.hp; attack(S, p, t, [e.n], ctx); blockFromCard(S, p, Math.max(0, hp - t.hp)); return true; },
    copyOther(S, p, it, e, b) { const o = S.players.find(x => x !== p && x.cb && x.cb.f.lastA); if (!o) return true; const u = S.uid++; b.cards[u] = o.cb.f.lastA; b.hand.push(u); playCard(S, p, u, null, { free: true, nested: true, vanish: true }); return true; },
    sands(S, p, it, e, b, ctx) { it.e = { k: 'dmg', n: e.n + e.per * b.hand.filter(u => u !== ctx.src && C(b.cards[u]).retain).length }; return doEffect(S, p, it); },
    blockIfRetained(S, p, it, e, b, ctx) { if ((b.retainedU || []).includes(ctx.src)) blockFromCard(S, p, e.n); return true; },
    dmgIfRetained(S, p, it, e, b, ctx) { if ((b.retainedU || []).includes(ctx.src)) { it.e = { k: 'dmg', n: e.n }; return doEffect(S, p, it); } return true; },
    dmgAsk(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Ziel wählen', true); if (!t) return false; if (!t.none) attack(S, p, t, [e.n], ctx); return true; },
    tempStrX(S, p, it, e, b, ctx) { b.tmpStr += (ctx.x || 0); return true; },
    judgment(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Richturteil über …'); if (!t) return false; if (!t.none && t.hp <= e.n) { t.hp = 0; if (!t.gone) killEnemy(S, t); } return true; }, // regulär sterben lassen (Todes-Effekte)
    blasphemy(S, p, it, e, b) { b.f.thriceA = true; const d = b.draw.splice(0); d.forEach(u => exhaust(S, p, u)); return true; },
    blockPerHand(S, p, it, e, b, ctx) { blockFromCard(S, p, e.n * b.hand.filter(u => u !== ctx.src).length); return true; },
    vault(S, p, it, e, b, ctx) { const out = b.hand.filter(u => u !== ctx.src && !C(b.cards[u]).retain); b.hand = b.hand.filter(u => !out.includes(u)); out.forEach(u => { b.disc.push(u); discarded(S, p, u); }); drawCards(S, p, 5); b.energy = Math.min(6, b.energy + 3); return true; },
    omni(S, p, it, e, b) { const only = b.draw.filter(u => ['A', 'S'].includes(C(b.cards[u]).t)); if (!only.length) return true;
      if (ask(p, it, { kind: 'draw', why: 'Angriff oder Fertigkeit suchen (wird 2× gespielt)', only })) return false;
      const u = it.ans; b.draw = shuffle(S, b.draw.filter(x => x !== u)); const c = S.uid++; b.cards[c] = b.cards[u]; b.hand.push(c, u);
      playCard(S, p, c, null, { free: true, nested: true, vanish: true }); playCard(S, p, u, null, { free: true, nested: true, exhaust: true }); return true; },
    blade(S, p, it, e, b, ctx) { b.blade = (b.blade || 0) + (ctx.x || 0) + e.n; return true; },
  });
  HOOKS.WA = {
    startCombat(S, p) { const b = p.cb; b.stance = 'neutral'; b.miracles = 0; b.blade = 0; },
    beforeDraw(S, p) { const n = pwSum(p, 'foresight'); if (n) queue(S, p, [E('scry', n)], {}); },
    startRound(S, p) { const b = p.cb;
      const sm = pwSum(p, 'startMiracle'); if (sm) b.miracles = Math.min(5, miracles(p) + sm);
      if ((b.stance) === 'calm' && pwSum(p, 'study')) drawCards(S, p, pwSum(p, 'study'));
      const dv = b.powers.find(id => C(id).pw.devotion); if (dv) { b.devo = (b.devo || 0) + 1; b.miracles = Math.min(5, miracles(p) + 1); drawCards(S, p, 1); if (b.devo >= C(dv).pw.devotion) { b.powers = b.powers.filter(x => x !== dv); b.devo = 0; } } },
    endTurn(S, p) { const b = p.cb;
      if (b.stance === 'calm' && pwSum(p, 'likeWater')) addBlock(S, p, pwSum(p, 'likeWater'));
      const h = pwSum(p, 'hymn'); if (h) queue(S, p, [{ k: 'aoeRow', n: h + (b.stance === 'wrath' ? h : 0) }], {});
      const om = pwSum(p, 'omega'); if (om) queue(S, p, [{ k: 'aoeRow', n: om }], {});
      if (b.stance === 'wrath') hurtPlayer(S, p, 1); },
    attackBonus(S, p, ctx) { const b = p.cb; let n = 0; if (b.stance === 'wrath') n += 1 + pwSum(p, 'wrathDmg'); if (ctx.basic === 'str') n += b.blade || 0; return n; },
    cost(S, p, u, d, c) { const b = p.cb; const n = pwSum(p, 'establish'); if (n && typeof c === 'number' && (b.retainedU || []).includes(u)) return Math.max(0, c - n); },
    onPlay(S, p, d, u) { if (d.t === 'A' && p.cb.cards[u]) p.cb.f.lastA = p.cb.cards[u]; },
    onScry(S, p) { const n = pwSum(p, 'scryBlock'); if (n) addBlock(S, p, n); },
    onScryDiscard(S, p, u) { const d = C(p.cb.cards[u]); if (!d.weave) return; const t = rowEnemies(S, rowOf(S, p)).sort((a, c) => a.hp - c.hp)[0] || aliveEnemies(S)[0];
      p.cb.disc = p.cb.disc.filter(x => x !== u); p.cb.hand.push(u); if (t) attack(S, p, t, [(d.e[0].n || 1) + d.weave], {}); p.cb.hand = p.cb.hand.filter(x => x !== u); p.cb.disc.push(u); },
    action(S, p, a) { const b = p.cb; if (a === 'miracle' && miracles(p) > 0) { b.miracles--; b.energy = Math.min(6, b.energy + 1); } },
    ui(S, p) { const b = p.cb, s = b.stance || 'neutral', pos = BOARDS.WA.stances[s];
      const lab = { calm: 'Calm', neutral: 'Neutral', wrath: 'Wrath' }[s];
      return { marks: [{ x: pos[0], y: pos[1], cube: 'energy' }],
        imgPanel: miracles(p) ? `<button class="hres mir" data-a="heroact" data-v="miracle">✨${miracles(p)}<small>+⚡</small></button>` : '',
        panel: `<span class="hres stance-${s}">${lab}</span>` + (miracles(p) ? `<button class="hres mir" data-a="heroact" data-v="miracle">✨${miracles(p)}<small>+⚡</small></button>` : '') }; },
  };
})();
