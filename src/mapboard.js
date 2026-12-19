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
if (typeof module !== 'undefined') module.exports = { MAP_BOARD_1 };
