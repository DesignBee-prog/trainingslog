// Kennzahlen aus gespeicherten Tagen. Reine Funktionen, kein DOM.

import { t as tx } from './i18n.js';

/** Montag der ISO-Woche als "JJJJ-MM-TT" – dient als Wochenschlüssel. */
export function wochenStart(datum) {
  const d = new Date(datum + 'T00:00:00Z');
  const tag = (d.getUTCDay() + 6) % 7; // Mo = 0
  d.setUTCDate(d.getUTCDate() - tag);
  return d.toISOString().slice(0, 10);
}

/**
 * Harte Sätze pro Woche und Muskelgruppe.
 * Ein Satz zählt für jede Muskelgruppe, deren Anteil >= mindestanteil ist
 * (Standard 1.0 = nur Hauptmuskel). Einbeinige Übungen: ein Satz = beide
 * Beine nacheinander, zählt also einmal.
 * Rückgabe: { "2026-11-23": { quadrizeps: 5, ... }, ... }
 */
export function harteSaetze(tage, mapping) {
  const min = mapping.satzzaehlung?.mindestanteil ?? 1.0;
  const proWoche = {};
  for (const t of tage) {
    const w = (proWoche[wochenStart(t.datum)] ??= {});
    for (const u of t.uebungen) {
      const ex = mapping.uebungen[u.id];
      if (!ex) continue; // Übung inzwischen aus dem Mapping entfernt
      for (const [muskel, anteil] of Object.entries(ex.muskeln)) {
        if (anteil >= min) w[muskel] = (w[muskel] ?? 0) + u.wdh.length;
      }
    }
  }
  return proWoche;
}

/** Geschätztes 1RM nach Epley. Ohne Gewicht (Körpergewicht) kein Wert. */
export function e1rm(gewicht, wdh) {
  if (gewicht === null || gewicht === undefined || wdh <= 0) return null;
  return wdh === 1 ? gewicht : gewicht * (1 + wdh / 30);
}

/** Bestes geschätztes 1RM einer Übung an einem Tag (über alle Sätze). */
function bestesE1rm(u) {
  return Math.max(...u.wdh.map((w) => e1rm(u.gewicht, w) ?? -Infinity));
}

/**
 * Eine Zeile pro Woche (aufsteigend), mit allem, was Kacheln und
 * Diagramme brauchen.
 *   start          Montag der Woche
 *   saetze         alle Sätze der Woche
 *   tonnage        kg × Wdh., einbeinig/einarmig doppelt, ohne Gewicht = 0
 *   koerpergewicht letzter Wert der Woche oder null
 *   rekorde        [{ id, e1rm, vorher, datum }] – nur wenn die Übung
 *                  schon früher vorkam und das alte Bestes übertroffen ist
 *   muskeln        harte Sätze pro Muskelgruppe
 *   bestE1rm       { id: bestes geschätztes 1RM der Woche }
 */
export function wochenUebersicht(tage, mapping) {
  const muskeln = harteSaetze(tage, mapping);
  const wochen = new Map();
  for (const t of [...tage].sort((a, b) => a.datum.localeCompare(b.datum))) {
    const start = wochenStart(t.datum);
    if (!wochen.has(start)) {
      wochen.set(start, { start, saetze: 0, tonnage: 0, koerpergewicht: null, tage: [], muskeln: muskeln[start] ?? {} });
    }
    const w = wochen.get(start);
    w.tage.push(t);
    if (t.koerpergewicht != null) w.koerpergewicht = t.koerpergewicht;
    for (const u of t.uebungen) {
      const ex = mapping.uebungen[u.id];
      // Gewicht gilt pro Seite (einbeinig, einarmig, Kurzhantel je Arm): beide Seiten zählen
      const faktor = ex?.einbeinig || ex?.einarmig || ex?.pro_seite ? 2 : 1;
      w.saetze += u.wdh.length;
      if (u.gewicht != null) w.tonnage += faktor * u.gewicht * u.wdh.reduce((a, b) => a + b, 0);
    }
  }

  const bestes = new Map(); // id -> bestes e1RM aller früheren Wochen
  const liste = [...wochen.values()];
  for (const w of liste) {
    const dieseWoche = new Map(); // id -> { e1rm, datum }
    for (const t of w.tage) {
      for (const u of t.uebungen) {
        const v = bestesE1rm(u);
        if (v === -Infinity) continue;
        if (!dieseWoche.has(u.id) || v > dieseWoche.get(u.id).e1rm) dieseWoche.set(u.id, { e1rm: v, datum: t.datum });
      }
    }
    w.bestE1rm = Object.fromEntries([...dieseWoche].map(([id, { e1rm: v }]) => [id, v]));
    w.rekorde = [];
    for (const [id, { e1rm: v, datum }] of dieseWoche) {
      const alt = bestes.get(id);
      if (alt !== undefined && v > alt + 1e-9) w.rekorde.push({ id, e1rm: v, vorher: alt, datum });
      if (alt === undefined || v > alt) bestes.set(id, v);
    }
    delete w.tage;
  }
  return liste;
}

/** Übung für einen kleinen Muskel? (Hauptmuskel steht in "kleine_muskeln") */
export function istKlein(id, mapping) {
  const klein = new Set(mapping.kleine_muskeln ?? []);
  const haupt = Object.entries(mapping.uebungen[id]?.muskeln ?? {}).filter(([, a]) => a >= 1).map(([m]) => m);
  return haupt.length > 0 && haupt.every((m) => klein.has(m));
}

// Wiederholungsziel für grün; je Übung überschreibbar mit ziel_wdh in mapping.json
const ZIEL_WDH = 12;
const summe = (a) => a.reduce((x, y) => x + y, 0);
const tagNrVon = (datum) => new Date(datum + 'T00:00:00Z').getUTCDay();

/**
 * Progressions-Ampel je Übung und Wochentag (Bench am Mittwoch und Samstag
 * sind getrennte Reihen mit eigenem Gewicht). Bewertet wird die letzte
 * Einheit der neuesten Woche gegen die Einheit davor am selben Wochentag.
 *   gruen  alle Sätze >= Ziel (12, Seitheben/Waden/Shrugs 15, Bauch 20) -> Gewicht erhöhen
 *   gelb   Fortschritt: neuer Bestwert bei diesem Gewicht oder höheres Gewicht
 *   rot    nur große Muskeln: weniger Wdh. als zuletzt, oder seit zwei
 *          Einheiten kein neuer Bestwert beim selben Gewicht
 *   grau   gehalten (kleine Muskeln), Gewicht reduziert oder erste Einheit
 */
export function ampel(tage, mapping) {
  const sortiert = [...tage].sort((a, b) => a.datum.localeCompare(b.datum));
  if (!sortiert.length) return [];
  const neuesteWoche = wochenStart(sortiert.at(-1).datum);
  const reihen = new Map();
  for (const t of sortiert) {
    for (const u of t.uebungen) {
      if (u.gewicht == null) continue;
      const key = `${tagNrVon(t.datum)}|${u.id}`;
      if (!reihen.has(key)) reihen.set(key, []);
      reihen.get(key).push({ datum: t.datum, gewicht: u.gewicht, wdh: u.wdh });
    }
  }
  const ergebnis = [];
  for (const [key, r] of reihen) {
    const jetzt = r.at(-1);
    if (wochenStart(jetzt.datum) !== neuesteWoche) continue; // nicht mehr im Plan
    const vor = r.at(-2);
    const id = key.split('|')[1];
    const klein = istKlein(id, mapping);
    let status, grund;
    const ziel = mapping.uebungen[id]?.ziel_wdh ?? ZIEL_WDH;
    if (jetzt.wdh.every((w) => w >= ziel)) [status, grund] = ['gruen', tx('g.alle12', { n: ziel })];
    else if (!vor) [status, grund] = ['grau', tx('g.erste')];
    else if (jetzt.gewicht > vor.gewicht) [status, grund] = ['gelb', tx('g.neuesGewicht')];
    else if (jetzt.gewicht < vor.gewicht) [status, grund] = ['grau', tx('g.reduziert')];
    else {
      // Fortschritt = neuer Bestwert bei diesem Gewicht (19 -> 18 -> 19 ist Stillstand)
      const gleich = [];
      for (let i = r.length - 2; i >= 0 && r[i].gewicht === jetzt.gewicht; i--) gleich.push(summe(r[i].wdh));
      const best = Math.max(...gleich);
      const d = summe(jetzt.wdh) - summe(vor.wdh);
      if (summe(jetzt.wdh) > best) [status, grund] = ['gelb', tx('g.wdh', { d: `+${d}` })];
      else if (!klein && d < 0) [status, grund] = ['rot', tx('g.wdh', { d })];
      else if (!klein && gleich.length >= 2) [status, grund] = ['rot', tx('g.stillstand')];
      else [status, grund] = ['grau', tx('g.gehalten')];
    }
    ergebnis.push({ key, id, tagNr: tagNrVon(jetzt.datum), datum: jetzt.datum, gewicht: jetzt.gewicht, wdh: jetzt.wdh, vorher: vor?.wdh ?? null, status, grund, klein });
  }
  return ergebnis;
}
