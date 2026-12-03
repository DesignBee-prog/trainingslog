// Verlauf: alle Wochen (neueste oben), aufklappbar, Tage bearbeiten und löschen.

import { t as tx, tn, tagKurz, locale } from './i18n.js';
import { wochenStart } from './kennzahlen.js';

const tm = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const tagNr = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay();
const zahl = (x, st = 0) => x.toLocaleString(locale, { minimumFractionDigits: st, maximumFractionDigits: st });
function plusTage(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * wochen: Ergebnis von wochenUebersicht (für Sätze/Tonnage je Woche)
 * aktionen: { bearbeiten(datum), loeschen(datum) }
 */
export function zeichneVerlauf(tage, wochen, mapping, el, aktionen) {
  const proWoche = new Map();
  for (const t of [...tage].sort((a, b) => b.datum.localeCompare(a.datum))) {
    const w = wochenStart(t.datum);
    if (!proWoche.has(w)) proWoche.set(w, []);
    proWoche.get(w).push(t);
  }
  const kennz = new Map(wochen.map((w) => [w.start, w]));
  const offen = new Set([...el.liste.querySelectorAll('details[open]')].map((d) => d.dataset.woche));

  el.liste.innerHTML = [...proWoche].map(([start, tageDerWoche]) => {
    const k = kennz.get(start);
    const tageHtml = [...tageDerWoche].reverse().map((t) => {
      const saetze = t.uebungen.reduce((s, u) => s + u.wdh.length, 0);
      const zeilen = t.uebungen.map((u) => {
        const g = u.gewicht == null ? tx('v.ohneGewicht') : `${zahl(u.gewicht, u.gewicht % 1 ? 1 : 0)} kg`;
        return `<li><span>${esc(mapping.uebungen[u.id]?.name ?? u.id)}</span><span>${g} × ${u.wdh.join(', ')}</span></li>`;
      }).join('');
      const kg = t.koerpergewicht != null ? `<li><span>${tx('v.kg')}</span><span>${zahl(t.koerpergewicht, 1)} kg</span></li>` : '';
      return `<div class="vtag">
        <div class="vtag-kopf">
          <span><b>${tagKurz(tagNr(t.datum))} ${tm(t.datum)}</b> ${esc(t.label || '')}</span>
          <span class="leise">${tn('n.satz', saetze)}</span>
        </div>
        <ul>${kg}${zeilen}</ul>
        <div class="vtag-knoepfe">
          <button type="button" class="klein" data-aktion="bearbeiten" data-datum="${t.datum}">${tx('verl.bearbeiten')}</button>
          <button type="button" class="klein gefahr" data-aktion="loeschen" data-datum="${t.datum}">${tx('verl.loeschen')}</button>
        </div>
      </div>`;
    }).join('');
    const info = k ? `${tn('n.satz', zahl(k.saetze))} · ${zahl(k.tonnage / 1000, 1)} t` : '';
    return `<details class="vwoche" data-woche="${start}"${offen.has(start) ? ' open' : ''}>
      <summary><span>${tm(start)}–${tm(plusTage(start, 6))}</span><span class="leise">${tn('n.tag', tageDerWoche.length)} · ${info}</span></summary>
      ${tageHtml}
    </details>`;
  }).join('') || `<p class="leise">${tx('bestand.leer')}</p>`;

  el.liste.onclick = (e) => {
    const b = e.target.closest('[data-aktion]');
    if (!b) return;
    aktionen[b.dataset.aktion](b.dataset.datum);
  };
}
