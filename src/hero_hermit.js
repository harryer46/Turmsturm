/* =====================================================================
   HELD „REVOLVERHELD“ (Code HE) – nur Mechanik, neutrale IDs (Downfall-Mod).
   Start 37 (verb. 27) · Belohnung 47 (verb. 41) · Selten 86 (verb. 01)
   Kammer: bis zu 2 geladene Karten (bleiben liegen). Aus der Kammer gespielt → „Dead On“-Bonus.
   Schnellfeuer: Karte wirkt ein weiteres Mal.
   ===================================================================== */
'use strict';
(function () {
  const st = heroAdder('HE', '37', '27'), rw = heroAdder('HE', '47', '41'), rr = heroAdder('HE', '86', '01', { rare: 1 });
  const pair = (a, base, up) => { rw(a, base, up); rw(a + 1, base, up); };
  const DO = (then) => E('deadOn', 0, { then }), load = (n, upTo) => E('load', n || 1, { upTo: upTo ? 1 : 0 });

  st(0, { t: 'S', c: 0, retain: 1, e: [load(1)] }, { e: [load(2, 1)] });
  [1, 2, 3, 4, 5].forEach(i => st(i, { t: 'A', c: 1, basic: 'str', strike: 1, e: [E('dmg', 1)] }, { e: [E('dmg', 2)] }));
  st(6, { t: 'A', c: 2, deadOnCard: 1, e: [E('dmgDO', 2, { mode: 'block' })] }, { e: [E('dmgDO', 3, { mode: 'block' })] });
  [7, 8, 9, 10].forEach(i => st(i, { t: 'S', c: 1, basic: 'def', e: [E('block', 1)] }, { e: [E('blockAny', 2)] }));

  rw(0, { t: 'S', c: 1, exhaust: 1, e: [load(1), E('rapidNext', 1)] }, { exhaust: 0 });
  rw(1, { t: 'S', c: 2, rapid: 1, e: [E('block', 1), E('weak', 1)] }, { e: [E('block', 2), E('weak', 1)] });
  rw(2, { t: 'S', c: 3, exhaust: 1, lessPerChamberAttack: 1, e: [E('str', 1)] }, { c: 2 });
  pair(3, { t: 'A', c: 1, deadOnCard: 1, e: [E('dmg', 2), DO([E('energy', 1), load(1)])] }, { e: [E('dmg', 3), DO([E('energy', 1), load(1)])] });
  pair(5, { t: 'A', c: 0, e: [E('aoeCurse', 1)] }, { e: [E('aoeCurse', 2)] });
  pair(7, { t: 'A', c: 1, e: [E('dmg', 1), E('draw', 1), load(1)] }, { e: [E('dmg', 1), E('draw', 2), load(1)] });
  pair(9, { t: 'A', c: 2, e: [E('dmg', 3), E('mayLoadSelf', 0)] }, { e: [E('dmg', 4), E('mayLoadSelf', 0)] });
  pair(11, { t: 'A', c: 2, rapid: 1, e: [E('dmg', 1), E('block', 1)] }, { e: [E('dmg', 2), E('block', 1)] });
  pair(13, { t: 'A', c: 2, deadOnCard: 1, e: [DO([E('dmg', 5)])] }, { e: [DO([E('dmg', 7)])] });
  pair(15, { t: 'A', c: 1, rapid: 1, e: [E('dmg', 1)] }, { rapid: 2 });
  pair(17, { t: 'A', c: 1, exhaust: 1, e: [E('dmg', 2), E('fireChamber', 1)] }, { e: [E('dmg', 4), E('fireChamber', 1)] });
  pair(19, { t: 'S', c: 1, e: [E('block', 2), E('blockIfCurseCh', 1)] }, { e: [E('block', 3), E('blockIfCurseCh', 1)] });
  pair(21, { t: 'S', c: 1, e: [E('draw', 2), load(1)] }, { e: [E('draw', 3), load(1)] });
  pair(23, { t: 'S', c: 1, e: [E('block', 1), E('tempStr', 1)] }, { e: [E('block', 2), E('tempStr', 1)] });
  pair(25, { t: 'S', c: 2, deadOnCard: 1, deadOnCost0: 1, e: [E('block', 2)] }, { e: [E('block', 3)] });
  pair(27, { t: 'S', c: 0, exhaust: 1, e: [E('block', 1), load(1)] }, { exhaust: 0 });
  pair(29, { t: 'S', c: 2, e: [E('block', 3), load(1)] }, { e: [E('block', 4), load(1)] });
  rw(31, { t: 'C', c: 0, unplayable: 1, onLoad: [E('block', 3)] }, {});
  rw(32, { t: 'C', c: 0, unplayable: 1, onLoad: [E('grudge', 2)] }, {});
  rw(33, { t: 'C', c: 0, unplayable: 1, onLoad: [{ k: 'aoeRow', n: 2 }] }, {});
  rw(34, { t: 'C', c: 0, unplayable: 1, onLoad: [E('tempStr', 1)] }, {});
  rw(35, { t: 'C', c: 0, unplayable: 1, onLoad: [E('weak', 1), E('vuln', 1)] }, {});
  pair(36, { t: 'T', c: 0, ticket: 1 }, {});
  rw(38, { t: 'P', c: 1, pw: { chamberSlot: 1 }, e: [load(1)] }, { e: [load(9, 1)] });
  rw(39, { t: 'P', c: 2, pw: { endLoad: 1 } }, { c: 1 });
  rw(40, { t: 'A', c: 'X', rapid: 1, e: [E('dmgX', 0)] }, { e: [E('dmgX', 1)] });
  rw(41, { t: 'A', c: 1, deadOnCard: 1, e: [E('dmg', 2), DO([E('vuln', 1)])] }, { e: [E('dmg', 3), DO([E('vuln', 1)])] });
  rw(42, { t: 'A', c: 1, rapidIfCurse: 1, e: [E('dmg', 2)] }, { e: [E('dmg', 3)] });
  rw(43, { t: 'A', c: 2, e: [E('dmgPerCurse', 2, { per: 3 })] }, { e: [E('dmgPerCurse', 2, { per: 4 })] });
  rw(44, { t: 'A', c: 1, exhaust: 1, deadOnCard: 1, e: [E('dmgDO', 2, { mode: 'draw' })] }, { exhaust: 0 });
  rw(45, { t: 'A', c: 3, rapid: 1, lessPerStarter: 1, e: [E('aoe', 1)] }, { e: [E('aoe', 2)] });
  rw(46, { t: 'A', c: 2, deadOnCard: 1, e: [E('dmg', 2), DO([E('str', 1)])] }, { e: [E('dmg', 3), DO([E('str', 1)])] });
  rw(47, { t: 'A', c: 3, lessPerAttackPlayed: 1, e: [E('dmg', 3), E('block', 1)] }, { e: [E('dmg', 4), E('block', 1)] });
  rw(48, { t: 'P', c: 1, pw: { overwhelm: 2 } }, { c: 0 });
  rw(49, { t: 'P', c: 1, pw: { showdown: 1 } }, { c: 0 });
  rw(50, { t: 'P', c: 2, pw: { determination: 1 } }, { c: 1 });
  rw(51, { t: 'P', c: 1, pw: { maintenance: 1 } }, { c: 0 });
  rw(52, { t: 'P', c: 1, pw: { loneWolf: 1 } }, { pw: { loneWolf: 2 } });
  rw(53, { t: 'P', c: 2, pw: { shadowCloak: 2 } }, { pw: { shadowCloak: 3 } });
  rw(54, { t: 'P', c: 1, pw: { calledShot: 1 } }, { c: 0 });
  rw(55, { t: 'P', c: 1, pw: { blackWind: 1 } }, { c: 0 });
  rw(56, { t: 'S', c: 1, e: [E('block', 2), E('discardChamber', 1), load(2, 1)] }, { e: [E('block', 3), E('discardChamber', 1), load(2, 1)] });
  rw(57, { t: 'S', c: 1, rapidPerCurse: 1, e: [E('block', 1), E('draw', 1)] }, { e: [E('block', 2), E('draw', 1)] });
  rw(58, { t: 'S', c: 2, exhaust: 1, lessPerChamberAttack: 1, e: [E('vuln', 1)] }, { e: [E('vuln', 2)] });
  rw(59, { t: 'S', c: 1, exhaust: 1, e: [E('loadFromDisc', 1)] }, { exhaust: 0 });
  rw(60, { t: 'S', c: 1, exhaust: 1, e: [E('fireAll', 0)] }, { c: 0 });
  rw(61, { t: 'S', c: 1, e: [E('drawAny', 3)] }, { e: [E('drawAny', 4)] });

  rr(0, { t: 'C', c: 0, unplayable: 1 }, {});
  rr(1, { t: 'A', c: 1, deadOnCard: 1, e: [E('dmg', 2), DO([E('cheat', 1)])] }, { e: [E('dmg', 2), DO([E('cheat', 2)])] });
  rr(2, { t: 'A', c: 3, magnum: 1, e: [E('dmg', 2), E('discardHand', 0)] }, { e: [E('dmg', 3), E('discardHand', 0)] });
  rr(3, { t: 'A', c: 2, exhaust: 1, e: [E('aoe', 3), E('aoeVuln', 1)] }, { e: [E('aoe', 5), E('aoeVuln', 1)] });
  rr(4, { t: 'A', c: 4, lessPerCurse: 1, e: [E('aoe', 7)] }, { e: [E('aoe', 9)] });
  rr(5, { t: 'A', c: 1, deadOnCard: 1, e: [E('dmgDO', 2, { mode: 'quad' })] }, { e: [E('dmgDO', 3, { mode: 'quad' })] });
  rr(6, { t: 'A', c: 1, e: [E('roulette', 0)] }, { e: [E('roulette', 1)] });
  rr(7, { t: 'P', c: 2, pw: { noHolds: 1 } }, { c: 1 });
  rr(8, { t: 'P', c: 3, pw: { eternalForm: 1 } }, { c: 2 });
  rr(9, { t: 'P', c: 2, pw: { highNoon: 1 } }, { pw: { highNoon: 2 } });
  rr(10, { t: 'P', c: 2, pw: { snipe: 1 } }, { c: 1 });
  rr(11, { t: 'S', c: 1, e: [E('block', 2), E('mayLoadSelf', 0)] }, { e: [E('block', 3), E('mayLoadSelf', 0)] });
  rr(12, { t: 'S', c: 2, e: [E('vuln', 2), E('bounty', 1)] }, { e: [E('vuln', 3), E('bounty', 1)] });
  rr(13, { t: 'S', c: 0, exhaust: 1, e: [E('draw', 2), load(2, 1)] }, { e: [E('draw', 3), load(2, 1)] });
  rr(14, { t: 'P', c: 1, pw: { smokingBarrel: 3 } }, { pw: { smokingBarrel: 4 } });
  rr(15, { t: 'P', c: 2, pw: { combo: 2 } }, { pw: { combo: 3 } });

  CHARS.HE = { label: 'Revolverheld', hp: 9, energy: 3, maxBlock: 20, color: '#d2691e', blurb: '9 LP · Kammer laden · Dead On & Schnellfeuer',
    start: [E('draw', 1), load(1)], starter: idRange('37', 11), reward: idRange('47', 62), rare: idRange('86', 16) };
  BOARDS.HE = { mod: 'df', guid: '63f2c4', ratio: 2398 / 1205, energy: { x0: 0.0629, dx: 0.0513, y: 0.295, min: 0, max: 6 },
    block: { x0: 0.0629, dx: 0.0513, y: 0.58, min: 0, max: 10 }, hp: { x0: 0.0635, dx: 0.0641, y: 0.863, min: 1, max: 9 }, chamber: [[0.176, 0.03], [0.498, 0.03]] };

  const slots = p => 2 + pwSum(p, 'chamberSlot');
  const isCurse = (b, u) => C(b.cards[u]).t === 'C';
  const cursesHC = b => [...b.hand, ...b.chamber].filter(u => isCurse(b, u)).length;
  function loadCard(S, p, u) { const b = p.cb; b.hand = b.hand.filter(x => x !== u); b.disc = b.disc.filter(x => x !== u); b.chamber.push(u);
    const d = C(b.cards[u]); if (d.onLoad) queue2front(p, d.onLoad, {});
    if (d.deadOnCard) { const lw = pwSum(p, 'loneWolf'); if (lw) addBlock(S, p, lw); }
    if (d.t === 'C' && hasPw(p, 'determination') && !b.f.determ) { b.f.determ = 1; b.str = Math.min(8, b.str + 1); }
    return u; }
  function fire(S, p, u, free) { const b = p.cb; if (!b.chamber.includes(u)) return false; const d = C(b.cards[u]); if (d.unplayable || d.t === 'C') return false;
    b.chamber = b.chamber.filter(x => x !== u); b.hand.push(u); b.f.deadOnU = u;
    if (!free && !canPlay(S, p, u)) { b.hand = b.hand.filter(x => x !== u); b.chamber.push(u); b.f.deadOnU = null; return false; }
    playCard(S, p, u, null, free ? { free: true, nested: true } : {}); return true; }
  Object.assign(EXT, {
    load(S, p, it, e, b, ctx) { it.left = it.left == null ? e.n : it.left;
      if (it.ans != null && it.ans !== 'stop' && b.hand.includes(it.ans)) { loadCard(S, p, it.ans); it.left--; it.ans = undefined; }
      const only = b.hand.filter(u => u !== ctx.src); if (it.ans === 'stop' || it.left <= 0 || !only.length || b.chamber.length >= slots(p)) return true;
      if (ask(p, it, { kind: 'hand', why: `Karte in die Kammer laden (${b.chamber.length}/${slots(p)})`, only, canStop: !!e.upTo || it.left < e.n })) return false;
      return EXT.load(S, p, it, e, b, ctx); },
    loadFromDisc(S, p, it, e, b, ctx) { const only = b.disc.filter(u => u !== ctx.src); if (!only.length || b.chamber.length >= slots(p)) return true;
      if (ask(p, it, { kind: 'draw', why: 'Karte aus dem Ablagestapel laden', only })) return false; loadCard(S, p, it.ans); return true; },
    mayLoadSelf(S, p, it, e, b, ctx) { if (b.f.deadOnU === ctx.src || b.chamber.length >= slots(p) || !b.disc.includes(ctx.src)) return true;
      if (ask(p, it, { kind: 'choice', why: 'Diese Karte in die Kammer laden?', opts: ['Laden', 'Nein'] })) return false; if (+it.ans === 0) loadCard(S, p, ctx.src); return true; },
    deadOn(S, p, it, e, b, ctx) { if (b.f.deadOnU !== ctx.src) return true; queue2front(p, e.then, ctx);
      const cb = pwSum(p, 'combo'); if (cb && !b.f.combo) { b.f.combo = 1; queue(S, p, [E('draw', cb), load(1)], {}); } return true; },
    dmgDO(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx); if (!t) return false; if (t.none) return true; const dead = b.f.deadOnU === ctx.src, hp = t.hp;
      attack(S, p, t, [dead && e.mode === 'quad' && t.vuln ? e.n * 2 : e.n], ctx); const dealt = Math.max(0, hp - t.hp);
      if (dead && e.mode === 'block') blockFromCard(S, p, dealt); if (dead && e.mode === 'draw') drawCards(S, p, dealt); return true; },
    rapidNext(S, p, it, e, b) { b.f.rapidNext = (b.f.rapidNext || 0) + e.n; return true; },
    aoeCurse(S, p, it, e, b) { it.e = { k: 'aoe', n: e.n + (b.chamber.some(u => isCurse(b, u)) ? 1 : 0) }; return doEffect(S, p, it); },
    blockIfCurseCh(S, p, it, e, b) { if (b.chamber.some(u => isCurse(b, u))) blockFromCard(S, p, e.n); return true; },
    dmgPerCurse(S, p, it, e, b) { it.e = { k: 'dmg', n: e.n + e.per * cursesHC(b) }; return doEffect(S, p, it); },
    dmgX(S, p, it, e, b, ctx) { const n = (ctx.x || 0) + e.n; if (!n) return true; it.e = { k: 'dmg', n }; return doEffect(S, p, it); },
    fireChamber(S, p, it, e, b) { const only = b.chamber.filter(u => !C(b.cards[u]).unplayable && !isCurse(b, u)); if (!only.length) return true;
      if (ask(p, it, { kind: 'draw', why: 'Karte aus der Kammer gratis spielen', only })) return false; fire(S, p, it.ans, true); return true; },
    fireAll(S, p, it, e, b) { b.chamber.slice().forEach(u => fire(S, p, u, true)); return true; },
    discardChamber(S, p, it, e, b) { if (!b.chamber.length) return true; if (ask(p, it, { kind: 'draw', why: 'Karte aus der Kammer abwerfen', only: b.chamber.slice() })) return false;
      b.chamber = b.chamber.filter(x => x !== it.ans); b.disc.push(it.ans); return true; },
    discardHand(S, p, it, e, b, ctx) { const h = b.hand.filter(u => u !== ctx.src); b.hand = b.hand.filter(u => u === ctx.src); h.forEach(u => { b.disc.push(u); discarded(S, p, u); }); return true; },
    grudge(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, {}, 'Groll trifft …'); if (!t) return false; if (!t.none) damageEnemy(S, p, t, e.n + 2 * ((t.weak || 0) + (t.vuln || 0)), false); return true; },
    bounty(S, p, it, e, b, ctx) { const t = pickTarget(S, p, it, ctx, 'Steckbrief anheften an …'); if (!t) return false; if (!t.none) t.bounty = p.id; return true; },
    cheat(S, p, it, e) { let n = e.n; for (const o of S.players) for (const r of (o.relics || [])) { const R = RELICS[r.id]; if (n > 0 && R.die) { const eff = R.die[S.combat.die] || Object.values(R.die)[0]; if (eff && o.cb) { queue(S, o, eff, {}); n--; } } } return true; },
    roulette(S, p, it, e, b, ctx) { const d = S.combat.die, u = e.n; const T = { 1: [E('dmg', 1)], 2: [E('dmg', 2 + u), E('vuln', 1)], 3: [E('dmg', 2 + u), E('block', 2 + u)], 4: [E('aoe', 2 + u)], 5: [E('dmg', 2 + u), E('weak', 1)], 6: [E('dmg', 6 + 3 * u)] };
      queue2front(p, T[d], ctx); return true; },
  });
  function bountyCheck(S) { S.combat.enemies.forEach(t => { if (t.bounty && t.hp <= 0) { const o = S.players.find(x => x.id === t.bounty); t.bounty = 0; if (o && o.cb) { queue(S, o, [E('strAny', 1)], {}); pump(S, o); } } }); }
  HOOKS.HE = {
    startCombat(S, p) { p.cb.chamber = []; },
    startRound(S, p) { const b = p.cb; bountyCheck(S);
      if (hasPw(p, 'eternalForm')) queue(S, p, [load(1), { k: 'he_zeroLast' }], {});
      if (hasPw(p, 'calledShot') && b.chamber.length) queue(S, p, [{ k: 'he_called' }], {});
      const sb = pwSum(p, 'smokingBarrel'); if (sb && b.chamber.length) queue(S, p, [{ k: 'he_smoke', n: sb }], {});
      if (hasPw(p, 'snipe') && b.chamber.some(u => C(b.cards[u]).deadOnCard && C(b.cards[u]).t === 'A')) queue(S, p, [E('vuln', 1)], {}); },
    endTurn(S, p) { const n = pwSum(p, 'endLoad'); if (n) queue(S, p, [load(n)], {}); },
    afterAttack(S) { bountyCheck(S); },
    attackBonus(S, p, ctx) { return ctx.rapid && hasPw(p, 'showdown') ? pwSum(p, 'showdown') : 0; },
    extraTimes(S, p, d, u, ctx) { const b = p.cb; let n = (d.rapid || 0);
      if (d.rapidIfCurse && b.chamber.some(x => isCurse(b, x))) n += 1;
      if (d.rapidPerCurse) n += cursesHC(b);
      if (d.magnum) n += b.hand.filter(x => x !== u).length;
      const hn = pwSum(p, 'highNoon'); if (hn && (d.basic === 'str' || (hn > 1 && d.basic === 'def'))) n += 1;
      if (d.t === 'A' && b.f.rapidNext) { n += b.f.rapidNext; b.f.rapidNext = 0; }
      if (n > 0 && hasPw(p, 'noHolds')) n += pwSum(p, 'noHolds');
      if (n > 0) ctx.rapid = true; return n; },
    cost(S, p, u, d, c) { const b = p.cb; if (typeof c !== 'number') return;
      if ((b.f.zeroU || []).includes(u)) return 0;
      if (d.deadOnCost0 && b.f.deadOnU === u) return 0;
      if (d.basic === 'str' && hasPw(p, 'maintenance')) return 0;
      let r = c;
      if (d.lessPerChamberAttack) r -= b.chamber.filter(x => C(b.cards[x]).t === 'A').length;
      if (d.lessPerCurse) r -= cursesHC(b);
      if (d.lessPerStarter) r -= [...b.hand, ...b.chamber].filter(x => x !== u && ['str', 'def'].includes(C(b.cards[x]).basic)).length;
      if (d.lessPerAttackPlayed) r -= b.attacksPlayed || 0;
      return Math.max(0, r); },
    onPlay(S, p, d, u) { const b = p.cb; if (b.f.deadOnU !== u) b.f.deadOnU = null; const ov = pwSum(p, 'overwhelm'); if (ov && d.t === 'A' && (b.attacksPlayed || 0) >= 2 && !b.f.overw) { b.f.overw = 1; drawCards(S, p, ov); } },
    action(S, p, a, v) { const b = p.cb;
      if (a === 'fire') fire(S, p, +v);
      if (a === 'cloak' && hasPw(p, 'shadowCloak') && !b.f.cloak) { const u = [...b.hand, ...b.chamber].find(x => isCurse(b, x)); if (u != null) { b.f.cloak = 1; b.hand = b.hand.filter(x => x !== u); b.chamber = b.chamber.filter(x => x !== u); b.disc.push(u); addBlock(S, p, pwSum(p, 'shadowCloak')); } }
      if (a === 'wind' && hasPw(p, 'blackWind') && !b.f.wind && b.chamber.length) { b.f.wind = 1; const u = b.chamber.shift(); b.disc.push(u); queue(S, p, [load(1)], {}); } },
    ui(S, p) { const b = p.cb;
      const btn = (hasPw(p, 'shadowCloak') && !b.f.cloak && cursesHC(b) ? `<button class="hres" data-a="heroact" data-v="cloak">Curse → 🛡</button>` : '') +
        (hasPw(p, 'blackWind') && !b.f.wind && b.chamber.length ? `<button class="hres" data-a="heroact" data-v="wind">Kammer tauschen</button>` : '');
      return { chamber: b.chamber.map(u => ({ u, id: b.cards[u] })), slots: slots(p), imgPanel: btn, panel: `<span class="hres">Kammer ${b.chamber.length}/${slots(p)}</span>` + btn }; },
  };
  Object.assign(EXT, {
    he_zeroLast(S, p, it, e, b) { const u = b.chamber[b.chamber.length - 1]; if (u != null) b.f.zeroU = (b.f.zeroU || []).concat([u]); return true; },
    he_called(S, p, it, e, b) { if (!b.chamber.length) return true; if (ask(p, it, { kind: 'draw', why: 'Kammer-Karte wählen: kostet diesen Zug 0', only: b.chamber.slice() })) return false; b.f.zeroU = (b.f.zeroU || []).concat([it.ans]); return true; },
    he_smoke(S, p, it, e, b) { if (!b.chamber.length) return true; if (ask(p, it, { kind: 'draw', why: `Kammer-Karte abwerfen und ${e.n} ziehen? („Stopp“ = nein)`, only: b.chamber.slice(), canStop: true })) return false;
      if (it.ans !== 'stop') { b.chamber = b.chamber.filter(x => x !== it.ans); b.disc.push(it.ans); drawCards(S, p, e.n); } return true; },
  });
})();
