import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../js/parser.js';
import { wochenStart, harteSaetze, e1rm, wochenUebersicht } from '../js/kennzahlen.js';

const mapping = JSON.parse(readFileSync(new URL('../data/mapping.json', import.meta.url)));

test('wochenStart: Montag der Woche', () => {
  assert.equal(wochenStart('2026-11-30'), '2026-11-30'); // Mo
  assert.equal(wochenStart('2026-12-06'), '2026-11-30'); // So
  assert.equal(wochenStart('2027-01-01'), '2026-12-28'); // Fr, über den Jahreswechsel
});

test('Harte Sätze: nur Hauptmuskel zählt', () => {
  const { tage } = parse(`## 2026-11-24 PULL
Pulldown 55 12,10,9
Rudern 50 11,10
EZ-Curl 25 10,9,8
## 2026-11-27
BSS 16 10,9
## 2026-12-01
Squat 70 9,8`, mapping);
  const s = harteSaetze(tage, mapping);
  assert.deepEqual(s['2026-11-23'], { ruecken: 5, bizeps: 3, quadrizeps: 2 });
  assert.deepEqual(s['2026-11-30'], { quadrizeps: 2 });
});

test('Mindestanteil 0.5: Nebenmuskeln zählen mit', () => {
  const m = { ...mapping, satzzaehlung: { mindestanteil: 0.5 } };
  const { tage } = parse(`## 2026-11-24\nPulldown 55 12,10,9`, m);
  assert.deepEqual(harteSaetze(tage, m)['2026-11-23'], { ruecken: 3, bizeps: 3 });
});

test('Epley', () => {
  assert.equal(e1rm(100, 1), 100);
  assert.equal(e1rm(60, 10), 80);
  assert.equal(e1rm(null, 15), null);
});

test('Wochenübersicht: Sätze, Tonnage, Körpergewicht, Rekorde', () => {
  const { tage } = parse(`## 2026-11-23
KG 79
Squat 60 10,10
BSS 16 10
Bauch 15,15
## 2026-11-26
KG 78,5
## 2026-11-30
Squat 60 12,10
BSS 16 9
Bankdrücken 60 8`, mapping);
  const [, w2b] = wochenUebersicht(parse(`## 2026-11-23\nSquat 1 1\n## 2026-11-30\nHammerCurl 12.5kg (10,9)`, mapping).tage, mapping);
  assert.equal(w2b.tonnage, 2 * 12.5 * 19);           // pro Arm -> doppelt
  assert.deepEqual(w2b.muskeln, { bizeps: 2 });       // Sätze zählen einmal
  const [w1, w2] = wochenUebersicht(tage, mapping);
  assert.equal(w1.start, '2026-11-23');
  assert.equal(w1.saetze, 5);
  assert.equal(w1.tonnage, 60 * 20 + 2 * 16 * 10); // BSS einbeinig doppelt, Bauch 0
  assert.equal(w1.koerpergewicht, 78.5);           // letzter Wert der Woche
  assert.deepEqual(w1.rekorde, []);                // erste Woche: nichts zu schlagen
  assert.equal(w2.koerpergewicht, null);
  // Squat 60×12 > 60×10 -> Rekord. BSS schlechter, Bankdrücken neu -> kein Rekord
  assert.deepEqual(w2.rekorde.map((r) => r.id), ['squat']);
  assert.deepEqual(w2.muskeln, { quadrizeps: 3, brust: 1 });
  assert.equal(w2.bestE1rm.squat, 60 * (1 + 12 / 30));
  assert.equal(w1.bestE1rm.bauch, undefined); // ohne Gewicht kein 1RM
});
