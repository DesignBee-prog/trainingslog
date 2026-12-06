import { t as tx, tn, tagKurz, muskelName, locale } from './i18n.js';
import { istKlein, ampel } from './kennzahlen.js';
import { figurSVG, waermeFigur } from './figur.js';

// Kacheln und Balkendiagramm. Bekommt fertig berechnete Wochen
// (wochenUebersicht) und zeichnet nur.

const ANZAHL_WOCHEN = 4;
let diagramm = null;

const zahl = (x, stellen = 0) =>
  x.toLocaleString(locale, { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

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
  const vorName = !v ? '' : v.start === plusTage(w.start, -7) ? tx('vgl.vorwoche') : tx('vgl.woche', { x: tm(v.start) });
  const t = (x) => x / 1000;

  el.wochentitel.textContent = tx('woche', { x: wochenName(w.start) });
  el.kacheln.innerHTML = [
    kachel(tx('k.saetze'), zahl(w.saetze), '', v ? vergleich(w.saetze, v.saetze, 0, '', vorName) : tx('vgl.erste')),
    kachel(tx('k.tonnage'), zahl(t(w.tonnage), 1), ' t', v ? vergleich(t(w.tonnage), t(v.tonnage), 1, ' t', vorName) : tx('vgl.erste')),
    kachel(tx('k.rekorde'), zahl(w.rekorde.length), '', v ? vergleich(w.rekorde.length, v.rekorde.length, 0, '', vorName) : tx('vgl.erste')),
    kachel(tx('k.kg'), w.koerpergewicht === null ? '–' : zahl(w.koerpergewicht, 1), ' kg',
      w.koerpergewicht === null ? tx('k.kgLeer')
        : v ? vergleich(w.koerpergewicht, v.koerpergewicht, 1, ' kg', vorName) : tx('vgl.erste')),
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
  const namen = muskeln.map((m) => muskelName(mapping, m));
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
  el.canvas.setAttribute('aria-label', tx('hs.aria', { n: auswahl.length }));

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
          label: (it) => tx('hs.tooltip', { w: it.dataset.label, x: tn('n.satz', zahl(it.raw, it.raw % 1 ? 1 : 0)) }),
        },
      },
    },
  };

  if (diagramm) diagramm.destroy();
  diagramm = new Chart(el.canvas, { type: 'bar', data: { labels: namen, datasets }, options: optionen, plugins: [wertAmEnde] });

  // Tabellenansicht mit denselben Zahlen
  el.tabelle.innerHTML = `<table><thead><tr><th>${tx('hs.muskel')}</th>${auswahl.map((w) => `<th>${kurzName(w.start)}</th>`).join('')}</tr></thead>
    <tbody>${muskeln.map((m, j) => `<tr><td>${namen[j]}</td>${datasets.map((d) => `<td>${zahl(d.data[j])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

// ---------- Wärmebild ----------

// Stufen: 0 | 1–4 | 5–9 | 10–14 | 15–19 | 20+
const STUFEN = [[0, '0'], [1, '1–4'], [5, '5–9'], [10, '10–14'], [15, '15–19'], [20, '20+']];
const stufe = (n) => STUFEN.findLastIndex(([ab]) => n >= ab);
let aktiverMuskel = null;

function zeichneWaerme(wochen, mapping, el) {
  const w = wochen.at(-1);
  const v = wochen.at(-2);
  const muskeln = Object.keys(mapping.muskelgruppen);
  const stufen = Object.fromEntries(muskeln.map((m) => [m, stufe(w.muskeln[m] ?? 0)]));
  const name = (m) => muskelName(mapping, m);

  const info = (m) => {
    if (!m) { el.info.innerHTML = '&nbsp;'; return; }
    const n = w.muskeln[m] ?? 0;
    const vor = v ? tx('hs.vorwoche', { n: zahl(v.muskeln[m] ?? 0) }) : '';
    el.info.innerHTML = `<b>${name(m)}</b>: ${tn('n.satz', n)}${vor}`;
  };

  el.skala.innerHTML = STUFEN.map(([, text], i) => `<span><i class="s${i}"></i>${text}</span>`).join('') +
    `<span class="richtwert">${tx('hs.richtwert')}</span>`;

  // Liste: zugleich Tabellenansicht, mit Vergleich zur Vorwoche
  el.liste.innerHTML = muskeln.map((m) => {
    const n = w.muskeln[m] ?? 0;
    const d = v ? n - (v.muskeln[m] ?? 0) : 0;
    const pfeil = !v || d === 0 ? '' : `<span class="d">${d > 0 ? '▲' : '▼'}${zahl(Math.abs(d))}</span>`;
    return `<button type="button" class="zeile-m" data-m="${m}"><i class="s${stufen[m]}"></i>` +
      `<span class="name">${name(m)}</span><span class="n">${zahl(n)}</span>${pfeil}</button>`;
  }).join('');

  // Figur einmal zeichnen; Antippen zoomt und leuchtet (Figur und Liste teilen die Auswahl)
  const figur = waermeFigur(el.figur, stufen, (m) => {
    aktiverMuskel = m;
    el.liste.querySelectorAll('[data-m]').forEach((r) => r.classList.toggle('aktiv', r.dataset.m === m));
    info(m);
  });
  el.liste.onclick = (e) => {
    const t = e.target.closest('[data-m]');
    if (t) figur.waehle(t.dataset.m);
  };
  if (aktiverMuskel) { const m = aktiverMuskel; aktiverMuskel = null; figur.waehle(m); } else info(null);
}

// ---------- Progressions-Ampel ----------

const STATUS = {
  gruen: { text: tx('amp.gruen'), icon: '↑', rang: 0 },
  rot: { text: tx('amp.rot'), icon: '!', rang: 1 },
  gelb: { text: tx('amp.gelb'), icon: '→', rang: 2 },
  grau: { text: tx('amp.grau'), icon: '–', rang: 3 },
};

function zeichneAmpel(tage, mapping, el) {
  const liste = ampel(tage, mapping).sort((a, b) =>
    STATUS[a.status].rang - STATUS[b.status].rang || ((a.tagNr + 6) % 7) - ((b.tagNr + 6) % 7));
  const anzahl = (s) => liste.filter((a) => a.status === s).length;
  el.zusammenfassung.innerHTML = ['gruen', 'rot', 'gelb', 'grau']
    .filter((s) => anzahl(s))
    .map((s) => `<span class="st-${s}"><b>${anzahl(s)}</b> ${STATUS[s].text}</span>`).join('');
  const zeile = (a) => {
    const s = STATUS[a.status];
    return `<div class="ampel-zeile">
      <span class="pille st-${a.status}"><span aria-hidden="true">${s.icon}</span>${s.text}</span>
      <span class="ampel-name">${mapping.uebungen[a.id].name}
        <small>${tagKurz(a.tagNr)} · ${zahl(a.gewicht, a.gewicht % 1 ? 1 : 0)} kg × ${a.wdh.join(', ')}</small></span>
      <span class="ampel-grund">${a.status === 'gruen' ? '' : a.grund}</span>
    </div>`;
  };
  const wichtig = liste.filter((a) => a.status === 'gruen' || a.status === 'rot');
  const rest = liste.filter((a) => a.status === 'gelb' || a.status === 'grau');
  el.liste.innerHTML = (wichtig.length ? wichtig.map(zeile).join('') : `<p class="leise">${tx('amp.leer')}</p>`) +
    (rest.length ? `<details class="ampel-rest"><summary>${tx('amp.weitere', { n: rest.length })}</summary>${rest.map(zeile).join('')}</details>` : '');
}

// ---------- Körpergewicht ----------

let kgDiagramm = null;

function zeichneKoerpergewicht(wochen, el) {
  const punkte = wochen.filter((w) => w.koerpergewicht != null);
  el.karte.hidden = punkte.length === 0;
  if (!punkte.length) return;
  const erster = punkte[0], letzter = punkte.at(-1);
  const d = letzter.koerpergewicht - erster.koerpergewicht;
  el.info.textContent = punkte.length < 2 ? tx('kg.einWert')
    : tx('kg.seit', { d: d === 0 ? '±0' : (d > 0 ? '+' : '−') + zahl(Math.abs(d), 1), x: tm(erster.start) });

  const f = farben();
  const farbe = getComputedStyle(document.documentElement).getPropertyValue('--linie-1').trim();
  if (kgDiagramm) kgDiagramm.destroy();
  kgDiagramm = new Chart(el.canvas, {
    type: 'line',
    data: {
      labels: wochen.map((w) => tm(w.start)),
      datasets: [{
        label: tx('kg.titel'),
        data: wochen.map((w) => w.koerpergewicht ?? null),
        borderColor: farbe, backgroundColor: farbe, pointBackgroundColor: farbe,
        pointBorderColor: f.karte, pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6,
        borderWidth: 2, tension: 0.3, spanGaps: true,
      }],
    },
    plugins: [endWert],
    options: {
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { right: 34, top: 8 } },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { ticks: { color: f.leise, font: { size: 11 }, maxRotation: 0, autoSkipPadding: 12 }, grid: { display: false }, border: { color: f.gitter } },
        y: { grace: 1, ticks: { color: f.leise, font: { size: 11 }, maxTicksLimit: 4, callback: (v) => `${zahl(v, v % 1 ? 1 : 0)} kg` },
          grid: { color: f.gitter }, border: { display: false } },
      },
      plugins: {
        legend: { display: false },
        endWert: { farbe: f.text, stellen: 1 },
        tooltip: {
          backgroundColor: f.karte, titleColor: f.text, bodyColor: f.text, borderColor: f.gitter, borderWidth: 1,
          padding: 8, displayColors: false,
          callbacks: { title: (it) => tx('woche', { x: it[0].label }), label: (it) => `${zahl(it.raw, 1)} kg` },
        },
      },
    },
  });
}

let letzte = null; // für das Nachzeichnen beim Aufklappen

export function zeichneUebersicht(wochen, mapping, el, tage = []) {
  el.bereich.hidden = wochen.length === 0;
  if (!wochen.length) return;
  letzte = { wochen, mapping, el };
  zeichneKacheln(wochen, el);
  zeichneWaerme(wochen, mapping, el.waerme);
  zeichneAmpel(tage, mapping, el.ampel);
  if (typeof Chart === 'undefined') {
    el.rahmen.textContent = tx('chart.fehlt');
    return;
  }
  Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  // Balken nur zeichnen, wenn der Verlauf aufgeklappt ist (zugeklappt hat das Canvas keine Größe)
  if (!el.details.dataset.lauscht) {
    el.details.dataset.lauscht = '1';
    el.details.addEventListener('toggle', () => {
      if (el.details.open && letzte) zeichneSaetze(letzte.wochen, letzte.mapping, letzte.el);
    });
  }
  if (el.details.open) zeichneSaetze(wochen, mapping, el);
  zeichneE1rm(wochen, mapping, el.e1rm);
  zeichneKoerpergewicht(wochen, el.kg);
}

// ---------- Geschätztes 1RM ----------

const AUSWAHL_KEY = 'trainingslog.e1rm-auswahl';
const MAX_LINIEN = 3; // geprüfte Farbfolge trägt 3 Linien sicher
let e1rmDiagramm = null;
let auswahl = null;   // [{ id, slot }]
let fokus = null;     // Übung, deren Muskeln die Figur zeigt

function ladeAuswahl(verfuegbar) {
  if (auswahl) return;
  try { auswahl = JSON.parse(localStorage.getItem(AUSWAHL_KEY)) ?? []; } catch { auswahl = []; }
  auswahl = auswahl.filter((a) => verfuegbar.includes(a.id));
  if (!auswahl.length) {
    auswahl = ['squat', 'bankdruecken', 'pulldown'].filter((id) => verfuegbar.includes(id)).map((id, slot) => ({ id, slot }));
  }
  fokus = auswahl[0]?.id ?? verfuegbar[0] ?? null;
}

function waehle(id) {
  const i = auswahl.findIndex((a) => a.id === id);
  if (i >= 0) {
    if (fokus !== id) { fokus = id; return; }   // erster Tipp: nur Figur umschalten
    auswahl.splice(i, 1);                        // zweiter Tipp: abwählen
    fokus = auswahl.at(-1)?.id ?? null;
  } else {
    if (auswahl.length >= MAX_LINIEN) auswahl.shift();   // älteste fliegt raus
    const belegt = new Set(auswahl.map((a) => a.slot));
    const slot = [0, 1, 2].find((s) => !belegt.has(s));
    auswahl.push({ id, slot });
    fokus = id;
  }
  localStorage.setItem(AUSWAHL_KEY, JSON.stringify(auswahl));
}

function linienFarben() {
  const css = getComputedStyle(document.documentElement);
  return [1, 2, 3].map((i) => css.getPropertyValue(`--linie-${i}`).trim());
}

const endWert = {
  id: 'endWert',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = chart.options.plugins.endWert.farbe;
    ctx.textBaseline = 'middle';
    // Endpunkte sammeln, nach Höhe sortieren und auseinanderschieben (min. 13 px)
    const marken = chart.data.datasets.map((d, i) => {
      const j = d.data.findLastIndex((v) => v !== null);
      if (j < 0) return null;
      const p = chart.getDatasetMeta(i).data[j];
      return { x: p.x + 7, y: p.y, text: zahl(d.data[j], chart.options.plugins.endWert.stellen ?? 0) };
    }).filter(Boolean).sort((a, b) => a.y - b.y);
    for (let k = 1; k < marken.length; k++) {
      if (marken[k].y - marken[k - 1].y < 13) marken[k].y = marken[k - 1].y + 13;
    }
    for (const m of marken) ctx.fillText(m.text, m.x, m.y);
    ctx.restore();
  },
};

function trend(werte) {
  const da = werte.map((v, i) => [v, i]).filter(([v]) => v !== null);
  if (!da.length) return { jetzt: null };
  const jetzt = da.at(-1)[0];
  let best = -Infinity, bestI = 0;
  for (const [v, i] of da) if (v > best + 1e-9) { best = v; bestI = i; }
  // Wochen mit Training seit dem letzten Bestwert
  const seit = da.filter(([, i]) => i > bestI).length;
  return { jetzt, best, plus: jetzt - da[0][0], seit, anzahl: da.length };
}

function zeichneE1rm(wochen, mapping, el) {
  const verfuegbar = Object.keys(mapping.uebungen).filter((id) => wochen.some((w) => w.bestE1rm[id] !== undefined));
  ladeAuswahl(verfuegbar);
  const farbe = linienFarben();
  const f = farben();
  const name = (id) => mapping.uebungen[id].name;
  const slotVon = (id) => auswahl.find((a) => a.id === id)?.slot;

  // Auswahl-Chips: dienen zugleich als Legende
  const reihenfolge = [...auswahl.map((a) => a.id), ...verfuegbar.filter((id) => slotVon(id) === undefined)];
  el.chips.innerHTML = reihenfolge.map((id) => {
    const s = slotVon(id);
    const an = s !== undefined;
    return `<button type="button" class="chip${an ? ' an' : ''}${id === fokus ? ' fokus' : ''}" data-id="${id}" aria-pressed="${an}">` +
      `${an ? `<i style="background:${farbe[s]}"></i>` : ''}${name(id)}</button>`;
  }).join('');
  el.chips.onclick = (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    waehle(b.dataset.id);
    zeichneE1rm(wochen, mapping, el);
  };

  const labels = wochen.map((w) => tm(w.start));
  const datasets = auswahl.map(({ id, slot }) => ({
    label: name(id),
    data: wochen.map((w) => w.bestE1rm[id] ?? null),
    borderColor: farbe[slot],
    backgroundColor: farbe[slot],
    pointBackgroundColor: farbe[slot],
    pointBorderColor: f.karte,
    pointBorderWidth: 2,
    pointRadius: 4.5,
    pointHoverRadius: 6,
    borderWidth: 2,
    tension: 0.25,
    spanGaps: true,
  }));

  if (e1rmDiagramm) e1rmDiagramm.destroy();
  e1rmDiagramm = new Chart(el.canvas, {
    type: 'line',
    data: { labels, datasets },
    plugins: [endWert],
    options: {
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { right: 30, top: 8 } },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { ticks: { color: f.leise, font: { size: 11 } }, grid: { display: false }, border: { color: f.gitter } },
        y: {
          grace: '8%',
          ticks: { color: f.leise, font: { size: 11 }, callback: (v) => `${v} kg` },
          grid: { color: f.gitter }, border: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
        endWert: { farbe: f.text },
        tooltip: {
          backgroundColor: f.karte, titleColor: f.text, bodyColor: f.text,
          borderColor: f.gitter, borderWidth: 1, padding: 8, boxPadding: 4, usePointStyle: true,
          callbacks: {
            title: (items) => tx('woche', { x: items[0].label }),
            label: (it) => ` ${it.dataset.label}: ${zahl(it.raw, 1)} kg`,
          },
        },
      },
    },
  });

  // Zusammenfassung je Übung (zugleich Tabellenansicht)
  el.tabelle.innerHTML = auswahl.length ? `<table class="e1rm-tab">
    <thead><tr><th>${tx('e1rm.uebung')}</th><th>${tx('e1rm.aktuell')}</th><th>${tx('e1rm.seit')}</th></tr></thead><tbody>
    ${auswahl.map(({ id, slot }) => {
      const t = trend(wochen.map((w) => w.bestE1rm[id] ?? null));
      const plus = t.anzahl > 1 ? `${t.plus >= 0 ? '+' : '−'}${zahl(Math.abs(t.plus), 1)} kg` : '–';
      const stagniert = t.seit >= 3 && !istKlein(id, mapping) ? `<span class="hinweis">${tx('e1rm.stagniert', { n: t.seit })}</span>` : '';
      return `<tr><td><i style="background:${farbe[slot]}"></i>${name(id)}${stagniert}</td>
        <td>${zahl(t.jetzt, 1)} kg</td><td>${plus}</td></tr>`;
    }).join('')}</tbody></table>` : `<p class="leise">${tx('e1rm.leer')}</p>`;

  // Körperfigur: Muskeln der zuletzt angetippten Übung
  const muskeln = fokus ? mapping.uebungen[fokus].muskeln : {};
  const haupt = Object.entries(muskeln).filter(([, a]) => a >= 1).map(([m]) => muskelName(mapping, m));
  const neben = Object.entries(muskeln).filter(([, a]) => a < 1).map(([m]) => muskelName(mapping, m));
  el.figur.innerHTML = figurSVG(muskeln);
  el.muskeln.innerHTML = fokus ? `<p class="figur-titel">${name(fokus)}</p>
    <p><i class="sw haupt"></i>${haupt.join(', ')}</p>
    ${neben.length ? `<p><i class="sw neben"></i>${neben.join(', ')}</p>` : ''}
    <p class="leise klein">${tx('e1rm.zaehlt')}</p>` : '';
}
