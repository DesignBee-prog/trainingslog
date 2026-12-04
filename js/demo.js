// Demo-Daten: sechs erfundene Wochen nach Meriçs Plan, als Notizen-Text.
// Deterministisch (fester Zufallsstartwert), damit jeder Aufruf gleich aussieht.

import { WOCHENTAGE_TR } from './parser.js';

// Übung: [Name wie in den Notizen, Startgewicht, Sätze, Steigerung, Stern?]
const PLAN = {
  1: ['BACAK KARIN', [
    ['Squat', 65, 3, 2.5], ['Beinstrecker sgl.', 29, 2, 1.5], ['Beinbeuger', 41, 2, 2],
    ['CalfRaise', 88, 2, 3.6], ['Bauch Maschine', 68, 2, 2.5],
  ]],
  2: ['SIRT BİCEPS', [
    'Sırt', ['Pulldown', 66, 3, 3.5], ['Row', 41, 2, 2], 'Bizeps',
    ['Biceps Ez Curl', 9, 2, 1], ['HammerCurl', 11, 2, 1.25, true], ['SpiderCurl', 6.8, 2, 1.1, true], ['Shrugs', 27, 2, 3],
  ]],
  3: ['GÖĞÜS TRİCEPS OMUZ', [
    'Omuz-Triceps', ['Lateral raise cable', 4.6, 3, 1.1], ['Cable Cross', 4.6, 2, 1.1], ['Omuz Press', 36, 2, 2],
    ['Push-Downs', 21.5, 2, 2.3], ['One hand overhead', 4, 2, 1], 'Göğüs', ['Bench', 57, 2, 2], ['Butterfly', 72, 2, 3.5],
  ]],
  4: ['PAUSE', []],
  5: ['SIRT BİCEPS + BACAK', [
    'Sırt', ['Pulldown', 66, 3, 3.5], ['Row', 41, 2, 2], 'Bizeps (Supersatz)',
    ['Biceps Ez Curl', 9, 2, 1], ['HammerCurl', 11, 2, 1.25, true], ['SpiderCurl', 9, 2, 1.2, true],
    'Bacak', ['Beinstrecker', 45, 3, 2.5], ['Beinbeuger', 41, 2, 2],
  ]],
  6: ['GÖĞÜS TRİCEPS OMUZ', [
    'Omuz-Triceps', ['Lateral raise cable', 4.6, 3, 1.1], ['Cable Cross', 4.6, 2, 1.1], ['Omuz Press', 36, 2, 2],
    ['Push-Downs', 21.5, 2, 2.3], ['One hand overhead', 6, 2, 1], 'Göğüs', ['Bench', 62, 2, 2], ['Butterfly', 72, 2, 3.5],
    ['Bauch Maschine', 68, 2, 2.5],
  ]],
  0: ['PAUSE', []],
};

// Bench stagniert absichtlich – damit die Warnung sichtbar wird
const STAGNIERT = new Set(['Bench']);

function zufall(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (d) => d.toISOString().slice(0, 10);
const de = (s) => `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}`;
const rund = (x) => Math.round(x * 10) / 10;

/** Text für `wochen` Wochen, die letzte endet am Sonntag vor `bisMontag`. */
export function demoText(bisMontag, wochen = 6) {
  const r = zufall(42);
  const ganz = (a, b) => a + Math.floor(r() * (b - a + 1));
  const stand = new Map(); // "Tag|Übung" -> { gewicht, erste }
  let kg = 79.6;
  const start = new Date(bisMontag + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - 7 * wochen);
  const bloecke = [];

  for (let w = 0; w < wochen; w++) {
    const curlHammer = w % 2 === 0; // Hammer und Spider im Wechsel
    for (let t = 0; t < 7; t++) {
      const d = new Date(start);
      d.setUTCDate(d.getUTCDate() + 7 * w + t);
      const nr = d.getUTCDay();
      const [label, uebungen] = PLAN[nr];
      const zeilen = [`${WOCHENTAGE_TR[nr]} ${de(iso(d))} – ${label}`];
      if (nr === 1) {
        kg = rund(kg - 0.15 + (r() - 0.5) * 0.5);
        zeilen.push(`KG ${String(kg).replace('.', ',')}`);
      }
      for (const u of uebungen) {
        if (typeof u === 'string') { zeilen.push(u); continue; }
        const [name, g0, saetze, schritt, stern] = u;
        const pre = stern ? '*' : '';
        if (stern && (name === 'HammerCurl') !== curlHammer) {
          const s = stand.get(`${nr}|${name}`);
          zeilen.push(`${pre}${name} ${rund(s?.gewicht ?? g0)}kg (${','.repeat(saetze - 1)})`);
          continue;
        }
        const key = `${nr}|${name}`;
        const s = stand.get(key) ?? { gewicht: g0, erste: ganz(8, 10) };
        // Fortschritt: erster Satz +0..2 Wdh.; alle Sätze >= 12 -> nächste Woche schwerer
        const wdh = [];
        for (let i = 0; i < saetze; i++) wdh.push(Math.max(4, s.erste - i * ganz(1, 2)));
        if (STAGNIERT.has(name)) { wdh[0] = 7 + ganz(-1, 0); if (wdh[1]) wdh[1] = 5 + ganz(0, 1); }
        zeilen.push(`${pre}${name} ${rund(s.gewicht)}kg (${wdh.join(',')})`);
        if (!STAGNIERT.has(name)) {
          if (wdh.every((x) => x >= 12)) { s.gewicht += schritt; s.erste = ganz(11, 12); }
          else s.erste += ganz(1, 2);
          if (s.erste > 15) s.erste = 15;
        }
        stand.set(key, s);
      }
      bloecke.push(zeilen.join('\n'));
    }
  }
  return bloecke.join('\n\n');
}
