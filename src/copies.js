/* Zweit-Kopien im Beschwörungsstapel: gleiche Karte, eigener Platz im Stapel (jede Karte nur so oft wie vorhanden) */
'use strict';
const CARD_COPIES = {
  '10_03': '10_00', '10_07': '10_01', '10_04': '10_02', '10_06': '10_05', // Gremlins: je 2
  '10_14': '10_12', '10_16': '10_12', '10_18': '10_12', '10_20': '10_12', '10_22': '10_12', // Wächter A: 6
  '10_15': '10_13', '10_17': '10_13', '10_19': '10_13', '10_21': '10_13', // Wächter B: 5
  '10_36': '10_35', '10_37': '10_35', '10_38': '10_35', // Kugeln: 4
};
for (const c in CARD_COPIES) { const o = CARD_COPIES[c];
  if (typeof EN !== 'undefined' && EN[o] && !EN[c]) EN[c] = EN[o];
  if (typeof HPTRACK !== 'undefined' && HPTRACK[o] && !HPTRACK[c]) HPTRACK[c] = HPTRACK[o];
  if (typeof ENEMY_ROWS !== 'undefined' && ENEMY_ROWS[o] && !ENEMY_ROWS[c]) ENEMY_ROWS[c] = ENEMY_ROWS[o];
  if (typeof IMGMAP !== 'undefined' && IMGMAP[o] && !IMGMAP[c]) IMGMAP[c] = Object.assign({}, IMGMAP[o], { i: +c.slice(3), g: [] });
}
if (typeof SUMMON !== 'undefined') Object.assign(SUMMON, {
  grem: ['10_00', '10_03', '10_01', '10_07', '10_02', '10_04', '10_05', '10_06'],
  sentryA: ['10_12', '10_14', '10_16', '10_18', '10_20', '10_22'], sentryB: ['10_13', '10_15', '10_17', '10_19', '10_21'],
  orb: ['10_35', '10_36', '10_37', '10_38'],
});
