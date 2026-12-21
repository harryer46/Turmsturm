// Akt-1-Spielplan: Feldpositionen (Anteil der Bildbreite/-höhe der Plan-Tafel), Feldtypen und Wege.
// Gespielt wird von unten (Start) nach oben (Lagerfeuer → Boss).
// Typen: enc=Gegner, event=?, elite, shop=Händler, rest=Lagerfeuer, treasure=Schatz,
//        dark/light = leerer Kreis, auf den zu Aktbeginn ein Plättchen aus dem schwarzen bzw. weißen Beutel kommt.
const MAP_BOARD_1 = (() => {
  const P = (x, y) => [+((x - 99) / 402).toFixed(4), +(y / 900).toFixed(4)];
  const N = {
    1: ['rest', 173, 224], 2: ['rest', 230, 224], 3: ['rest', 288, 224], 4: ['rest', 356, 224],
    5: ['event', 162, 290], 6: ['dark', 229, 273], 7: ['dark', 305, 281], 8: ['event', 377, 278],
    9: ['elite', 170, 338], 10: ['light', 248, 341], 11: ['event', 301, 332], 12: ['dark', 354, 335],
    13: ['light', 176, 401], 14: ['event', 234, 393], 15: ['light', 302, 395], 16: ['light', 366, 390],
    17: ['enc', 200, 457], 18: ['dark', 261, 462], 19: ['dark', 349, 457],
    20: ['treasure', 199, 510], 21: ['treasure', 267, 521], 22: ['treasure', 315, 519], 23: ['treasure', 365, 516],
    24: ['event', 177, 562], 25: ['dark', 230, 562], 26: ['enc', 310, 581], 27: ['dark', 372, 574],
    28: ['dark', 164, 636], 29: ['enc', 213, 631], 30: ['light', 266, 632], 31: ['light', 356, 642],
    32: ['shop', 179, 700], 33: ['light', 245, 694], 34: ['event', 305, 694], 35: ['enc', 357, 702],
    36: ['enc', 206, 756], 37: ['enc', 299, 746], 38: ['event', 359, 758],
    39: ['event', 216, 810], 40: ['event', 270, 791], 41: ['event', 335, 811],
    42: ['enc', 269, 847],
  };
  // [oberes Feld, unteres Feld] – man zieht vom unteren zum oberen
  const E = [[1, 5], [2, 6], [3, 7], [4, 8], [5, 9], [6, 10], [7, 10], [7, 11], [8, 12], [9, 13], [10, 14], [11, 15], [12, 16],
    [13, 17], [14, 17], [14, 18], [15, 18], [15, 19], [16, 19], [17, 20], [18, 20], [18, 21], [19, 22], [19, 23],
    [20, 24], [20, 25], [21, 26], [22, 26], [23, 27], [24, 28], [24, 29], [25, 29], [25, 30], [26, 30], [26, 31], [27, 31],
    [28, 32], [29, 33], [30, 34], [31, 35], [32, 36], [33, 36], [33, 37], [34, 37], [35, 38], [36, 39], [37, 40], [38, 41],
    [39, 42], [40, 42], [41, 42]];
  const nodes = Object.entries(N).map(([id, [t, x, y]]) => { const [nx, ny] = P(x, y); return { id: 'n' + id, slot: t, x: nx, y: ny }; });
  return {
    nodes, edges: E.map(([a, b]) => ['n' + b, 'n' + a]), start: 'n42', top: ['n1', 'n2', 'n3', 'n4'],
    boss: P(270, 140), ratio: 5339 / 2386,
    bags: { dark: ['elite', 'elite', 'elite', 'enc', 'enc', 'enc', 'event', 'event'], light: ['event', 'shop', 'shop', 'enc', 'rest', 'rest', 'rest'] },
  };
})();

// Akt-2-Plan (Tafel 2384×5304) und Akt-3-Plan (2386×5339), gemessen wie Akt 1 (Bildschirmhöhe 900)
function mkBoard(w, h, N, E, top, boss, startId) {
  const iw = 900 * w / h, ox = (600 - iw) / 2, P = (x, y) => [+((x - ox) / iw).toFixed(4), +(y / 900).toFixed(4)];
  const nodes = Object.entries(N).map(([id, [t, x, y]]) => { const [nx, ny] = P(x, y); return { id: 'n' + id, slot: t, x: nx, y: ny }; });
  return { nodes, edges: E.map(([a, b]) => ['n' + b, 'n' + a]), start: 'n' + startId, top: top.map(i => 'n' + i), boss: P(boss[0], boss[1]), ratio: h / w,
    bags: { dark: ['elite', 'elite', 'elite', 'enc', 'enc', 'enc', 'event', 'event'], light: ['event', 'shop', 'shop', 'enc', 'rest', 'rest', 'rest'] } };
}
const MAP_BOARD_2 = mkBoard(2384, 5304, {
  1: ['rest', 176, 222], 2: ['rest', 229, 222], 3: ['rest', 286, 222], 4: ['rest', 343, 222],
  5: ['dark', 162, 276], 6: ['enc', 238, 278], 7: ['event', 297, 289], 8: ['elite', 352, 270],
  9: ['event', 152, 359], 10: ['light', 216, 354], 11: ['event', 305, 355], 12: ['event', 363, 343],
  13: ['dark', 155, 421], 14: ['dark', 205, 463], 15: ['dark', 257, 445], 16: ['light', 315, 439], 17: ['light', 366, 417],
  18: ['light', 157, 524], 19: ['light', 231, 538], 20: ['dark', 310, 542], 21: ['dark', 366, 523],
  22: ['dark', 158, 614], 23: ['dark', 234, 640], 24: ['enc', 298, 623], 25: ['light', 359, 613],
  26: ['shop', 191, 728], 27: ['light', 256, 722], 28: ['enc', 322, 714],
  29: ['enc', 203, 795], 30: ['event', 267, 795], 31: ['event', 325, 808], 32: ['enc', 257, 859],
}, [[1, 5], [2, 6], [3, 7], [4, 8], [5, 9], [5, 10], [6, 10], [7, 11], [8, 11], [8, 12], [9, 13], [10, 14], [10, 15], [11, 15], [11, 16], [12, 17],
  [13, 18], [14, 18], [14, 19], [15, 19], [16, 20], [16, 21], [17, 21], [18, 22], [19, 22], [19, 23], [19, 24], [20, 24], [21, 25],
  [22, 26], [23, 27], [24, 27], [24, 28], [25, 28], [26, 29], [27, 30], [28, 31], [29, 32], [30, 32], [31, 32]], [1, 2, 3, 4], [262, 140], 32);
const MAP_BOARD_3 = mkBoard(2386, 5339, {
  1: ['rest', 178, 233], 2: ['rest', 247, 233], 3: ['rest', 304, 233], 4: ['rest', 361, 233],
  5: ['dark', 177, 303], 6: ['shop', 237, 311], 7: ['dark', 293, 325], 8: ['dark', 355, 306],
  9: ['light', 162, 382], 10: ['dark', 218, 403], 11: ['enc', 265, 414], 12: ['light', 309, 423], 13: ['event', 359, 393],
  14: ['enc', 161, 487], 15: ['light', 219, 502], 16: ['dark', 294, 511], 17: ['dark', 356, 480],
  18: ['dark', 172, 590], 19: ['event', 235, 590], 20: ['light', 292, 604], 21: ['light', 355, 582],
  22: ['light', 232, 678], 23: ['dark', 294, 698], 24: ['event', 352, 698], 25: ['light', 175, 702],
  26: ['event', 199, 782], 27: ['event', 264, 770], 28: ['enc', 341, 784], 29: ['enc', 263, 854],
}, [[1, 5], [2, 6], [3, 7], [4, 8], [5, 9], [6, 10], [6, 11], [7, 12], [8, 12], [8, 13], [9, 14], [10, 14], [11, 15], [11, 16], [12, 16], [13, 17],
  [14, 18], [15, 18], [16, 19], [16, 20], [16, 21], [17, 21], [18, 25], [18, 22], [19, 22], [20, 23], [21, 24], [25, 26], [22, 27], [23, 27], [24, 28],
  [26, 29], [27, 29], [28, 29]], [1, 2, 3, 4], [270, 140], 29);
const MAP_BOARDS = { 1: MAP_BOARD_1, 2: MAP_BOARD_2, 3: MAP_BOARD_3 };
if (typeof module !== 'undefined') module.exports = { MAP_BOARD_1, MAP_BOARDS };
