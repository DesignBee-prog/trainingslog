import { parse, buildIndex } from './parser.js';
import { wochenUebersicht } from './kennzahlen.js';
import { zeichneUebersicht } from './uebersicht.js';

const SPEICHER_KEY = 'trainingslog.daten.v1';
const ENTWURF_KEY = 'trainingslog.entwurf';

const $ = (id) => document.getElementById(id);
const el = {
  eingabe: $('eingabe'), vorschau: $('vorschau'), zusammenfassung: $('zusammenfassung'),
  speichern: $('speichern'), meldung: $('meldung'), beispiel: $('beispiel'),
  uebersicht: {
    bereich: $('uebersicht'), wochentitel: $('wochentitel'), kacheln: $('kacheln'),
    legende: $('satz-legende'), rahmen: $('satz-rahmen'), canvas: $('satz-diagramm'), tabelle: $('satz-tabelle'),
  },
  export: $('export'), import: $('import'), datei: $('datei'), bestand: $('bestand'),
};

let mapping, idx, daten, ergebnis;

// ---------- Daten laden / speichern ----------

async function ladeJson(pfad) {
  const r = await fetch(pfad, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${pfad}: HTTP ${r.status}`);
  return r.json();
}

function ladeDaten() {
  const lokal = localStorage.getItem(SPEICHER_KEY);
  return lokal ? JSON.parse(lokal) : { version: 1, tage: [] };
}

function sichern() {
  daten.tage.sort((a, b) => a.datum.localeCompare(b.datum));
  localStorage.setItem(SPEICHER_KEY, JSON.stringify(daten));
  zeigeBestand();
  zeichneUebersicht(wochenUebersicht(daten.tage, mapping), mapping, el.uebersicht);
}

function zeigeBestand() {
  const n = daten.tage.length;
  el.bestand.textContent = n
    ? `${n} Trainingstage gespeichert, ${daten.tage[0].datum} bis ${daten.tage[n - 1].datum}.`
    : 'Noch nichts gespeichert.';
}

// ---------- Vorschau ----------

const zahl = (n, ein, mehr) => `${n} ${n === 1 ? ein : mehr}`;
const fmt = (x) => String(x).replace('.', ',');
const anteil = (x) => ({ 1: '1', 0.5: '½', 0.25: '¼', 0.75: '¾' }[x] ?? fmt(x));

function muskelText(muskeln) {
  return Object.entries(muskeln)
    .map(([m, f]) => `${mapping.muskelgruppen[m]?.name ?? m} ${anteil(f)}`)
    .join(' · ');
}

function zeile(z) {
  const div = document.createElement('div');
  div.className = 'z';
  const nr = `<span class="nr">${z.nr}</span>`;
  let mitte = '', rechts = '', info = '';

  if (z.typ === 'kopf' && !z.fehler) {
    div.classList.add('kopf');
    mitte = `${z.wochentag} ${z.datum.slice(8, 10)}.${z.datum.slice(5, 7)}.`;
    rechts = esc(z.label);
  } else if (z.typ === 'gewicht' && !z.fehler) {
    mitte = 'Körpergewicht';
    rechts = `${fmt(z.kg)} kg`;
  } else if (z.typ === 'uebung' && z.id) {
    mitte = esc(z.kanon) + (z.einbeinig ? '<span class="marke">einbeinig</span>' : '');
    rechts = `${z.gewicht === null ? 'KG' : fmt(z.gewicht) + ' kg'} × ${z.wdh.join(', ')}`;
    info = muskelText(z.muskeln);
  } else {
    // nicht verstanden: Originalzeile zeigen
    mitte = `<span class="roh">${esc(z.raw.trim())}</span>`;
  }

  const meldungen = [z.fehler, ...z.warnungen].filter(Boolean);
  if (meldungen.length) info = meldungen.map(esc).join(' · ');
  if (z.fehler) div.classList.add('fehler');
  else if (z.warnungen.length) div.classList.add('warnung');

  div.innerHTML = `${nr}<span>${mitte}</span><span class="werte">${rechts}</span>` +
    (info ? `<span class="info">${info}</span>` : '');
  return div;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function aktualisiere() {
  const text = el.eingabe.value;
  localStorage.setItem(ENTWURF_KEY, text);
  ergebnis = parse(text, mapping, idx);
  el.meldung.textContent = '';

  el.vorschau.replaceChildren(...ergebnis.zeilen.filter((z) => z.typ !== 'leer').map(zeile));

  const nUeb = ergebnis.tage.reduce((s, t) => s + t.uebungen.length, 0);
  const nSaetze = ergebnis.tage.reduce((s, t) => s + t.uebungen.reduce((a, u) => a + u.wdh.length, 0), 0);
  const teile = [];
  if (ergebnis.tage.length) teile.push([zahl(ergebnis.tage.length, 'Tag', 'Tage'), zahl(nUeb, 'Übung', 'Übungen'), zahl(nSaetze, 'Satz', 'Sätze')].join(', '));
  if (ergebnis.fehlerAnzahl) teile.push(`<span class="rot">${zahl(ergebnis.fehlerAnzahl, 'Zeile', 'Zeilen')} nicht verstanden</span>`);
  if (ergebnis.warnAnzahl) teile.push(`<span class="gelb">${zahl(ergebnis.warnAnzahl, 'Warnung', 'Warnungen')}</span>`);
  el.zusammenfassung.innerHTML = teile.join(' · ');

  el.speichern.disabled = ergebnis.tage.length === 0;
  el.speichern.textContent = ergebnis.fehlerAnzahl
    ? `Speichern (${ergebnis.fehlerAnzahl === 1 ? '1 rote Zeile fällt' : ergebnis.fehlerAnzahl + ' rote Zeilen fallen'} weg)`
    : 'Speichern';
}

// ---------- Speichern ----------

function speichern() {
  const { tage, fehlerAnzahl } = ergebnis;
  if (!tage.length) return;

  if (fehlerAnzahl && !confirm(
    `${fehlerAnzahl === 1 ? '1 rote Zeile wird' : fehlerAnzahl + ' rote Zeilen werden'} NICHT gespeichert.\n\nTrotzdem speichern?`)) return;

  const vorhanden = new Set(daten.tage.map((t) => t.datum));
  const ueberschrieben = tage.filter((t) => vorhanden.has(t.datum)).map((t) => t.datum);
  if (ueberschrieben.length && !confirm(
    `Diese Tage gibt es schon und werden ersetzt:\n${ueberschrieben.join('\n')}\n\nWeiter?`)) return;

  const neu = new Map(tage.map((t) => [t.datum, t]));
  daten.tage = [...daten.tage.filter((t) => !neu.has(t.datum)), ...neu.values()];
  sichern();

  el.eingabe.value = '';
  localStorage.removeItem(ENTWURF_KEY);
  aktualisiere();
  el.meldung.className = 'meldung ok';
  el.meldung.textContent = `${zahl(tage.length, 'Tag', 'Tage')} gespeichert` +
    (ueberschrieben.length ? `, davon ${ueberschrieben.length} ersetzt.` : '.');
}

async function exportieren() {
  const name = `trainings-${new Date().toISOString().slice(0, 10)}.json`;
  const datei = new File([JSON.stringify(daten, null, 2) + '\n'], name, { type: 'application/json' });
  // iPhone: Teilen-Menü -> "In Dateien sichern" (iCloud Drive).
  // Ein normaler Download bleibt in der Home-Bildschirm-App oft hängen.
  if (navigator.canShare?.({ files: [datei] })) {
    try { await navigator.share({ files: [datei] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importieren(datei) {
  let neu;
  try {
    neu = JSON.parse(await datei.text());
    if (!Array.isArray(neu.tage) || neu.tage.some((t) => !t.datum || !Array.isArray(t.uebungen))) {
      throw new Error('kein Trainingslog-Format');
    }
  } catch (e) {
    el.meldung.className = 'meldung fehler';
    el.meldung.textContent = `Import fehlgeschlagen: ${e.message}`;
    return;
  }
  if (daten.tage.length && !confirm(
    `Die ${daten.tage.length} gespeicherten Tage werden durch ${neu.tage.length} Tage aus der Datei ersetzt.\n\nWeiter?`)) return;
  daten = { version: 1, tage: neu.tage };
  sichern();
  el.meldung.className = 'meldung ok';
  el.meldung.textContent = `${neu.tage.length} Tage importiert.`;
}

// ---------- Beispiel (Gewichte erfunden) ----------

const BEISPIEL = `## 2026-11-23 BACAK
KG 78,5
Squat 70 9,8,6
Beinstrecker einbeinig 32 9,8
Beinbeuger 20 12,12
Wadenheben 40 15,14,12
Bauch 15,15

## 2026-11-24 PULL
Pulldown 55 12,10,9
Rudern 50 11,10
EZ-Curl 25 10,9,8
Hammer Curl 12 12,10
Shrugs 30 12,12

## 2026-11-25 PUSH
Seitheben 8 12,12,12
Cable Cross 15 12,11
Schulterpresse 40 10,8
Pushdowns 25 12,10
Overhead 20 12,10
Bankdrückn 60 8,7,6
Butterfly 45 12,11

## 2026-11-27 PULL BACAK
Latzug 55 12,11
Row 50 12,10
BSS 16 10,9
Beinbeuger 22,5 10,9

## 2026-11-28 PUSH
Bankdrücken 60 8,7,6
Seitheben 8 12,12
Schulterpresse 40 10, 9
Bauch 3x15`;

// ---------- Start ----------

async function start() {
  try {
    mapping = await ladeJson('data/mapping.json');
  } catch (e) {
    el.zusammenfassung.innerHTML = `<span class="rot">Mapping nicht geladen (${esc(e.message)}). ` +
      `Läuft die Seite über einen Webserver?</span>`;
    return;
  }
  idx = buildIndex(mapping);
  if (idx.konflikte.length) console.warn('Mapping-Konflikte:', idx.konflikte);
  daten = ladeDaten();
  zeigeBestand();
  const zeichne = () => zeichneUebersicht(wochenUebersicht(daten.tage, mapping), mapping, el.uebersicht);
  zeichne();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zeichne);

  el.eingabe.value = localStorage.getItem(ENTWURF_KEY) ?? '';
  let timer;
  el.eingabe.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(aktualisiere, 150); });
  el.speichern.addEventListener('click', speichern);
  el.export.addEventListener('click', exportieren);
  el.import.addEventListener('click', () => el.datei.click());
  el.datei.addEventListener('change', () => {
    if (el.datei.files[0]) importieren(el.datei.files[0]);
    el.datei.value = '';
  });
  el.beispiel.addEventListener('click', () => {
    if (el.eingabe.value.trim() && !confirm('Eingabe durch das Beispiel ersetzen?')) return;
    el.eingabe.value = BEISPIEL;
    aktualisiere();
  });
  aktualisiere();
}

start();
