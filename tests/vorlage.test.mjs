import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../js/parser.js';
import { vorlage, vorlagenMontag, merkeAufbau } from '../js/vorlage.js';

const mapping = JSON.parse(readFileSync(new URL('../data/mapping.json', import.meta.url)));

test('vorlagenMontag: sonntags die nächste Woche, sonst die laufende', () => {
  assert.equal(vorlagenMontag(new Date(2026, 11, 6)), '2026-12-07'); // So 06.12.
  assert.equal(vorlagenMontag(new Date(2026, 11, 2)), '2026-11-30'); // Mi 02.12.
  assert.equal(vorlagenMontag(new Date(2026, 11, 7)), '2026-12-07'); // Mo 07.12.
});

test('vorlagenMontag: Woche mit gespeicherten Tagen -> nächste Woche', () => {
  const daten = ['2026-11-30', '2026-12-01', '2026-12-02'];
  assert.equal(vorlagenMontag(new Date(2026, 11, 3), daten), '2026-12-07'); // Do, Mo–Mi gespeichert
  assert.equal(vorlagenMontag(new Date(2026, 11, 6), daten), '2026-12-07'); // So
  assert.equal(vorlagenMontag(new Date(2026, 11, 3), ['2026-11-25']), '2026-11-30'); // nur Vorwoche
});

test('Vorlage aus der gespeicherten Woche', () => {
  const { tage } = parse(`PAZARTESİ 30.11.2026 – BACAK KARIN
KG 78,5
Squat 70kg (9,8,6)
CalfRaise 95.3kg (12,8)

SALI 01.12.2026 – SIRT BİCEPS
Sırt
Pulldown 73kg (11,9,7)
Bizeps
*HammerCurl 12.5kg (9,9)
*SpiderCurl 7.9kg (,)

ÇARŞAMBA 02.12.2026 – GÖĞÜS TRİCEPS OMUZ
Lateral raise cable 5.7kg (11,8, )
BSS (, , )`, mapping);
  const { text, hatVorbild } = vorlage(tage, mapping, '2026-12-07');
  assert.equal(hatVorbild, true);
  assert.equal(text, `PAZARTESİ 07.12.2026 – BACAK KARIN
KG
Squat 70kg (,,) [9,8,6]
CalfRaise 95.3kg (,) [12,8]

SALI 08.12.2026 – SIRT BİCEPS
Sırt
Pulldown 73kg (,,) [11,9,7]
Bizeps
*HammerCurl 12.5kg (,) [9,9]
*SpiderCurl 7.9kg (,)

ÇARŞAMBA 09.12.2026 – GÖĞÜS TRİCEPS OMUZ
Lateral raise cable 5.7kg (,,) [11,8]
BSS (,,)

PERŞEMBE 10.12.2026 – PAUSE

CUMA 11.12.2026 – PAUSE

CUMARTESİ 12.12.2026 – PAUSE

PAZAR 13.12.2026 – PAUSE
`);
  // Die Vorlage selbst ist fehlerfrei und speichert nichts (alles offen)
  const r = parse(text, mapping);
  assert.equal(r.fehlerAnzahl, 0);
  assert.equal(r.tage.length, 0);
});

test('Ohne gespeicherte Woche: nur Köpfe, KG unter Montag', () => {
  const { text, hatVorbild } = vorlage([], mapping, '2026-12-07');
  assert.equal(hatVorbild, false);
  assert.ok(text.startsWith('PAZARTESİ 07.12.2026 – PAUSE\nKG\n\nSALI 08.12.2026'));
});

test('Leerer Tag behält seinen Aufbau in der Vorlage', () => {
  const r = parse(`CUMA 04.12.2026 – SIRT BİCEPS + BACAK
Sırt
Pulldown 73kg (,,)
Bacak
BSS (, , )

PERŞEMBE 03.12.2026 – PAUSE`, mapping);
  assert.equal(r.tage.length, 0);              // nichts als Training gespeichert
  const vorlagen = merkeAufbau({}, r.alleTage);
  const { text } = vorlage([], mapping, '2026-12-07', vorlagen);
  assert.match(text, /CUMA 11\.12\.2026 – SIRT BİCEPS \+ BACAK\nSırt\nPulldown 73kg \(,,\)\nBacak\nBSS \(,,\)/);
  assert.match(text, /PERŞEMBE 10\.12\.2026 – PAUSE/);
});

test('merkeAufbau: älterer Tag überschreibt nicht den neueren', () => {
  const v = merkeAufbau({ 1: { datum: '2026-12-07', label: 'NEU', roh: 'x' } }, [{ datum: '2026-11-30', label: 'ALT', roh: 'y' }]);
  assert.equal(v[1].label, 'NEU');
});

test('Grüne Ampel: Pfeil in der Vorlage, Parser ignoriert ihn', () => {
  const { tage } = parse(`PAZARTESİ 30.11.2026 – BACAK
Squat 70kg (12,12,13)
Beinbeuger 45kg (12,11)`, mapping);
  const { text } = vorlage(tage, mapping, '2026-12-07');
  assert.match(text, /^Squat 70kg ↑ \(,,\) \[12,12,13\]$/m);
  assert.match(text, /^Beinbeuger 45kg \(,\) \[12,11\]$/m);
  const r = parse('PAZARTESİ 07.12.2026 – BACAK\nSquat 72.5kg ↑ (10,9,8) [12,12,13]', mapping);
  assert.equal(r.fehlerAnzahl, 0);
  assert.deepEqual(r.tage[0].uebungen[0], { id: 'squat', gewicht: 72.5, wdh: [10, 9, 8] });
});

test('Vergessene Übung: alte Wdh. in [..] werden nicht gespeichert', () => {
  const r = parse('PAZARTESİ 07.12.2026 – BACAK\nSquat 70kg (,,) [9,8,6]\nBeinbeuger 45kg (12,11) [12,12]', mapping);
  assert.equal(r.zeilen[1].typ, 'offen');
  assert.deepEqual(r.tage[0].uebungen, [{ id: 'beinbeuger', gewicht: 45, wdh: [12, 11] }]);
});
