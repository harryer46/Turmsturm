/* =====================================================================
   BILD-IMPORT AUS DEM TTS-WORKSHOP-MOD
   Lädt die Mod-Datei direkt von Steam, findet die Kartenbögen, schneidet
   nur die benötigten Karten aus und speichert sie verkleinert auf dem
   Gerät (IndexedDB). Es werden keine Bilder mit der App verteilt.
   ===================================================================== */
'use strict';
const IMG = {};            // id -> objectURL (nach dem Laden)
const IMPORT_CFG_KEY = 'ts_import_cfg';

/* ---------- IndexedDB ---------- */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('turmsturm-img', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('img');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbAll() {
  const db = await idb();
  return new Promise((res, rej) => {
    const out = {}; const tx = db.transaction('img'); const st = tx.objectStore('img');
    const cur = st.openCursor();
    cur.onsuccess = () => { const c = cur.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
    cur.onerror = () => rej(cur.error);
  });
}
async function idbPut(key, blob) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('img', 'readwrite'); tx.objectStore('img').put(blob, key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
async function idbClear() { const db = await idb(); return new Promise(res => { const tx = db.transaction('img', 'readwrite'); tx.objectStore('img').clear(); tx.oncomplete = res; }); }
/* Marker gleich groß machen: Hintergrund vom Rand her freistellen, auf den Inhalt zuschneiden, quadratisch zentrieren */
async function trimToken(img, size) {
  const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, w, h), d = D.data;
  const at = (x, y) => (y * w + x) * 4, cs = [at(1, 1), at(w - 2, 1), at(1, h - 2), at(w - 2, h - 2)];
  if (cs.some(i => d[i + 3] > 200)) { // deckender Hintergrund → vom Rand aus flächig entfernen
    const c = cs.find(i => d[i + 3] > 200), br = d[c], bg = d[c + 1], bb = d[c + 2], TOL = 54, seen = new Uint8Array(w * h), q = [];
    const near = p => Math.abs(d[p * 4] - br) + Math.abs(d[p * 4 + 1] - bg) + Math.abs(d[p * 4 + 2] - bb) < TOL;
    for (let x = 0; x < w; x++) q.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) q.push(y * w, y * w + w - 1);
    while (q.length) { const p = q.pop(); if (seen[p] || !near(p)) continue; seen[p] = 1; d[p * 4 + 3] = 0; const x = p % w;
      if (x > 0) q.push(p - 1); if (x < w - 1) q.push(p + 1); if (p >= w) q.push(p - w); if (p < w * (h - 1)) q.push(p + w); }
    for (let p = 0; p < w * h; p++) if (!seen[p] && d[p * 4 + 3]) { const x = p % w; // Kante weich
      if ((x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < w * (h - 1) && seen[p + w])) d[p * 4 + 3] = d[p * 4 + 3] >> 1; }
    g.putImageData(D, 0, 0);
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[at(x, y) + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, side = Math.max(bw, bh), o = document.createElement('canvas'); o.width = o.height = size || 160;
  const k = o.width / side; o.getContext('2d').drawImage(cv, x0, y0, bw, bh, (side - bw) / 2 * k, (side - bh) / 2 * k, bw * k, bh * k);
  return new Promise(res => o.toBlob(res, 'image/png'));
}
async function retrimStoredTokens() { // einmalig: bereits importierte Marker nachbearbeiten
  if (localStorage.getItem('ts_toktrim') === '1') return;
  try { const all = await idbAll(); let n = 0;
    for (const k in all) { if (!/^T_/.test(k)) continue; const img = await loadImage(all[k]); const b = await trimToken(img); if (img.close) img.close();
      if (b) { await idbPut(k, b); if (IMG[k]) URL.revokeObjectURL(IMG[k]); IMG[k] = URL.createObjectURL(b); n++; } }
    localStorage.setItem('ts_toktrim', '1'); return n;
  } catch (e) { console.warn('Marker', e); }
}
/* Seltenheit (grau/blau/gold) aus der Bannerfarbe der Kartenbilder – für die Händlerpreise */
const RARITY = (() => { try { return JSON.parse(localStorage.getItem('ts_rarity') || '{}'); } catch (e) { return {}; } })();
async function classifyRarity() {
  const ids = Object.keys(IMG).filter(id => CARDS[id] && CARDS[id].hero && !CARDS[id].basic && !CARDS[id].rare && 'ASP'.includes(CARDS[id].t) && !RARITY[id]); if (!ids.length) return 0;
  const cv = document.createElement('canvas'); cv.width = 100; cv.height = 140; const g = cv.getContext('2d', { willReadFrequently: true }); let n = 0;
  for (const id of ids) {
    try { const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = IMG[id]; });
      g.drawImage(im, 0, 0, 100, 140); let r = 0, gg = 0, b = 0, k = 0;
      for (const [x0, x1] of [[23, 28], [76, 84]]) { const d = g.getImageData(x0, 16, x1 - x0, 5).data; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; k++; } }
      r /= k; gg /= k; b /= k; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      RARITY[id] = mx - mn < 35 ? 'C' : b >= r + 20 ? 'U' : 'C'; n++;
      if (n % 40 === 0) { localStorage.setItem('ts_rarity', JSON.stringify(RARITY)); await new Promise(r => setTimeout(r, 0)); }
    } catch (e) { }
  }
  localStorage.setItem('ts_rarity', JSON.stringify(RARITY)); return n;
}
async function loadStoredImages() {
  try { const all = await idbAll(); for (const k in all) { if (IMG[k]) URL.revokeObjectURL(IMG[k]); IMG[k] = URL.createObjectURL(all[k]); } } catch (e) { console.warn('Bilder nicht ladbar', e); }
  return Object.keys(IMG).length;
}

/* ---------- BSON (TTS-Speicherformat) ---------- */
function decodeBSON(buf) {
  const dv = new DataView(buf), td = new TextDecoder();
  const cstr = o => { let e = o; while (dv.getUint8(e) !== 0) e++; return [td.decode(new Uint8Array(buf, o, e - o)), e + 1]; };
  function doc(o, arr) {
    const len = dv.getInt32(o, true), end = o + len - 1; o += 4; const out = arr ? [] : {};
    while (o < end) {
      const t = dv.getUint8(o); o++; let k; [k, o] = cstr(o); let v;
      switch (t) {
        case 1: v = dv.getFloat64(o, true); o += 8; break;
        case 2: { const l = dv.getInt32(o, true); v = td.decode(new Uint8Array(buf, o + 4, l - 1)); o += 4 + l; break; }
        case 3: case 4: { const l = dv.getInt32(o, true); v = doc(o, t === 4); o += l; break; }
        case 5: { const l = dv.getInt32(o, true); o += 5 + l; v = null; break; }
        case 8: v = dv.getUint8(o) !== 0; o += 1; break;
        case 10: v = null; break;
        case 16: v = dv.getInt32(o, true); o += 4; break;
        case 18: v = Number(dv.getBigInt64(o, true)); o += 8; break;
        case 9: case 17: o += 8; v = null; break;
        case 7: o += 12; v = null; break;
        default: throw new Error('BSON-Typ ' + t);
      }
      if (arr) out.push(v); else out[k] = v;
    }
    return out;
  }
  return doc(0, false);
}
function parseModFile(buf) {
  const u8 = new Uint8Array(buf, 0, 1);
  if (u8[0] === 0x7b) return JSON.parse(new TextDecoder().decode(buf)); // JSON-Variante
  return decodeBSON(buf);
}

/* ---------- Mod-Datei besorgen ---------- */
function importCfg() { try { return JSON.parse(localStorage.getItem(IMPORT_CFG_KEY) || '{}'); } catch (e) { return {}; } }
function cdnUrl(u) { return String(u).replace(/^http:/, 'https:').replace('steamusercontent-a.akamaihd.net', 'cdn.steamusercontent.com').replace('cloud-3.steamusercontent.com', 'cdn.steamusercontent.com'); }
/* ---------- Fortschritt: Bytes zählen, Anteil schätzen ---------- */
const IMPP = { on: false, bytes: 0, t0: 0, frac: 0, cur: 0, curTot: 0, mod: 0, mods: 1, dl: 0, jobs: 1, done: 0, step: '', imgs: 0 };
let impTick = null; // wird von der Oberfläche gesetzt
function impUpd() {
  const m = 0.1 * IMPP.dl + 0.9 * Math.min(1, IMPP.done / Math.max(1, IMPP.jobs)); // Mod-Datei 10 %, Bilder 90 %
  const W = IMPP.mods > 1 ? [0.65, 0.35] : [1]; // Erweiterung hat deutlich mehr Bögen als das Grundspiel
  IMPP.frac = Math.min(1, W.slice(0, IMPP.mod).reduce((a, b) => a + b, 0) + (W[IMPP.mod] || 0) * m); if (impTick) impTick(IMPP);
}
async function fetchP(url, isMod) { // wie fetch, zählt aber übertragene Bytes mit
  const r = await fetch(url); if (!r.ok || !r.body) return r;
  const tot = +r.headers.get('content-length') || 0; IMPP.cur = 0; IMPP.curTot = tot;
  const rd = r.body.getReader(), parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); IMPP.bytes += value.length; IMPP.cur += value.length; if (isMod) IMPP.dl = tot ? Math.min(1, IMPP.cur / tot) : 0.5; impUpd(); }
  if (isMod) IMPP.dl = 1;
  const blob = new Blob(parts, { type: r.headers.get('content-type') || '' });
  return { ok: true, status: r.status, blob: async () => blob, arrayBuffer: async () => blob.arrayBuffer() };
}
function impStep(label, w) { if (label != null) IMPP.step = label; IMPP.done += w || 1; impUpd(); } // w: Gewicht (Bögen 1, kleine Bilder weniger)
async function fetchModFile(status, M) {
  M = M || { id: MOD_ID, fallback: MOD_FILE_FALLBACK };
  const cfg = importCfg();
  let url = null;
  if (cfg.worker) {
    try { status('Frage aktuellen Download-Link bei Steam an …'); const r = await fetch(cfg.worker.replace(/\/$/, '') + '/?id=' + M.id); const j = await r.json(); url = j.file_url || null; } catch (e) { console.warn('Worker', e); }
  }
  url = url || M.fallback;
  status('Lade Mod-Datei von Steam …');
  const r = await fetchP(cdnUrl(url), true);
  if (!r.ok) throw new Error('Steam antwortet mit ' + r.status + ' (Mod evtl. aktualisiert – Datei manuell wählen)');
  return r.arrayBuffer();
}

/* ---------- Zuordnung Karte → Bogen ---------- */
function locateFaces(mod, MAP) {
  MAP = MAP || IMGMAP;
  const byGuid = {}, byUgc = {};
  (function walk(list, decks) {
    for (const o of list || []) {
      const d = Object.assign({}, decks, o.CustomDeck || {});
      if (String(o.Name || '').startsWith('Card') && o.CardID != null) {
        const cd = d[String(Math.floor(o.CardID / 100))];
        if (cd) {
          const loc = { url: cdnUrl(cd.FaceURL), i: o.CardID % 100, w: cd.NumWidth, h: cd.NumHeight };
          if (o.GUID) byGuid[o.GUID] = loc;
          const m = /\/ugc\/(\d+)\//.exec(cd.FaceURL); if (m) byUgc[m[1] + ':' + loc.i] = loc;
        }
      }
      walk(o.ContainedObjects, d); if (o.States) walk(Object.values(o.States), d);
    }
  })(mod.ObjectStates, {});
  const out = {}; let miss = 0;
  for (const id in MAP) {
    const m = MAP[id];
    const loc = m.g.map(g => byGuid[g]).find(Boolean) || byUgc[m.u + ':' + m.i];
    if (loc) out[id] = m.rot ? Object.assign({}, loc, { rot: m.rot }) : loc; else miss++;
  }
  return { faces: out, miss };
}

/* ---------- Bögen laden & zuschneiden ---------- */
async function loadImage(blob) {
  if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch (e) { /* Fallback */ } }
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); });
}
function cardMargin(g, w, h) { // einfarbigen Rand (grau/schwarz) um eine Karte finden → {x0,y0,x1,y1} oder null
  const d = g.getImageData(0, 0, w, h).data, px = (x, y) => (y * w + x) * 4;
  const cs = [px(2, 2), px(w - 3, 2), px(2, h - 3), px(w - 3, h - 3)].map(i => [d[i], d[i + 1], d[i + 2]]);
  const bg = [0, 1, 2].map(k => cs.map(c => c[k]).sort((a, b) => a - b)[1]); // Ecken = Randfarbe
  if (cs.some(c => Math.abs(c[0] - bg[0]) + Math.abs(c[1] - bg[1]) + Math.abs(c[2] - bg[2]) > 45)) return null; // Ecken nicht einheitlich → kein Rand
  const off = i => Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 60;
  const scan = (n, line) => { for (let a = 0; a < n; a++) { let hit = 0, tot = 0; line(a, (i) => { tot++; if (off(i)) hit++; }); if (hit > tot * 0.6) return a; } return 0; };
  const ys = [], xs = []; for (let t = 0.25; t <= 0.75; t += 0.05) { ys.push(Math.round(h * t)); xs.push(Math.round(w * t)); }
  const mx = Math.round(w * 0.14), my = Math.round(h * 0.14);
  const L = scan(mx, (a, f) => ys.forEach(y => f(px(a, y)))), R = scan(mx, (a, f) => ys.forEach(y => f(px(w - 1 - a, y))));
  const T = scan(my, (a, f) => xs.forEach(x => f(px(x, a)))), B = scan(my, (a, f) => xs.forEach(x => f(px(x, h - 1 - a))));
  if (Math.max(L, R) < w * 0.01 && Math.max(T, B) < h * 0.01) return null; // kein nennenswerter Rand
  return { x0: L, y0: T, x1: w - R, y1: h - B };
}
async function trimCardBlob(cv) { // Rand wegschneiden, als JPEG zurück (null = unverändert lassen)
  const g = cv.getContext('2d', { willReadFrequently: true }), m = cardMargin(g, cv.width, cv.height); if (!m) return null;
  const o = document.createElement('canvas'); o.width = m.x1 - m.x0; o.height = m.y1 - m.y0; o.getContext('2d').drawImage(cv, m.x0, m.y0, o.width, o.height, 0, 0, o.width, o.height);
  const b = await new Promise(res => o.toBlob(res, 'image/jpeg', 0.86)); o.width = o.height = 0; return b;
}
async function retrimStoredCards() { // einmalig: bereits importierte Spielerkarten ohne grauen/schwarzen Rand speichern
  if (localStorage.getItem('ts_cardtrim') === '1') return 0;
  let n = 0; try { const all = await idbAll();
    for (const k in all) { if (!CARDS[k]) continue; const img = await loadImage(all[k]); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0); if (img.close) img.close(); const b = await trimCardBlob(cv); cv.width = cv.height = 0;
      if (b) { await idbPut(k, b); if (IMG[k]) URL.revokeObjectURL(IMG[k]); IMG[k] = URL.createObjectURL(b); n++; } }
    localStorage.setItem('ts_cardtrim', '1'); } catch (e) { console.warn('Karten-Rand', e); }
  return n;
}
async function cutFaces(sheetBlob, list) {
  const img = await loadImage(sheetBlob);
  const W = img.width, H = img.height;
  for (const f of list) {
    const cw = W / f.loc.w, ch = H / f.loc.h, r = Math.floor(f.loc.i / f.loc.w), c = f.loc.i % f.loc.w;
    const tw = Math.round(Math.min(cw, cw > ch ? 720 : 380)), th = Math.round(tw * ch / cw);
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th; const g = cv.getContext('2d');
    if (f.loc.rot === 180) { g.translate(tw, th); g.rotate(Math.PI); } // geteilte Statuskarte andersherum
    g.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, tw, th);
    const blob = (CARDS[f.id] && await trimCardBlob(cv)) || await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.85)); // Spielerkarten ohne grauen Rand
    if (blob) await idbPut(f.id, blob);
    cv.width = cv.height = 0;
  }
  if (img.close) img.close();
}
const MAP_GUIDS = { 1: '0b5712', 2: '9a9d69', 3: '7ed624' };
const MAP_TOKEN_GUIDS = { elite: '1a5266', enc: '9e7035', event: 'b258f1', shop: 'd10366', rest: '831842' };
function roundCut(g, w, h) { // Kreis ab erster Abweichung von der Eckfarbe auf der Mittelzeile
  const d = g.getImageData(0, 0, w, h).data, y = h >> 1, px = x => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const c0 = px(1); let x = 1; while (x < w / 2) { const c = px(x); if (Math.abs(c[0] - c0[0]) + Math.abs(c[1] - c0[1]) + Math.abs(c[2] - c0[2]) > 40) break; x++; }
  const r = w / 2 - x + 1; g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(w / 2, h / 2, Math.max(4, r), 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over';
}
async function runImport(status, fileBuf) {
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) { } }
  const MODS = [{ key: 'df', id: MOD_ID, fallback: MOD_FILE_FALLBACK, map: IMGMAP }];
  if (typeof IMGMAP_BASE !== 'undefined') MODS.push({ key: 'base', id: MOD_BASE_ID, fallback: MOD_BASE_FALLBACK, map: IMGMAP_BASE });
  let missAll = 0; Object.assign(IMPP, { on: true, bytes: 0, t0: Date.now(), frac: 0, mod: 0, mods: MODS.length, dl: 0, jobs: 1, done: 0, step: 'Mod-Datei', imgs: 0 }); impUpd();
  try {
  for (const M of MODS) {
    IMPP.dl = 0; IMPP.done = 0; IMPP.jobs = 1; IMPP.step = M.key === 'df' ? 'Mod-Datei Erweiterung' : 'Mod-Datei Grundspiel';
    let buf; try { buf = (M.key === 'df' && fileBuf) || await fetchModFile(status, M); IMPP.dl = 1; } catch (e) { if (M.key === 'df') throw e; console.warn('Basis-Mod', e); status('Basis-Mod nicht erreichbar – überspringe'); continue; }
    status(`Lese Mod-Datei (${M.key === 'df' ? 'Erweiterung' : 'Grundspiel'}) …`);
    missAll += await importMod(status, parseModFile(buf), M); IMPP.mod++; IMPP.dl = 0; IMPP.done = 0; impUpd();
  }
  } finally { IMPP.on = false; IMPP.frac = 1; impUpd(); }
  const total = await loadStoredImages();
  status(`Fertig: ${total} Bilder gespeichert` + (missAll ? ` · ${missAll} nicht gefunden (bleiben Platzhalter)` : ''));
  return total;
}
async function importMod(status, mod, M) {
  const { faces, miss } = locateFaces(mod, M.map);
  const bySheet = {};
  for (const id in faces) { if (IMPP.onlyMissing && IMG[id]) continue; (bySheet[faces[id].url] = bySheet[faces[id].url] || []).push({ id, loc: faces[id] }); } // nur fehlende: vorhandene Bögen überspringen
  const sheets = Object.keys(bySheet); let n = 0, done = 0;
  const TOK_N = M.key === 'df' ? 7 : 4, EXTRA = M.key === 'df' ? 3 + 1 + Object.keys(MAP_TOKEN_GUIDS).length + 1 : 0;
  IMPP.jobs = sheets.length + 0.15 * (TOK_N + EXTRA) + 0.4 * Object.keys(BOARDS).filter(ch => (BOARDS[ch].mod || 'df') === M.key).length; IMPP.done = 0; impUpd();
  const part = M.key === 'df' ? 'Erweiterung' : 'Grundspiel';
  for (const url of sheets) {
    n++; status(`${M.key === 'df' ? 'Erweiterung' : 'Grundspiel'}: Kartenbogen ${n}/${sheets.length} …`);
    IMPP.step = `${part}: Kartenbogen ${n}/${sheets.length}`; impUpd();
    const r = await fetchP(url); if (!r.ok) { console.warn('Bogen fehlt', url); impStep(); continue; }
    await cutFaces(await r.blob(), bySheet[url]); done += bySheet[url].length; IMPP.imgs += bySheet[url].length; impStep();
  }
  // Marker (Strength, Weak, Vulnerable, Block, Gold) aus dem Mod
  { const TOKENS = M.key === 'df' ? { str: '3b822e', vuln: 'aa75dd', block: 'd73e70', block5: 'e196f4', weak: 'cccbf7', gold: '14c55c', gold5: '43a753', flame: '005169' }
      : { poison: '57febf', poison5: '554af4', poison10: 'b1b715', shiv: 'b761a9' };
  { const byG = {}; (function walk(list) { for (const o of list || []) { if (o.GUID) byG[o.GUID] = o; walk(o.ContainedObjects); } })(mod.ObjectStates);
    for (const k in TOKENS) { const o = byG[TOKENS[k]]; const u = o && o.CustomImage && o.CustomImage.ImageURL; impStep(part + ': Marker', 0.15); if (!u) continue;
      try { const r = await fetchP(cdnUrl(u)); if (!r.ok) continue; const img = await loadImage(await r.blob());
        /* Hintergrund weg, Inhalt füllt das Bild → alle Marker gleich groß */ const blob = await trimToken(img); if (img.close) img.close(); if (blob) { await idbPut('T_' + k, blob); IMPP.imgs++; } } catch (e) { } } }
  }
  // Akt-Plan, Plättchen der Kartenfelder und Kartenrückseite
  if (M.key === 'df') {
    const byG = {}, backs = {};
    (function walk(list) { for (const o of list || []) { if (o.GUID) byG[o.GUID] = o; for (const k in (o.CustomDeck || {})) { const u = o.CustomDeck[k].BackURL; if (u) backs[u] = (backs[u] || 0) + 1; } walk(o.ContainedObjects); } })(mod.ObjectStates);
    const save = async (url, key, maxW, type) => { impStep(null, 0.15); try { const r = await fetchP(cdnUrl(url)); if (!r.ok) return; const img = await loadImage(await r.blob());
      const tw = Math.min(maxW, img.width), th = Math.round(tw * img.height / img.width); const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
      cv.getContext('2d').drawImage(img, 0, 0, tw, th); const blob = await new Promise(res => cv.toBlob(res, type || 'image/jpeg', 0.86)); if (blob) { await idbPut(key, blob); IMPP.imgs++; } cv.width = cv.height = 0; if (img.close) img.close(); } catch (e) { console.warn('Bild', key, e); } };
    status('Lade Spielplan …'); IMPP.step = 'Spielpläne, HP-Tafel, Kartenrückseite';
    for (const a of [1, 2, 3]) { const plan = byG[MAP_GUIDS[a]]; if (plan && plan.CustomImage) await save(plan.CustomImage.ImageURL, 'MAP' + a, 1200); }
    { const hb = byG['edb7f9']; if (hb && hb.CustomImage) await save(hb.CustomImage.ImageURL, 'HPBOARD', 400); } // HP-Tafel (Zehner/Einer)
    { const sb = byG['7257b4']; if (sb && sb.CustomImage) await save(sb.CustomImage.ImageURL, 'SHOPBOARD', 1400); } // Händler-Tafel
    for (const t in MAP_TOKEN_GUIDS) { const o = byG[MAP_TOKEN_GUIDS[t]]; if (o && o.CustomImage) await save(o.CustomImage.ImageURL, 'MT_' + t, 128, 'image/png'); }
    const back = Object.entries(backs).sort((a, b) => b[1] - a[1])[0]; if (back) await save(back[0], 'CARDBACK', 300);
  }
  // Spielbretter der Helden
  const byGuid = {}; (function walk(list) { for (const o of list || []) { if (o.GUID) byGuid[o.GUID] = o; walk(o.ContainedObjects); } })(mod.ObjectStates);
  for (const ch in BOARDS) {
    if ((BOARDS[ch].mod || 'df') !== M.key) continue;
    const o = byGuid[BOARDS[ch].guid]; const u = o && o.CustomImage && o.CustomImage.ImageURL; if (!u) continue;
    status('Lade Spielbrett …'); impStep(part + ': Heldentableaus', 0.4);
    try {
      const r = await fetchP(cdnUrl(u)); if (!r.ok) continue;
      const img = await loadImage(await r.blob()); const tw = Math.min(1400, img.width), th = Math.round(tw * img.height / img.width);
      const cv = document.createElement('canvas'); cv.width = tw; cv.height = th; cv.getContext('2d').drawImage(img, 0, 0, tw, th);
      const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.88)); if (blob) { await idbPut('B_' + ch, blob); IMPP.imgs++; }
    } catch (e) { console.warn('Brett', ch, e); }
  }
  return miss;
}
async function clearImages() { await idbClear(); for (const k in IMG) { URL.revokeObjectURL(IMG[k]); delete IMG[k]; } }
