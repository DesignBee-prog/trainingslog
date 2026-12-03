import { parse, buildIndex } from './parser.js';
import { wochenUebersicht } from './kennzahlen.js';
import { zeichneUebersicht } from './uebersicht.js';
import { vorlage, vorlagenMontag, merkeAufbau } from './vorlage.js';
import { demoText } from './demo.js';
import { zeichneVerlauf } from './verlauf.js';

// Demo-Modus (?demo): eigener Speicher, echte Daten bleiben unberührt
const DEMO = new URLSearchParams(location.search).has('demo');
const SPEICHER_KEY = DEMO ? 'trainingslog.demo.v1' : 'trainingslog.daten.v1';
const ENTWURF_KEY = DEMO ? 'trainingslog.demo.entwurf' : 'trainingslog.entwurf';
const BEARBEITE_KEY = ENTWURF_KEY + '.bearbeite'; // Datum des Tages, der gerade korrigiert wird

const $ = (id) => document.getElementById(id);
const el = {
  eingabe: $('eingabe'), vorschau: $('vorschau'), zusammenfassung: $('zusammenfassung'),
  speichern: $('speichern'), meldung: $('meldung'), verwerfen: $('verwerfen'),
  einfuegen: $('einfuegen'), selbstTippen: $('selbst-tippen'), editor: $('editor'), textDetails: $('text-details'),
  vorlageKnopf: $('vorlage-knopf'), vorlageKnopfTitel: $('vorlage-knopf-titel'), vorlageKnopfText: $('vorlage-knopf-text'),
  vorlageAnsehen: $('vorlage-ansehen'), vorlageBereich: $('vorlage-bereich'), vorlageTitel: $('vorlage-titel'),
  vorlageText: $('vorlage-text'),
  loeschen: $('loeschen'), verlauf: { liste: $('verlauf-liste') },
  bearbeitenHinweis: $('bearbeiten-hinweis'), eingabeKarte: $('eingabe-karte'), demoBanner: $('demo-banner'),
  uebersicht: {
    bereich: $('uebersicht'), wochentitel: $('wochentitel'), kacheln: $('kacheln'),
    waerme: { figur: $('waerme-figur'), info: $('waerme-info'), skala: $('waerme-skala'), liste: $('waerme-liste') },
    details: $('satz-details'),
    kg: { karte: $('kg-karte'), info: $('kg-info'), canvas: $('kg-diagramm') },
    ampel: { zusammenfassung: $('ampel-zusammenfassung'), liste: $('ampel-liste') },
    legende: $('satz-legende'), rahmen: $('satz-rahmen'), canvas: $('satz-diagramm'), tabelle: $('satz-tabelle'),
    e1rm: { chips: $('e1rm-chips'), canvas: $('e1rm-diagramm'), tabelle: $('e1rm-tabelle'), figur: $('e1rm-figur'), muskeln: $('e1rm-muskeln') },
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

function ladeDemo() {
  const r = parse(demoText(vorlagenMontag()), mapping, idx);
  return { version: 1, tage: r.tage, vorlagen: merkeAufbau({}, r.alleTage) };
}

function ladeDaten() {
  if (DEMO) {
    const d = ladeDemo();
    localStorage.setItem(SPEICHER_KEY, JSON.stringify(d));
    return d;
  }
  const lokal = localStorage.getItem(SPEICHER_KEY);
  const d = lokal ? JSON.parse(lokal) : { version: 1, tage: [] };
  d.vorlagen ??= {};
  return d;
}

function sichern() {
  daten.tage.sort((a, b) => a.datum.localeCompare(b.datum));
  localStorage.setItem(SPEICHER_KEY, JSON.stringify(daten));
  zeigeBestand();
  zeichneAlles();
  zeigeVorlageKnopf();
}

function zeichneAlles() {
  const wochen = wochenUebersicht(daten.tage, mapping);
  zeichneUebersicht(wochen, mapping, el.uebersicht, daten.tage);
  zeichneVerlauf(daten.tage, wochen, mapping, el.verlauf, { bearbeiten, loeschen: loescheTag });
}

// ---------- Verlauf: bearbeiten / löschen ----------

const tagName = (iso) => `${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(iso + 'T00:00:00Z').getUTCDay()]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

function zeigeBearbeiten() {
  const datum = localStorage.getItem(BEARBEITE_KEY);
  el.bearbeitenHinweis.hidden = !datum;
  if (datum) {
    el.bearbeitenHinweis.innerHTML = `Du korrigierst <b>${tagName(datum)}</b>. Speichern ersetzt den Tag. ` +
      '<button type="button" class="klein" id="bearbeiten-abbrechen">Abbrechen</button>';
    $('bearbeiten-abbrechen').onclick = verwerfen;
  }
}

function bearbeiten(datum) {
  const tag = daten.tage.find((t) => t.datum === datum);
  if (!tag) return;
  if (el.eingabe.value.trim() && !confirm('Im Eingabefeld steht schon Text. Durch diesen Tag ersetzen?')) return;
  el.eingabe.value = tag.roh;
  localStorage.setItem(BEARBEITE_KEY, datum);
  zeigeEditor(true);
  aktualisiere();
  zeigeBearbeiten();
  el.eingabeKarte.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function loescheTag(datum) {
  if (!confirm(`${tagName(datum)} löschen?`)) return;
  daten.tage = daten.tage.filter((t) => t.datum !== datum);
  sichern();
}

function zeigeBestand() {
  const n = daten.tage.length;
  el.bestand.textContent = n
    ? `${n === 1 ? '1 Trainingstag' : n + ' Trainingstage'} gespeichert, ${tm(daten.tage[0].datum)}${daten.tage[0].datum.slice(0, 4)} bis ${tm(daten.tage[n - 1].datum)}${daten.tage[n - 1].datum.slice(0, 4)}.`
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
    mitte = esc(z.kanon) + (z.einseitig ? `<span class="marke">${z.einseitig}</span>` : '');
    rechts = `${z.gewicht === null ? 'ohne Gewicht' : fmt(z.gewicht) + ' kg'} × ${z.wdh.join(', ')}`;
    info = muskelText(z.muskeln);
  } else if (z.typ === 'offen') {
    div.classList.add('offen');
    mitte = z.kgZeile ? 'Körpergewicht' : esc(z.kanon);
    rechts = z.gewicht != null ? `${fmt(z.gewicht)} kg` : '';
    info = 'nicht ausgefüllt – wird nicht gespeichert';
  } else if (z.typ === 'abschnitt') {
    div.classList.add('abschnitt');
    mitte = esc(z.raw.trim());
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
  if (ergebnis.offenAnzahl) teile.push(`${zahl(ergebnis.offenAnzahl, 'Zeile', 'Zeilen')} nicht ausgefüllt`);
  if (ergebnis.warnAnzahl) teile.push(`<span class="gelb">${zahl(ergebnis.warnAnzahl, 'Warnung', 'Warnungen')}</span>`);
  el.zusammenfassung.innerHTML = teile.join(' · ');

  if (!ergebnis.tage.length && ergebnis.offenAnzahl && !ergebnis.fehlerAnzahl) {
    el.zusammenfassung.innerHTML = 'Noch nichts ausgefüllt – ist das die leere Vorlage?';
  }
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

  // Beim Korrigieren: Der bearbeitete Tag wird ohne Rückfrage ersetzt –
  // auch wenn das Datum im Kopf geändert wurde (dann fällt der alte weg).
  const bearbeitet = localStorage.getItem(BEARBEITE_KEY);
  const vorhanden = new Set(daten.tage.map((t) => t.datum));
  const ueberschrieben = tage.filter((t) => vorhanden.has(t.datum)).map((t) => t.datum);
  const nachfragen = ueberschrieben.filter((d) => d !== bearbeitet);
  if (nachfragen.length && !confirm(
    `Diese Tage gibt es schon und werden ersetzt:\n${nachfragen.map(tagName).join('\n')}\n\nWeiter?`)) return;
  const alterWeg = bearbeitet && !tage.some((t) => t.datum === bearbeitet);
  if (alterWeg && !confirm(`Das Datum wurde geändert. ${tagName(bearbeitet)} wird gelöscht und durch ${tage.map((t) => tagName(t.datum)).join(', ')} ersetzt.\n\nWeiter?`)) return;

  const neu = new Map(tage.map((t) => [t.datum, t]));
  daten.tage = [...daten.tage.filter((t) => !neu.has(t.datum) && !(alterWeg && t.datum === bearbeitet)), ...neu.values()];
  localStorage.removeItem(BEARBEITE_KEY);
  daten.vorlagen = merkeAufbau(daten.vorlagen, ergebnis.alleTage);
  sichern();

  schliesseEditor();
  melde(`✓ ${zahl(tage.length, 'Tag', 'Tage')} gespeichert` +
    (ueberschrieben.length ? `, davon ${ueberschrieben.length} ersetzt.` : '.') + ' Unten „Sichern“ nicht vergessen.', 'ok');
  el.eingabeKarte.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- Eingabe: Einfügen, Editor ----------

function melde(text, art = '') {
  el.meldung.className = `meldung ${art}`;
  el.meldung.textContent = text;
}

/** Editor zeigen. mitText: auch den Rohtext aufklappen (Tippen, Korrigieren). */
function zeigeEditor(mitText = false) {
  el.editor.hidden = false;
  el.vorlageBereich.hidden = true;
  if (mitText) el.textDetails.open = true;
  melde('');
}

function schliesseEditor() {
  el.eingabe.value = '';
  localStorage.removeItem(ENTWURF_KEY);
  localStorage.removeItem(BEARBEITE_KEY);
  aktualisiere();
  zeigeBearbeiten();
  el.editor.hidden = true;
  el.textDetails.open = false;
}

function verwerfen() {
  schliesseEditor();
  melde('');
}

async function einfuegen() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch { /* nicht erlaubt */ }
  if (!text.trim()) {
    zeigeEditor(true);
    el.eingabe.focus();
    melde('Zwischenablage leer oder nicht lesbar. Ins Textfeld tippen und „Einfügen“ wählen.');
    return;
  }
  const alt = el.eingabe.value.trim();
  if (alt && alt !== text.trim() && !confirm('Der Text, der gerade drin ist, wird ersetzt. Weiter?')) return;
  el.eingabe.value = text;
  aktualisiere();
  zeigeEditor(ergebnis.fehlerAnzahl > 0);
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
    melde(`Import fehlgeschlagen: ${e.message}`, 'fehler');
    return;
  }
  if (daten.tage.length && !confirm(
    `Die ${daten.tage.length} gespeicherten Tage werden durch ${neu.tage.length} Tage aus der Datei ersetzt.\n\nWeiter?`)) return;
  daten = { version: 1, tage: neu.tage, vorlagen: neu.vorlagen ?? {} };
  sichern();
  melde(`${neu.tage.length} Tage importiert.`, 'ok');
}

// ---------- Vorlage ----------

const tm = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
function plus6(iso) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 6); return d.toISOString().slice(0, 10); }

function vorlageJetzt() {
  const montag = vorlagenMontag(new Date(), daten.tage.map((t) => t.datum));
  return { montag, ...vorlage(daten.tage, mapping, montag, daten.vorlagen) };
}

function zeigeVorlageKnopf() {
  const { montag, hatVorbild } = vorlageJetzt();
  el.vorlageKnopf.disabled = !hatVorbild;
  el.vorlageAnsehen.hidden = !hatVorbild;
  el.vorlageKnopfTitel.textContent = 'Vorlage kopieren';
  el.vorlageKnopfText.textContent = hatVorbild ? `Woche ${tm(montag)}–${tm(plus6(montag))}` : 'nach der ersten Woche';
}

async function kopiereVorlage() {
  const { text } = vorlageJetzt();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback: Vorlage zeigen und markieren, dann über das iOS-Menü kopieren
    zeigeVorlage(true);
    el.vorlageText.focus();
    el.vorlageText.select();
    melde('Text ist markiert – über „Kopieren“ im Menü kopieren.');
    return;
  }
  el.vorlageKnopf.classList.add('erledigt');
  el.vorlageKnopfTitel.textContent = '✓ Kopiert';
  el.vorlageKnopfText.textContent = 'jetzt in Notizen einfügen';
  clearTimeout(kopiereVorlage.t);
  kopiereVorlage.t = setTimeout(() => { el.vorlageKnopf.classList.remove('erledigt'); zeigeVorlageKnopf(); }, 3000);
}

function zeigeVorlage(immer = false) {
  if (!immer && !el.vorlageBereich.hidden) { el.vorlageBereich.hidden = true; el.vorlageAnsehen.textContent = 'Vorlage ansehen'; return; }
  const { montag, text } = vorlageJetzt();
  el.vorlageTitel.textContent = `Vorlage für ${tm(montag)}–${tm(plus6(montag))}`;
  el.vorlageText.value = text;
  el.vorlageText.rows = Math.min(24, text.split('\n').length);
  el.vorlageBereich.hidden = false;
  el.vorlageAnsehen.textContent = 'Vorlage ausblenden';
}

function allesLoeschen() {
  if (!daten.tage.length) return;
  if (!confirm(`Alle ${daten.tage.length} gespeicherten Tage löschen?\n\nDas lässt sich nur mit einer Sicherung rückgängig machen.`)) return;
  daten = { version: 1, tage: [], vorlagen: {} };
  localStorage.removeItem(BEARBEITE_KEY);
  sichern();
  zeigeBearbeiten();
  melde('Alle Daten gelöscht.', 'ok');
}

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
  el.demoBanner.hidden = !DEMO;
  zeichneAlles();
  zeigeVorlageKnopf();
  zeigeBearbeiten();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zeichneAlles);

  el.eingabe.value = localStorage.getItem(ENTWURF_KEY) ?? '';
  // Ein Entwurf von vorher wartet noch: Editor gleich zeigen
  el.editor.hidden = !el.eingabe.value.trim() && !localStorage.getItem(BEARBEITE_KEY);
  let timer;
  el.eingabe.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(aktualisiere, 150); });
  el.speichern.addEventListener('click', speichern);
  el.export.addEventListener('click', exportieren);
  el.vorlageKnopf.addEventListener('click', kopiereVorlage);
  el.vorlageAnsehen.addEventListener('click', () => zeigeVorlage());
  el.einfuegen.addEventListener('click', einfuegen);
  el.verwerfen.addEventListener('click', verwerfen);
  el.selbstTippen.addEventListener('click', () => { zeigeEditor(true); el.eingabe.focus(); });
  el.loeschen.addEventListener('click', allesLoeschen);
  el.import.addEventListener('click', () => el.datei.click());
  el.datei.addEventListener('change', () => {
    if (el.datei.files[0]) importieren(el.datei.files[0]);
    el.datei.value = '';
  });
  aktualisiere();
}

start();
