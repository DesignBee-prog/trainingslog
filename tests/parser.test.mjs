import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, buildIndex, normKey } from '../js/parser.js';

const mapping = JSON.parse(readFileSync(new URL('../data/mapping.json', import.meta.url)));
const p = (t) => parse(t, mapping);

test('Mapping hat keine doppelten Synonyme', () => {
  assert.deepEqual(buildIndex(mapping).konflikte, []);
});

test('normKey ignoriert Schreibweise', () => {
  assert.equal(normKey('EZ-Curl'), normKey('ez curl'));
  assert.equal(normKey('Bankdrücken'), normKey('bankdruecken'));
});

test('Beispiel aus den Notizen', () => {
  const r = p(`## 2026-11-30 BACAK
Squat 70 9,8,6
Beinstrecker einbeinig 32 9,8
Beinbeuger 20 12,12`);
  assert.equal(r.fehlerAnzahl, 0);
  assert.equal(r.tage.length, 1);
  const t = r.tage[0];
  assert.equal(t.datum, '2026-11-30');
  assert.equal(t.label, 'BACAK');
  assert.deepEqual(t.uebungen[0], { id: 'squat', gewicht: 70, wdh: [9, 8, 6] });
  assert.equal(t.uebungen[1].id, 'beinstrecker_einbeinig');
  assert.equal(r.zeilen[2].einbeinig, true);
  assert.equal(r.zeilen[0].wochentag, 'Mo');
});

test('Kommazahl beim Gewicht, Leerzeichen nach Komma, 3x10, ohne Gewicht', () => {
  const r = p(`## 2026-11-30
Seitheben 7,5 12, 11, 10
Wadenheben 40 3x15
Bauch 15,15`);
  assert.equal(r.fehlerAnzahl, 0);
  assert.deepEqual(r.tage[0].uebungen, [
    { id: 'seitheben', gewicht: 7.5, wdh: [12, 11, 10] },
    { id: 'wadenheben', gewicht: 40, wdh: [15, 15, 15] },
    { id: 'bauch', gewicht: null, wdh: [15, 15] },
  ]);
});

test('Synonyme und deutsches Datum', () => {
  const r = p(`## 24.11.2026 PULL
Row 50 10,10
Latzug 55 12,10`);
  assert.equal(r.fehlerAnzahl, 0);
  assert.equal(r.tage[0].datum, '2026-11-24');
  assert.deepEqual(r.tage[0].uebungen.map(u => u.id), ['rudern', 'pulldown']);
});

test('Tippfehler im Namen wird rot, nicht verschluckt', () => {
  const r = p(`## 2026-11-25
Bankdrückn 60 8,7,6
Butterfly 40 12,12`);
  assert.equal(r.fehlerAnzahl, 1);
  assert.match(r.zeilen[1].fehler, /Bankdrückn/);
  assert.equal(r.tage[0].uebungen.length, 1);
});

test('Zeile ohne Wiederholungen, ungültiges Datum, Übung vor Datum', () => {
  const r = p(`Squat 70 9,8
## 2026-02-30
## 2026-11-30
Squat 70
Squat schwer`);
  assert.equal(r.fehlerAnzahl, 3);
  assert.match(r.zeilen[3].warnungen[0], /Nur eine Zahl/);
  assert.match(r.zeilen[0].fehler, /vor dem ersten Datum/);
  assert.match(r.zeilen[1].fehler, /kein gültiges Datum/);
  assert.match(r.zeilen[4].fehler, /Keine Wiederholungen/);
});

test('Körpergewicht als KG', () => {
  for (const zeile of ['KG 78,5', 'kg 78.5', 'KG 78,5kg', 'Gewicht 78,5']) {
    const r = p(`## 2026-11-30\n${zeile}`);
    assert.equal(r.fehlerAnzahl, 0, zeile);
    assert.equal(r.tage[0].koerpergewicht, 78.5, zeile);
  }
});

test('"kg" mit Leerzeichen nach dem Gewicht', () => {
  const r = p(`## 2026-11-30\nSquat 70 kg 9,8,6`);
  assert.equal(r.fehlerAnzahl, 0);
  assert.deepEqual(r.tage[0].uebungen[0], { id: 'squat', gewicht: 70, wdh: [9, 8, 6] });
});

test('Warnung bei vertauschten Zahlen', () => {
  const r = p(`## 2026-11-30
Squat 9,8,6 70`);
  // "9,8,6" ist kein Gewicht -> Name "Squat 9,8,6" unbekannt -> rot
  assert.equal(r.fehlerAnzahl, 1);
  const r2 = p(`## 2026-11-30
Squat 70, 9,8`);
  // wird zu Wdh. 70,9,8 ohne Gewicht -> gelbe Warnung
  assert.equal(r2.warnAnzahl, 1);
});

test('Rohtext pro Tag bleibt erhalten (für Korrekturen)', () => {
  const r = p(`## 2026-11-30 BACAK
Squat 70 9,8

## 2026-12-01 PULL
Row 50 10`);
  assert.equal(r.tage[0].roh, '## 2026-11-30 BACAK\nSquat 70 9,8');
});
