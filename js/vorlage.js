// Vorlage für die nächste Woche: nimmt für jeden Wochentag den letzten
// gespeicherten Tag als Vorbild, setzt das neue Datum ein, behält Gewichte,
// leert die Wiederholungen und schreibt die alten als Ziel in [..] dahinter.
// Reine Funktionen, kein DOM.

import { parse, buildIndex, WOCHENTAGE_TR } from './parser.js';
import { wochenStart, ampel } from './kennzahlen.js';

const iso = (d) => d.toISOString().slice(0, 10);
function plusTage(isoDatum, n) {
  const d = new Date(isoDatum + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
const tagNr = (isoDatum) => new Date(isoDatum + 'T00:00:00Z').getUTCDay();
const deDatum = (isoDatum) => `${isoDatum.slice(8, 10)}.${isoDatum.slice(5, 7)}.${isoDatum.slice(0, 4)}`;
// 95.3 -> "95.3kg" (Punkt wie in den Notizen)
const kg = (g) => (g === null || g === undefined ? '' : ` ${String(g)}kg`);

/**
 * Montag der Vorlagen-Woche: die Woche, in der "morgen" liegt (sonntags also
 * die nächste) – aber nie eine Woche, in der schon Tage gespeichert sind.
 * Sonst hätte die Vorlage mitten in der Woche kein Vorbild.
 */
export function vorlagenMontag(heute = new Date(), daten = []) {
  const morgen = new Date(Date.UTC(heute.getFullYear(), heute.getMonth(), heute.getDate() + 1));
  let montag = wochenStart(iso(morgen));
  const neuester = daten.reduce((m, d) => (d > m ? d : m), '');
  if (neuester && neuester >= montag) montag = plusTage(wochenStart(neuester), 7);
  return montag;
}

function kopf(datum, label) {
  return `${WOCHENTAGE_TR[tagNr(datum)]} ${deDatum(datum)}${label ? ` – ${label}` : ''}`;
}

/** Schreibt einen gespeicherten Tag als leere Vorlage für ein neues Datum um. */
function umschreiben(tag, neuesDatum, mapping, idx, erhoehen) {
  const { zeilen } = parse(tag.roh, mapping, idx);
  return zeilen.map((z) => {
    switch (z.typ) {
      case 'kopf': return kopf(neuesDatum, z.label ?? tag.label);
      case 'gewicht': return 'KG';
      case 'uebung':
      case 'offen':
        if (z.kgZeile) return 'KG';
        if (z.fehler || z.name === undefined) return z.raw.trim();
        {
          const pfeil = z.id && erhoehen.has(`${tagNr(tag.datum)}|${z.id}`) ? ' ↑' : '';
          // Letzte Wiederholungen als Ziel in eckigen Klammern (nur wenn ausgefüllt)
          const ziel = z.typ === 'uebung' && z.wdh?.length ? ` [${z.wdh.join(',')}]` : '';
          return `${z.stern ? '*' : ''}${z.name}${kg(z.gewicht)}${pfeil} (${','.repeat(Math.max(1, z.slots) - 1)})${ziel}`;
        }
      case 'leer': return '';
      default: return z.raw.trim(); // Abschnitt, Unbekanntes
    }
  }).join('\n').trimEnd();
}

/**
 * Merkt sich pro Wochentag den neuesten Aufbau – auch von Tagen, die leer
 * blieben und deshalb nicht als Training gespeichert werden.
 * vorlagen: { "1": { datum, label, roh }, ... }  (Schlüssel = getUTCDay)
 */
export function merkeAufbau(vorlagen, alleTage) {
  const neu = { ...vorlagen };
  for (const t of alleTage) {
    const k = String(tagNr(t.datum));
    if (!neu[k] || neu[k].datum <= t.datum) neu[k] = { datum: t.datum, label: t.label, roh: t.roh };
  }
  return neu;
}

/**
 * Text der Vorlage für die Woche ab `montag`.
 * Vorbild je Wochentag: der neueste gespeicherte Tag oder gemerkte Aufbau.
 * Tage ohne Vorbild erscheinen als "– PAUSE".
 */
export function vorlage(tage, mapping, montag, vorlagen = {}) {
  const idx = buildIndex(mapping);
  // Grüne Ampel -> "↑" hinter dem Gewicht: hier erhöhen
  const erhoehen = new Set(ampel(tage.filter((t) => t.datum < montag), mapping).filter((a) => a.status === 'gruen').map((a) => a.key));
  const frueher = [...tage, ...Object.values(vorlagen)]
    .filter((t) => t.datum < montag)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const bloecke = [];
  for (let i = 0; i < 7; i++) {
    const datum = plusTage(montag, i);
    const vorbild = frueher.filter((t) => tagNr(t.datum) === tagNr(datum)).at(-1);
    bloecke.push(vorbild ? umschreiben(vorbild, datum, mapping, idx, erhoehen) : kopf(datum, 'PAUSE'));
  }
  // Körpergewicht: Fehlt eine KG-Zeile ganz, kommt sie unter den Montag
  if (!bloecke.some((b) => /^KG\s*$/m.test(b))) {
    const [erste, ...rest] = bloecke[0].split('\n');
    bloecke[0] = [erste, 'KG', ...rest].join('\n');
  }
  return { text: bloecke.join('\n\n') + '\n', hatVorbild: frueher.length > 0 };
}
