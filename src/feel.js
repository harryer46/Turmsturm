// Spielgefühl: Einstellungen, Sound, Vibration, Vollbild, Marker-Helfer, Glossar, Log, Animationen von Ereignissen.
// Wird vor app.js geladen und definiert nur Funktionen.

/* ---------- Einstellungen ---------- */
const SET = Object.assign({ sound: true, vib: true, full: true, mapUp: false, fast: false }, (() => { try { return JSON.parse(localStorage.getItem('ts_set') || '{}'); } catch (e) { return {}; } })());
function setSet(k, v) { SET[k] = v; try { localStorage.setItem('ts_set', JSON.stringify(SET)); } catch (e) { } }

/* ---------- Effekt-Warteschlange: Animationen laufen nacheinander, nicht gleichzeitig ---------- */
const FXQ = { t: 0, pending: [] };
function FXS() { return SET.fast ? 0.45 : 1; } // Tempo-Faktor
function fxq(fn, dur) { dur = (+dur || 0) * FXS(); // fn starten, sobald die vorige Animation fertig ist; dur = wie lange sie die Bühne braucht
  const now = Date.now(); if (FXQ.t < now) FXQ.t = now; if (FXQ.t - now > 8000) FXQ.t = now + 8000; // nie endlos stauen
  const wait = FXQ.t - now; FXQ.t += dur;
  const job = { fn }; job.timer = setTimeout(() => { FXQ.pending = FXQ.pending.filter(j => j !== job); try { fn(); } catch (e) { console.warn(e); } }, wait); FXQ.pending.push(job); return wait;
}
function fxBusy() { return FXQ.t > Date.now() + 120 || document.querySelector('#fx > *'); }
function fxSkip() { // Tipp während Animationen: alles sofort zu Ende bringen
  const jobs = FXQ.pending; FXQ.pending = []; FXQ.t = Date.now();
  jobs.forEach(j => { clearTimeout(j.timer); try { j.fn(); } catch (e) { } });
  setTimeout(() => document.querySelectorAll('#app .cube').forEach(c => c.getAnimations().forEach(a => { try { a.finish(); } catch (e) { } })), 0); // Würfel sofort auf ihr Feld
  const L = document.getElementById('fx'); if (L) L.innerHTML = '';
  document.querySelectorAll('#app .pre').forEach(el => el.classList.remove('pre'));
  const d = document.querySelector('#app [data-k="die"]'); if (d) d.style.visibility = '';
  document.body.classList.add('fxskip'); setTimeout(() => document.body.classList.remove('fxskip'), 80);
}
if (typeof document !== 'undefined') document.addEventListener('pointerdown', e => {
  if (!fxBusy() || e.target.closest('#app .hand, #app .irow, #app header, .ov, #app .shivtok')) return; // Ziehen/Menü nicht stören
  fxSkip(); e.preventDefault(); e.stopPropagation();
}, true);
function fxqLater(fn, dur) { setTimeout(() => fxq(fn, dur), 0); } // nach allem einreihen, was in diesem Durchgang noch kommt

/* ---------- Vibration ---------- */
function vib(p) { if (SET.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }

/* ---------- Vollbild + Hochformat (nur nach Nutzer-Geste möglich) ---------- */
function goFull() {
  if (!SET.full || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  if (!matchMedia('(pointer:coarse)').matches) return; // nur Touch-Geräte
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => { }); }).catch(() => { });
}

/* ---------- Sound: alles synthetisch erzeugt (keine Fremd-Dateien) ---------- */
const SFX = { ctx: null, noise: null };
function sfxCtx() {
  if (!SET.sound) return null;
  if (!SFX.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; SFX.ctx = new AC();
    const n = SFX.ctx.createBuffer(1, SFX.ctx.sampleRate * 0.6, SFX.ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SFX.noise = n; }
  if (SFX.ctx.state === 'suspended') SFX.ctx.resume();
  return SFX.ctx;
}
function sfxNoise(c, t, dur, f0, f1, q, vol, type) {
  const s = c.createBufferSource(); s.buffer = SFX.noise; const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.02);
}
function sfxTone(c, t, dur, f0, f1, vol, type) {
  const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function sfxSlide(dur) { // schweres Schieben eines Acrylwürfels über das Tableau
  const c = sfxCtx(); if (!c) return; const t = c.currentTime + 0.005; dur = Math.max(0.25, dur);
  const mk = (type, f, q, vol) => { const s = c.createBufferSource(); s.buffer = SFX.noise; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 13 + Math.random() * 6; lg.gain.value = vol * 0.45; lfo.connect(lg); lg.connect(g.gain); // ruckelige Reibung
    s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05); };
  mk('lowpass', 240, 0.8, 0.5); mk('bandpass', 700, 1.6, 0.12);
  sfxTone(c, t + dur - 0.02, 0.18, 85, 50, 0.32, 'triangle'); sfxNoise(c, t + dur - 0.02, 0.08, 500, 150, 0.8, 0.25, 'lowpass'); // anschlagen
}
function sfx(kind) {
  const c = sfxCtx(); if (!c) return; const t = c.currentTime + 0.005;
  switch (kind) {
    case 'card': sfxNoise(c, t, 0.16, 2400, 900, 0.8, 0.22); break;                        // Karte gleitet
    case 'draw': sfxNoise(c, t, 0.09, 3200, 1800, 1.2, 0.12); break;
    case 'flip': sfxNoise(c, t, 0.07, 1500, 3000, 1.5, 0.15); break;
    case 'ping': sfxTone(c, t, 0.12, 880, 1320, 0.16, 'sine'); sfxTone(c, t + 0.11, 0.16, 1320, 1320, 0.12, 'sine'); break; // Ping
    case 'hit': sfxNoise(c, t, 0.18, 900, 120, 0.7, 0.5, 'lowpass'); sfxTone(c, t, 0.14, 160, 60, 0.35, 'triangle'); break;
    case 'hurt': sfxNoise(c, t, 0.3, 600, 80, 0.6, 0.6, 'lowpass'); sfxTone(c, t, 0.25, 110, 45, 0.45, 'sawtooth'); break;
    case 'shield': // Treffer prallt am Schild ab: metallisches Klirren
      sfxNoise(c, t, 0.06, 5200, 3000, 2.5, 0.35); sfxTone(c, t, 0.5, 940, 900, 0.16, 'square'); sfxTone(c, t, 0.42, 1330, 1290, 0.1, 'sine'); sfxTone(c, t, 0.32, 2210, 2150, 0.07, 'sine'); sfxTone(c, t, 0.12, 200, 120, 0.3, 'triangle'); break;
    case 'block': sfxTone(c, t, 0.22, 520, 380, 0.16, 'triangle'); sfxTone(c, t + 0.01, 0.2, 1040, 760, 0.07, 'sine'); break;
    case 'coin': sfxTone(c, t, 0.12, 1320, 0, 0.12, 'square'); sfxTone(c, t + 0.07, 0.25, 1760, 0, 0.1, 'square'); break;
    case 'end': sfxTone(c, t, 0.18, 330, 0, 0.12, 'triangle'); sfxTone(c, t + 0.12, 0.3, 247, 0, 0.12, 'triangle'); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => sfxTone(c, t + i * 0.12, 0.5, f, 0, 0.13, 'triangle')); break;
    case 'gain': sfxTone(c, t, 0.15, 660, 990, 0.1, 'sine'); sfxTone(c, t + 0.1, 0.3, 990, 1320, 0.08, 'sine'); break;
    case 'undo': sfxNoise(c, t, 0.14, 900, 2600, 1, 0.14); break;
    case 'die': for (let i = 0; i < 5; i++) sfxNoise(c, t + i * 0.05 + Math.random() * 0.02, 0.04, 2200, 1100, 2.5, 0.16); break;
    case 'clack': sfxNoise(c, t, 0.06, 1400, 700, 3, 0.3); sfxTone(c, t, 0.05, 420, 300, 0.08, 'triangle'); break;
    case 'step': sfxNoise(c, t, 0.09, 380, 140, 1.2, 0.35, 'lowpass'); sfxNoise(c, t + 0.03, 0.05, 1800, 900, 2, 0.06); break;
    case 'deny': sfxTone(c, t, 0.12, 200, 150, 0.12, 'square'); break;
  }
}

/* ---------- Marker statt Zahlen ---------- */
function coinTokens(n, cls) { // Gold als 5er- und 1er-Münzen aus dem Import
  n = n || 0; const c1 = IMG.T_gold, c5 = IMG.T_gold5; if (!c1) return `<span class="coins txt ${cls || ''}">${n} Gold</span>`;
  const list = [...Array(c5 ? Math.floor(n / 5) : 0).fill(c5), ...Array(c5 ? n % 5 : n).fill(c1)].slice(0, 14);
  return `<span class="coins ${cls || ''}" title="${n} Gold">${list.map((s, i) => `<img src="${s}" style="z-index:${20 - i}" alt="">`).join('') || '<i class="nocoin"></i>'}</span>`;
}
const KEY_COL = { ruby: ['#e0344a', '#7a0d1c'], sapphire: ['#3a7bff', '#0f2f78'], emerald: ['#29c46a', '#0c5a2c'] };
function keyTokens(keys) { // die drei Schlüssel als Gem-Plättchen; fehlende nur als Umriss
  return `<span class="keys">${Object.entries(KEY_COL).map(([k, [a, b]]) => `<svg viewBox="0 0 24 24" class="key ${keys && keys[k] ? 'got' : ''}" aria-label="${k}"><defs><radialGradient id="kg${k}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><path d="M12 2 21 9 17.5 21h-11L3 9z" fill="${keys && keys[k] ? `url(#kg${k})` : 'none'}" stroke="${a}" stroke-width="1.6"/></svg>`).join('')}</span>`;
}
function deckStack(p) { // Deck als Kartenstapel mit Rückseite – Höhe zeigt die Größe
  const n = p && p.deck ? p.deck.length : 0, lay = Math.max(1, Math.min(8, Math.ceil(n / 3)));
  const back = IMG.CARDBACK ? `<img src="${IMG.CARDBACK}" alt="">` : '<span class="pb"></span>';
  return `<button class="deckstack" data-a="deck" aria-label="Deck ansehen">${Array.from({ length: lay }, (_, i) => `<span class="lay" style="--i:${i}">${back}</span>`).join('')}</button>`;
}
function tableauOf(p, cls, sfx) { // Tableau eines Spielers – auch außerhalb des Kampfs (LP-Würfel, Münzen)
  if (p.cb) return `<div class="tabw ${cls || ''}">${boardHTML(p, false, sfx)}</div>`;
  const stub = { energy: 0, block: 0, str: 0, tmpStr: 0, weak: 0, vuln: 0, f: {}, powers: [], hand: [], draw: [], disc: [], exh: [], cards: {}, queue: [] };
  return `<div class="tabw ${cls || ''}">${boardHTML(Object.assign({}, p, { cb: stub }), true, sfx)}</div>`;
}

/* ---------- Stichwörter: Erklärung beim Vergrößern ---------- */
const GLOSSARY = [
  [/Exhaust/, 'Exhaust', 'Die Karte kommt nach dem Ausspielen auf den Exhaust-Stapel und ist für den Rest des Kampfes weg.'],
  [/Retain/, 'Retain', 'Bleibt am Zugende auf der Hand, statt abgelegt zu werden.'],
  [/Ethereal/, 'Ethereal', 'Ist die Karte am Zugende noch auf der Hand, wird sie geexhaustet.'],
  [/Unplayable/, 'Unplayable', 'Kann nicht ausgespielt werden.'],
  [/Curse/, 'Curse', 'Eine schädliche Karte im Deck, meist unspielbar.'],
  [/Block|🛡/, 'Block', 'Fängt Schaden ab (höchstens 20). Verfällt zu Beginn deines nächsten Zuges. Gegen „verliere LP“ hilft Block nicht.'],
  [/Strength|💪/, 'Strength', 'Jeder Strength-Marker gibt +1 Schaden pro Treffer.'],
  [/Weak|⤵/, 'Weak', 'Jeder Treffer eines Angriffs macht 1 Schaden weniger; danach wird ein Marker entfernt (bei Flächen- oder Mehrfachangriffen nur einer). Gegen ein Vulnerable-Ziel heben sich beide auf.'],
  [/Vulnerable|💔/, 'Vulnerable', 'Jeder Treffer des nächsten Angriffs macht doppelten Schaden (Strength vorher addiert), dann wird ein Marker entfernt.'],
  [/Poison|☠/, 'Poison', 'Am Ende deines Zuges verliert der Gegner 1 LP je Poison-Marker (Block hilft nicht). Die Marker bleiben liegen, bis er stirbt. Höchstens 30 Poison insgesamt.'],
  [/Shiv/, 'Shiv', 'Marker auf deinem Tableau: auf ein Monster ziehen = Angriff mit 1 Schaden (zählt als Angriff). Höchstens 5.'],
  [/Scry/, 'Scry', 'Sieh dir die obersten Karten deines Nachziehstapels an und lege beliebige davon ab.'],
  [/Orb/, 'Orbs', 'Orbs liegen auf deinem Tableau: Lightning macht Schaden, Frost gibt Block, Dark sammelt Schaden. Evoke nutzt ihre Wirkung.'],
  [/Stance|Wrath|Calm/, 'Stance', 'Wrath: du machst und erleidest doppelten Schaden. Calm: beim Verlassen erhältst du Energie. Neutral: keine Wirkung.'],
  [/Miracle/, 'Miracle', 'Ein Marker, den du jederzeit für +1 Energie abgeben kannst.'],
  [/Heat/, 'Heat', 'Leiste der Ghostflame (1–6). Viele Karten werden bei hoher Heat stärker.'],
  [/Ghostflame/, 'Ghostflame', 'Flammen-Marker auf dem Rad. Du kannst sie für ihre Wirkung einsetzen.'],
  [/Kammer|[Ll]aden/, 'Kammer', 'Zwei Plätze auf dem Tableau des Revolverhelden. Geladene Karten kannst du später aus der Kammer ausspielen.'],
  [/Dead On/, 'Dead On', 'Zusatzwirkung, wenn die Karte aus der Kammer gespielt wird.'],
  [/Schnellfeuer/, 'Schnellfeuer', 'Die Karte wird zusätzlich ein weiteres Mal ausgeführt.'],
  [/Gem|Socket/, 'Gems', 'Gems werden in Socket von Karten gesetzt und geben ihnen zusätzliche Wirkung.'],
  [/Attack Mode|Defense Mode|Modus/, 'Modus', 'Der Wächter-Golem wechselt zwischen Angriffs- und Defense Mode; manche Karten wirken nur in einem Modus.'],
  [/Vigor/, 'Vigor', 'Gespeicherte Kraft für deinen nächsten Angriff.'],
  [/Command/, 'Command', 'Wähle einen Schleim; er nutzt die Fähigkeit seiner aktuellen Stufe.'],
  [/Wachsen|Wächst/, 'Wachsen', 'Ein Schleim steigt um eine Stufe auf.'],
  [/Würfel/, 'Würfel', 'Zu Beginn jeder Runde wird gewürfelt. Der Wurf bestimmt die Absichten vieler Gegner und manche Effekte.'],
  [/Reihe/, 'Reihe', 'Jeder Spieler kämpft gegen die Gegner seiner eigenen Reihe.'],
];
function glossFor(text) { return GLOSSARY.filter(([re]) => re.test(text)).map(([, t, d]) => `<p class="gl"><b>${t}</b> ${d}</p>`).join(''); }

/* ---------- Kampf-Log ---------- */
function logHTML(S) {
  const name = pid => { const p = S.players.find(x => x.id === pid); return p ? heroIcon(p) : ''; };
  const rows = (S.log || []).slice().reverse().map(e => typeof e === 'string' ? `<li class="lt">${esc(e)}</li>`
    : `<li class="lc">${name(e.pid)}<span class="lcard">${IMG[e.c] ? `<img src="${IMG[e.c]}" alt="">` : esc(cardTitle(e.c))}</span></li>`).join('');
  return `<div class="ov scroll" data-a="close"><div class="panel logp"><h3>Verlauf</h3><ul class="log">${rows || '<li class="lt">Noch nichts passiert.</li>'}</ul></div></div>`;
}

/* ---------- Ereignisse vom Spielzustand animieren (Gegner greift an, Treffer) ---------- */
function fxEvents() {
  const S = GAME.S; if (!S) return;
  if (FX.evSeen == null) { FX.evSeen = S.evSeq || 0; return; } // erster Aufruf (Laden/Fortsetzen/Beitreten): Vergangenes nicht nachspielen
  if ((S.evSeq || 0) < FX.evSeen) FX.evSeen = 0; // neues Spiel: alles ab Zähler 0 ist neu
  if (!S.ev) { FX.evSeen = S.evSeq || 0; return; }
  const last = FX.evSeen;
  const fresh = S.ev.filter(e => e.n > last); FX.evSeen = S.evSeq || 0; if (!fresh.length) return;
  fresh.forEach(e => {
    if (e.t === 'eact') fxq(() => {
      const el = document.querySelector(`#app [data-k="e${e.uid}"]`); if (!el) return;
      el.classList.remove('lunge', 'act'); void el.offsetWidth; el.classList.add(e.atk ? 'lunge' : 'act'); setTimeout(() => el.classList.remove('lunge', 'act'), 600);
    }, e.atk ? 330 : 380);
    if (e.t === 'hurt' && e.pid === GAME.me) fxq(() => {
      if (e.blk) sfx('shield'); // Zahlen kommen gesammelt nach allen Angriffen (Gesamtschaden / geblockt)
      if (e.dmg > 0) { vib(30); sfx('hurt'); const m = document.querySelector('#app main'); if (m) { m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
        document.body.classList.remove('hurt', 'blocked'); void document.body.offsetWidth; document.body.classList.add('hurt'); setTimeout(() => document.body.classList.remove('hurt'), 650); }
      else if (e.blk) { vib(25); document.body.classList.remove('hurt', 'blocked'); void document.body.offsetWidth; document.body.classList.add('blocked'); setTimeout(() => document.body.classList.remove('blocked'), 650); }
    }, 520);
    if (e.t === 'roll' && (e.pid === GAME.me || e.pid === '*')) fxDieRoll(e.d, e.pid === '*' ? 'Gruppe würfelt' : 'Ereigniswurf');
    if (e.t === 'act') fxq(() => { const g = document.createElement('div'); g.className = 'fxact'; g.innerHTML = `<b>Akt ${['', 'I', 'II', 'III', 'IV'][e.act] || e.act}</b><small>Alle heilen · neuer Plan</small>`; document.body.appendChild(g); sfx('win'); setTimeout(() => g.remove(), 2400); }, 1800);
    if (e.t === 'nodmg') fxq(() => { fxFloat('e' + e.uid, e.why === 'weak' ? '0 · Schwach' : '0', 'miss', e.why === 'weak' && IMG.T_weak); sfx('deny'); }, 450);
    if (e.t === 'undo') sfx('undo');
    if (e.t === 'autoplay') fxAutoPlay(e.c, e.ex, e.pid);
    if (e.t === 'ping') { sfx('ping'); vib(e.pid === GAME.me ? 0 : 25); const el = document.querySelector(`#app .enemy[data-v="${e.uid}"]`); if (el) { el.classList.remove('pinged'); void el.offsetWidth; el.classList.add('pinged'); setTimeout(() => el.classList.remove('pinged'), 1300); } } // oberste Karte wird automatisch gespielt
  });
}

/* ---------- Scry beim Ziehen: Wirkung simulieren ---------- */
function dragPreview(enEl) {
  document.querySelectorAll('#app .pvw').forEach(x => x.remove()); document.querySelectorAll('#app .pvdead').forEach(x => x.classList.remove('pvdead'));
  if (!enEl || !DRAG.on || DRAG.kind !== 'card') return;
  const S = GAME.S, uid = +enEl.dataset.v; let sim;
  try { sim = JSON.parse(JSON.stringify(S)); actCore(sim, GAME.me, { t: 'play', u: DRAG.u, target: uid }); } catch (e) { return; }
  (S.combat.enemies || []).forEach(e0 => {
    const e1 = (sim.combat ? sim.combat.enemies : []).find(x => x.uid === e0.uid); if (!e1 || e0.hp <= 0) return;
    const el = document.querySelector(`#app [data-k="e${e0.uid}"]`); if (!el) return;
    if (e1.hp === e0.hp && e1.block === e0.block) return;
    if (e1.hp <= 0) { el.classList.add('pvdead'); return; }
    const host = el.querySelector('.eimg') || el;
    const t = HPTRACK[e0.id];
    if (t && !EN[e0.id].hpPP && IMG[e0.id]) { const [y0, dy, base] = t; const ones = base === 0 && e1.hp >= 10 ? e1.hp - 10 : e1.hp;
      host.insertAdjacentHTML('beforeend', `<img class="cube pvw ghost" src="${CUBE('enemy')}" style="left:${(HPTRACK_X * 100).toFixed(2)}%;top:${((y0 + (ones - base) * dy) * 100).toFixed(2)}%;width:30%" alt="">`); }
    else host.insertAdjacentHTML('beforeend', `<span class="pvw pvbar" style="--f:${Math.max(0, e1.hp / Math.max(1, e0.maxHp || e0.hp))}"></span>`);
  });
}

// Erste Berührung: Vollbild + Hochformat (Browser erlauben das nur nach einer Geste)
if (typeof document !== 'undefined') document.addEventListener('pointerup', () => goFull(), { once: true });

/* ---------- Würfelwurf: 3D-Würfel rollt über den Tisch, bleibt auf der Zahl liegen, wandert in die Kopfzeile ---------- */
const DIE_FACES = { 1: 'f1', 6: 'f6', 3: 'f3', 4: 'f4', 2: 'f2', 5: 'f5' };
const DIE_REST = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] }; // [rotX, rotY], damit die Zahl nach vorn zeigt
function dieSvg(n) {
  const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] }[n];
  return `<svg viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="16" fill="#f4eee0" stroke="#c8bfa8" stroke-width="3"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${n === 1 ? '#b3262c' : '#1d1b24'}"/>`).join('')}</svg>`;
}
function fxDieRoll(n, banner) {
  if (FX.reduce || !n) return;
  fxq(() => {
    if (banner) fxBanner(banner);
    const hdr = document.querySelector('#app [data-k="die"]'); if (hdr) hdr.style.visibility = 'hidden';
    const W = window.innerWidth, H = window.innerHeight, S = Math.min(96, Math.max(60, Math.min(W, H) * 0.2));
    const wrap = document.createElement('div'); wrap.className = 'fxdie'; wrap.style.setProperty('--s', S + 'px');
    wrap.innerHTML = `<div class="dshadow"></div><div class="cube3d">${[1, 6, 3, 4, 2, 5].map(k => `<div class="face ${DIE_FACES[k]}">${dieSvg(k)}</div>`).join('')}</div>`;
    fxLayer().appendChild(wrap);
    const cube = wrap.querySelector('.cube3d'), sh = wrap.querySelector('.dshadow');
    const [rx, ry] = DIE_REST[n], sx = Math.random() < 0.5 ? 1 : -1;
    const x0 = -W * 0.5 * sx, cx = 0, y0 = H * 0.15;
    // Bahn: von der Seite hereingeworfen, zwei Aufpraller, ausrollen
    wrap.animate([
      { transform: `translate(calc(-50% + ${x0}px), calc(-50% - ${y0}px)) scale(1.25)` },
      { transform: `translate(calc(-50% + ${x0 * 0.45}px), calc(-50% + ${H * 0.05}px)) scale(1)`, offset: 0.35 },
      { transform: `translate(calc(-50% + ${x0 * 0.2}px), calc(-50% - ${H * 0.06}px)) scale(1.06)`, offset: 0.55 },
      { transform: `translate(calc(-50% + ${x0 * 0.06}px), calc(-50% + ${H * 0.01}px)) scale(1)`, offset: 0.75 },
      { transform: `translate(calc(-50% + ${cx}px), -50%) scale(1)` }], { duration: 1100 * FXS(), easing: 'cubic-bezier(.25,.6,.35,1)', fill: 'forwards' });
    const spinX = rx + 360 * (2 + Math.floor(Math.random() * 2)), spinY = ry + 360 * (2 + Math.floor(Math.random() * 2)) * sx;
    cube.animate([
      { transform: `rotateX(${Math.random() * 360}deg) rotateY(${Math.random() * 360}deg) rotateZ(${Math.random() * 90}deg)` },
      { transform: `rotateX(${spinX * 0.75}deg) rotateY(${spinY * 0.75}deg) rotateZ(20deg)`, offset: 0.55 },
      { transform: `rotateX(${spinX}deg) rotateY(${spinY}deg) rotateZ(0deg)` }], { duration: 1100 * FXS(), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    sh.animate([{ opacity: 0, transform: 'translateX(-50%) scale(.5)' }, { opacity: .5, transform: 'translateX(-50%) scale(1)' }], { duration: 1100 * FXS(), fill: 'forwards' });
    sfx('die'); setTimeout(() => sfx('clack'), 380 * FXS()); setTimeout(() => sfx('clack'), 820 * FXS());
    setTimeout(() => { vib(20); wrap.classList.add('landed'); }, 1100 * FXS());
    // danach in die Kopfzeile fliegen
    setTimeout(() => {
      const t = document.querySelector('#app [data-k="die"]');
      if (!t) { wrap.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }], { duration: 420 * FXS(), fill: 'forwards' }); setTimeout(() => wrap.remove(), 430 * FXS()); return; } // kein Kampfwürfel: an Ort und Stelle ausblenden
      const r = t.getBoundingClientRect();
      const dx = r.left + r.width / 2 - W / 2, dy = r.top + r.height / 2 - H / 2, sc = r.width / S;
      wrap.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${sc})`, opacity: .9 }], { duration: 480 * FXS(), easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
      setTimeout(() => { wrap.remove(); const t2 = document.querySelector('#app [data-k="die"]'); if (t2) { t2.style.visibility = ''; t2.classList.remove('roll'); void t2.getBoundingClientRect(); t2.classList.add('got'); setTimeout(() => t2.classList.remove('got'), 500); } }, 480 * FXS());
    }, 1750 * FXS());
  }, 2300);
}
