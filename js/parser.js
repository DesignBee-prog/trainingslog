// Parser für das Notizen-Format. Reine Funktionen, kein DOM –
// läuft im Browser und in Node (Tests).
//
//   PAZARTESİ 30.11.2026 – BACAK KARIN     Tageskopf: [Wochentag] Datum [– Titel]
//   KG 78,5                                Körpergewicht
//   Sırt                                   Zwischenüberschrift (aus dem Mapping)
//   Squat 70kg (9,8,6)                     Übung: Name Gewicht (Wdh.)
//   *HammerCurl 12.5kg (,)                 * = Alternative; leere Klammer = nicht ausgefüllt
//   Squat 70kg ↑ (,,) [12,12,13]           ↑ und [..] = Hinweise aus der Vorlage, werden überlesen
//
// Das ältere Format geht weiter:  ## 2026-11-30 BACAK / Squat 70 9,8,6 / 3x10

export const WOCHENTAGE_KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const WOCHENTAGE_TR = ['PAZAR', 'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ'];

const MAX_WDH = 30;
const MAX_GEWICHT = 300;

/** Schreibweise vereinheitlichen: "EZ-Curl" == "ez curl", "Sırt" == "sirt". */
export function normKey(s) {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

// Wochentagsnamen (türkisch, deutsch) -> getUTCDay()
const WOCHENTAG_NR = new Map([
  ...WOCHENTAGE_TR.map((n, i) => [normKey(n), i]),
  ...['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'].map((n, i) => [normKey(n), i]),
  ...WOCHENTAGE_KURZ.map((n, i) => [normKey(n), i]),
]);
const istLangerWochentag = (wort) => wort.length > 2 && WOCHENTAG_NR.has(normKey(wort));

/** Baut aus der Mapping-Datei ein Nachschlage-Verzeichnis. */
export function buildIndex(mapping) {
  const index = new Map();
  const konflikte = [];
  for (const [id, ex] of Object.entries(mapping.uebungen)) {
    for (const alias of [id, ex.name, ...(ex.synonyme || [])]) {
      const k = normKey(alias);
      if (index.has(k) && index.get(k) !== id) konflikte.push(`"${alias}" gehört zu ${index.get(k)} und ${id}`);
      index.set(k, id);
    }
  }
  const abschnitte = new Set();
  for (const a of mapping.abschnitte || []) {
    const k = normKey(a);
    if (index.has(k)) konflikte.push(`Abschnitt "${a}" ist auch eine Übung (${index.get(k)})`);
    abschnitte.add(k);
  }
  const bwKeys = new Set((mapping.koerpergewicht_schluessel || []).map(normKey));
  return { index, abschnitte, bwKeys, konflikte };
}

function parseZahl(tok) {
  const m = /^(\d+(?:[.,]\d+)?)(?:kg)?$/i.exec(tok);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

function parseWdh(tok) {
  const m = /^(\d+)x(\d+)$/i.exec(tok);
  if (m) return Array(Number(m[1])).fill(Number(m[2]));
  if (/^\d+(?:[,/;]\d+)*$/.test(tok)) return tok.split(/[,/;]/).map(Number);
  return null;
}

function parseDatum(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  let y, mo, d;
  if (m) [, y, mo, d] = m.map(Number);
  else {
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
    if (!m) return null;
    [, d, mo, y] = m.map(Number);
  }
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { iso: dt.toISOString().slice(0, 10), tagNr: dt.getUTCDay() };
}

// [#] [Wochentag] Datum [– Titel]
const KOPF_RE = /^(#+\s*)?(?:([\p{L}]+)\.?,?\s+)?(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.\d{4})(?=\s|$|[–—:-])\s*[–—:-]*\s*(.*)$/u;

/**
 * Zerlegt eine Übungszeile in Name, Gewicht, Wiederholungen.
 * slots = geplante Sätze (auch leere), wdh = ausgefüllte Wiederholungen.
 * wdh === null heißt: gar keine Wiederholungsangabe gefunden.
 */
function zerlegeUebung(zeile) {
  let rest = zeile;
  const stern = /^\*/.test(rest);
  // ↑ und [9,8,6] sind Hinweise aus der Vorlage (erhöhen / letzte Wdh.) – werden überlesen
  rest = rest.replace(/^\*\s*/, '').replace(/[↑⬆]/g, ' ').replace(/\[[^\]]*\]/g, ' ').trim();

  let wdh = null;
  let slots = 0;
  const klammer = /\(([\d\s,/;]*)\)\s*$/.exec(rest);
  if (klammer) {
    const teile = klammer[1].split(/[,/;]/).map((s) => s.trim());
    slots = teile.length;
    wdh = teile.filter(Boolean).map(Number);
    rest = rest.slice(0, klammer.index).trim();
  }

  // ", " zusammenziehen: "9, 8, 6" -> "9,8,6"
  let toks = rest.replace(/\s*,\s*/g, ',').split(/\s+/).filter(Boolean);
  if (wdh === null && toks.length >= 2) {
    const w = parseWdh(toks.at(-1));
    if (w) { wdh = w; slots = w.length; toks = toks.slice(0, -1); }
  }

  let gewicht = null;
  if (toks.length >= 3 && /^kg$/i.test(toks.at(-1)) && parseZahl(toks.at(-2)) !== null) toks = toks.slice(0, -1);
  if (toks.length >= 2) {
    const g = parseZahl(toks.at(-1));
    if (g !== null) { gewicht = g; toks = toks.slice(0, -1); }
  }
  return { stern, name: toks.join(' '), gewicht, wdh, slots };
}

/**
 * Parst den ganzen Text.
 * zeilen: jede Eingabezeile mit Typ und Status (für die Vorschau). Typen:
 *   leer, kopf, abschnitt, gewicht, uebung, offen (nicht ausgefüllt)
 * tage:   sauberes Ergebnis zum Speichern (nur Tage mit Inhalt)
 */
export function parse(text, mapping, idx = buildIndex(mapping)) {
  const zeilen = [];
  const alleTage = [];
  let tag = null;

  text.split(/\r?\n/).forEach((raw, i) => {
    const zeile = raw.trim();
    const out = { nr: i + 1, raw, typ: 'leer', fehler: null, warnungen: [] };
    zeilen.push(out);
    if (!zeile) return;

    // ---- Tageskopf
    const kopf = KOPF_RE.exec(zeile);
    if (kopf && (kopf[1] || !kopf[2] || WOCHENTAG_NR.has(normKey(kopf[2])))) {
      out.typ = 'kopf';
      const datum = parseDatum(kopf[3]);
      if (!datum) {
        out.fehler = `"${kopf[3]}" ist kein gültiges Datum`;
        tag = null;
        return;
      }
      const label = kopf[4].trim();
      Object.assign(out, { datum: datum.iso, wochentag: WOCHENTAGE_KURZ[datum.tagNr], label });
      if (kopf[2] && WOCHENTAG_NR.get(normKey(kopf[2])) !== datum.tagNr) {
        out.warnungen.push(`${kopf[2]} passt nicht zum Datum – der ${kopf[3]} ist ein ${WOCHENTAGE_KURZ[datum.tagNr]}`);
      }
      if (alleTage.some((t) => t.datum === datum.iso)) out.warnungen.push('Dieses Datum steht doppelt im Text');
      tag = { datum: datum.iso, label, uebungen: [], koerpergewicht: null, rohZeilen: [raw] };
      alleTage.push(tag);
      return;
    }
    if (/^#/.test(zeile)) {
      out.typ = 'kopf';
      out.fehler = 'Tageskopf ohne gültiges Datum';
      tag = null;
      return;
    }
    const erstesWort = zeile.split(/[\s–—-]/)[0];
    if (istLangerWochentag(erstesWort) && !/\d/.test(zeile)) {
      out.typ = 'kopf';
      out.fehler = 'Tageskopf ohne Datum – z. B. "PAZARTESİ 07.12.2026 – BACAK"';
      tag = null;
      return;
    }

    if (tag) tag.rohZeilen.push(raw);
    const vorDatum = 'Steht vor dem ersten Datum';

    // ---- Körpergewicht: "KG 78,5", "KG", "KG ()"
    const bwToks = zeile.replace(/[()]/g, ' ').trim().split(/\s+/);
    if (idx.bwKeys.has(normKey(bwToks[0])) && bwToks.length <= 3) {
      const wert = bwToks.slice(1).join('').replace(/kg$/i, '');
      if (!wert) { out.typ = 'offen'; out.kgZeile = true; return; }
      const kg = parseZahl(wert);
      if (kg !== null) {
        out.typ = 'gewicht';
        out.kg = kg;
        if (kg < 30 || kg > 250) out.warnungen.push(`${kg} kg Körpergewicht – Tippfehler?`);
        if (!tag) { out.fehler = vorDatum; return; }
        if (tag.koerpergewicht !== null) out.warnungen.push('Zweites Körpergewicht an diesem Tag, das letzte zählt');
        tag.koerpergewicht = kg;
        return;
      }
    }

    // ---- Übung, nicht ausgefüllte Übung oder Zwischenüberschrift
    const u = zerlegeUebung(zeile);
    const id = idx.index.get(normKey(u.name));
    Object.assign(out, u);

    if (!id) {
      const ohneKlammer = normKey(zeile.replace(/\(.*?\)/g, ''));
      if (u.wdh === null && u.gewicht === null && idx.abschnitte.has(ohneKlammer)) {
        out.typ = 'abschnitt';
        return;
      }
      out.typ = 'uebung';
      out.fehler = u.wdh === null && u.gewicht === null
        ? `"${u.name}" ist weder Übung noch Zwischenüberschrift im Mapping`
        : `Übung "${u.name}" steht nicht im Mapping`;
      return;
    }

    const ex = mapping.uebungen[id];
    const einseitig = ex.einbeinig ? 'einbeinig' : ex.einarmig ? 'einarmig' : ex.pro_seite ? 'pro Seite' : null;
    Object.assign(out, { id, kanon: ex.name, einseitig, muskeln: ex.muskeln });

    if (!u.wdh || u.wdh.length === 0) {
      out.typ = 'offen';
      return;
    }
    out.typ = 'uebung';

    if (u.slots > u.wdh.length) out.warnungen.push(`${u.slots - u.wdh.length} von ${u.slots} Sätzen leer`);
    if (u.gewicht === null && !ex.ohne_gewicht) {
      out.warnungen.push(u.wdh.length === 1
        ? `Nur eine Zahl: gelesen als 1 Satz mit ${u.wdh[0]} Wdh. ohne Gewicht`
        : 'Kein Gewicht angegeben');
    }
    if (u.wdh.some((w) => w === 0)) out.warnungen.push('Ein Satz mit 0 Wiederholungen');
    if (u.wdh.some((w) => w > MAX_WDH)) out.warnungen.push(`Mehr als ${MAX_WDH} Wiederholungen – Gewicht und Wdh. vertauscht?`);
    if (u.gewicht !== null && u.gewicht > MAX_GEWICHT) out.warnungen.push(`${u.gewicht} kg – Tippfehler?`);

    if (!tag) { out.fehler = vorDatum; return; }
    tag.uebungen.push({ id, gewicht: u.gewicht, wdh: u.wdh });
  });

  for (const t of alleTage) {
    t.roh = t.rohZeilen.join('\n').trimEnd();
    delete t.rohZeilen;
  }
  // Pausentage und Tage ohne ausgefüllte Übung werden nicht gespeichert
  const tage = alleTage.filter((t) => t.uebungen.length || t.koerpergewicht !== null);

  return {
    zeilen,
    tage,
    alleTage, // auch leere Tage – für den Aufbau der Vorlage
    fehlerAnzahl: zeilen.filter((z) => z.fehler).length,
    warnAnzahl: zeilen.filter((z) => z.warnungen.length).length,
    offenAnzahl: zeilen.filter((z) => z.typ === 'offen').length,
  };
}
