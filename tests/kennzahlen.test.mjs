import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../js/parser.js';
import { wochenStart, harteSaetze } from '../js/kennzahlen.js';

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
