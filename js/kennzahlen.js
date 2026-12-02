// Kennzahlen aus gespeicherten Tagen. Reine Funktionen, kein DOM.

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
