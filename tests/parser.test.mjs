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
  assert.equal(r.zeilen[2].einseitig, 'einbeinig');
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
  assert.match(r.zeilen[4].fehler, /weder Übung noch Zwischenüberschrift/);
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

const PLAN = `PAZARTESİ 30.11.2026 – BACAK KARIN
KG 78,5
Squat 70kg (9,8,6)
Beinstrecker sgl. 32kg (10,9)
Beinbeuger 45kg (12,12)
CalfRaise 95.3kg (12,8)
Bauch Maschine 73kg (14,11)

SALI 01.12.2026 – SIRT BİCEPS
Sırt
Pulldown 73kg (11,9,7)
Row 45kg (12,12)
Bizeps
Biceps Ez Curl 10kg (12,8)
*HammerCurl 12.5kg (9,9)
*SpiderCurl 7.9kg (10,9)
Shrugs 30kg (17,15)

ÇARŞAMBA 02.12.2026 – GÖĞÜS TRİCEPS OMUZ
Omuz-Triceps
Lateral raise cable 5.7kg (11,8, )
Cable Cross 5.7kg (11,8)
Omuz Press 40kg (14,11)
Push-Downs 23.8kg (12,11)
One hand overhead 5kg (10,8)
Göğüs
Bench 59kg (7,5)
Butterfly 79kg (11,10)

PERŞEMBE 03.12.2026 – PAUSE

CUMA 04.12.2026 – SIRT BİCEPS + BACAK
Sırt
Pulldown 73kg (,,)
Row 45kg (,)
Bizeps (Supersatz)
Biceps Ez Curl 10kg (,)
*HammerCurl 12.5kg (,)
*SpiderCurl 10.2kg (,)
Bacak
BSS (, , )
Beinbeuger (,)`;

test('Echter Plan: alles verstanden, Leeres bleibt offen', () => {
  const r = p(PLAN);
  assert.equal(r.fehlerAnzahl, 0, JSON.stringify(r.zeilen.filter(z => z.fehler)));
  // Pause und Freitag (nur leere Übungen) werden nicht gespeichert
  assert.deepEqual(r.tage.map(t => t.datum), ['2026-11-30', '2026-12-01', '2026-12-02']);
  assert.equal(r.tage[0].koerpergewicht, 78.5);
  assert.deepEqual(r.tage[0].uebungen[3], { id: 'wadenheben', gewicht: 95.3, wdh: [12, 8] });
  assert.deepEqual(r.tage[1].uebungen.map(u => u.id), ['pulldown', 'rudern', 'ez_curl', 'hammer_curl', 'spider_curl', 'shrugs']);
  assert.equal(r.offenAnzahl, 7);
  const typ = (text) => r.zeilen.find(z => z.raw === text).typ;
  assert.equal(typ('Sırt'), 'abschnitt');
  assert.equal(typ('Bizeps (Supersatz)'), 'abschnitt');
  assert.equal(typ('BSS (, , )'), 'offen');
  // "(11,8, )" -> zwei Sätze, Warnung für den leeren dritten
  const lat = r.zeilen.find(z => z.raw.startsWith('Lateral'));
  assert.deepEqual([lat.wdh, lat.slots], [[11, 8], 3]);
  assert.match(lat.warnungen[0], /1 von 3 Sätzen leer/);
  assert.equal(r.zeilen.find(z => z.raw.startsWith('One hand')).einseitig, 'einarmig');
});

test('Tageskopf: Wochentag passt nicht, Kopf ohne Datum', () => {
  const r = p(`SALI 30.11.2026 – SIRT\nPulldown 73kg (11)\nPAZARTESİ – BACAK\nSquat 70kg (9)`);
  assert.match(r.zeilen[0].warnungen[0], /passt nicht zum Datum/);
  assert.match(r.zeilen[2].fehler, /ohne Datum/);
  assert.equal(r.zeilen[3].fehler, 'Steht vor dem ersten Datum');
});

test('Fehlendes Gewicht wird gelb', () => {
  const r = p(`## 2026-11-30\nSquat (9,8)`);
  assert.deepEqual(r.zeilen[1].warnungen, ['Kein Gewicht angegeben']);
});
