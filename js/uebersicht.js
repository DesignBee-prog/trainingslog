// Kacheln und Balkendiagramm. Bekommt fertig berechnete Wochen
// (wochenUebersicht) und zeichnet nur.

const ANZAHL_WOCHEN = 4;
let diagramm = null;

const zahl = (x, stellen = 0) =>
  x.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

function plusTage(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const tm = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const wochenName = (start) => `${tm(start)}–${tm(plusTage(start, 6))}`;
const kurzName = (start) => tm(start); // Montag reicht in der Legende

// ---------- Kacheln ----------

function vergleich(jetzt, vorher, stellen, einheit, vorName) {
  if (jetzt === null || vorher === null || vorher === undefined) return '&nbsp;';
  const d = Math.round((jetzt - vorher) * 10 ** stellen) / 10 ** stellen;
  if (d === 0) return `= ${vorName}`;
  const pfeil = d > 0 ? '▲' : '▼';
  return `${pfeil} ${zahl(Math.abs(d), stellen)}${einheit} ${vorName}`;
}

function kachel(titel, wert, einheit, vergleichText) {
  return `<div class="kachel">
    <div class="titel">${titel}</div>
    <div class="wert">${wert}${einheit && wert !== '–' ? `<span class="einheit">${einheit}</span>` : ''}</div>
    <div class="vergleich">${vergleichText}</div>
  </div>`;
}

function zeichneKacheln(wochen, el) {
  const w = wochen.at(-1);
  const v = wochen.at(-2) ?? null;
  // "Vorwoche" nur, wenn die Woche direkt davor liegt; sonst Datum nennen
  const vorName = !v ? '' : v.start === plusTage(w.start, -7) ? 'zur Vorwoche' : `zur Woche ${tm(v.start)}`;
  const t = (x) => x / 1000;

  el.wochentitel.textContent = `Woche ${wochenName(w.start)}`;
  el.kacheln.innerHTML = [
    kachel('Sätze', zahl(w.saetze), '', v ? vergleich(w.saetze, v.saetze, 0, '', vorName) : 'erste Woche'),
    kachel('Tonnage', zahl(t(w.tonnage), 1), ' t', v ? vergleich(t(w.tonnage), t(v.tonnage), 1, ' t', vorName) : 'erste Woche'),
    kachel('Neue Rekorde', zahl(w.rekorde.length), '', v ? vergleich(w.rekorde.length, v.rekorde.length, 0, '', vorName) : 'erste Woche'),
    kachel('Körpergewicht', w.koerpergewicht === null ? '–' : zahl(w.koerpergewicht, 1), ' kg',
      w.koerpergewicht === null ? 'nicht eingetragen'
        : v ? vergleich(w.koerpergewicht, v.koerpergewicht, 1, ' kg', vorName) : 'erste Woche'),
  ].join('');
}

// ---------- Balkendiagramm ----------

function farben() {
  const css = getComputedStyle(document.documentElement);
  const v = (n) => css.getPropertyValue(n).trim();
  return {
    wochen: [1, 2, 3, 4].map((i) => v(`--woche-${i}`)),
    text: v('--text'), leise: v('--leise'), gitter: v('--gitter'), karte: v('--karte'),
  };
}

// Wert nur am Balken der aktuellen Woche – sparsame Direktbeschriftung
const wertAmEnde = {
  id: 'wertAmEnde',
  afterDatasetsDraw(chart) {
    const i = chart.data.datasets.length - 1;
    const meta = chart.getDatasetMeta(i);
    if (meta.hidden) return;
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = chart.options.plugins.wertAmEnde.farbe;
    ctx.textBaseline = 'middle';
    meta.data.forEach((bar, j) => {
      const wert = chart.data.datasets[i].data[j];
      if (wert) ctx.fillText(zahl(wert, wert % 1 ? 1 : 0), bar.x + 4, bar.y);
    });
    ctx.restore();
  },
};

function zeichneSaetze(wochen, mapping, el) {
  const auswahl = wochen.slice(-ANZAHL_WOCHEN);
  // feste Reihenfolge aus dem Mapping (Push, Pull, Beine, Rumpf), nur Muskeln mit Sätzen
  const muskeln = Object.keys(mapping.muskelgruppen).filter((m) => auswahl.some((w) => w.muskeln[m]));
  const namen = muskeln.map((m) => mapping.muskelgruppen[m].name);
  const f = farben();
  // Farbe hängt an der Position (alt -> neu), aktuelle Woche immer am kräftigsten
  const versatz = ANZAHL_WOCHEN - auswahl.length;
  const datasets = auswahl.map((w, i) => ({
    label: kurzName(w.start),
    data: muskeln.map((m) => w.muskeln[m] ?? 0),
    backgroundColor: f.wochen[versatz + i],
    borderRadius: { topRight: 4, bottomRight: 4 },
    borderSkipped: 'start',
    barPercentage: 0.85,
    categoryPercentage: 0.8,
  }));

  el.legende.innerHTML = auswahl
    .map((w, i) => `<span><i style="background:${f.wochen[versatz + i]}"></i>${wochenName(w.start)}</span>`)
    .join('');
  el.rahmen.style.height = `${muskeln.length * (14 + 9 * auswahl.length) + 40}px`;
  el.canvas.setAttribute('aria-label', `Harte Sätze pro Muskelgruppe, ${auswahl.length} Wochen. Werte in der Tabelle darunter.`);

  const optionen = {
    indexAxis: 'y',
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { right: 24 } },
    interaction: { mode: 'index', axis: 'y', intersect: false },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { precision: 0, color: f.leise, font: { size: 11 } },
        grid: { color: f.gitter },
        border: { display: false },
      },
      y: {
        ticks: { color: f.text, font: { size: 12 } },
        grid: { display: false },
        border: { color: f.gitter },
      },
    },
    plugins: {
      legend: { display: false }, // eigene HTML-Legende über dem Diagramm
      wertAmEnde: { farbe: f.text },
      tooltip: {
        backgroundColor: f.karte, titleColor: f.text, bodyColor: f.text,
        borderColor: f.gitter, borderWidth: 1, padding: 8, boxPadding: 4,
        callbacks: {
          title: (items) => items[0].label,
          label: (it) => ` Woche ${it.dataset.label}: ${zahl(it.raw, it.raw % 1 ? 1 : 0)} Sätze`,
        },
      },
    },
  };

  if (diagramm) diagramm.destroy();
  diagramm = new Chart(el.canvas, { type: 'bar', data: { labels: namen, datasets }, options: optionen, plugins: [wertAmEnde] });

  // Tabellenansicht mit denselben Zahlen
  el.tabelle.innerHTML = `<table><thead><tr><th>Muskel</th>${auswahl.map((w) => `<th>${kurzName(w.start)}</th>`).join('')}</tr></thead>
    <tbody>${muskeln.map((m, j) => `<tr><td>${namen[j]}</td>${datasets.map((d) => `<td>${zahl(d.data[j])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

export function zeichneUebersicht(wochen, mapping, el) {
  el.bereich.hidden = wochen.length === 0;
  if (!wochen.length) return;
  zeichneKacheln(wochen, el);
  if (typeof Chart === 'undefined') {
    el.rahmen.textContent = 'Chart.js wurde nicht geladen (offline?).';
    return;
  }
  zeichneSaetze(wochen, mapping, el);
}
