// Parser für das Notizen-Format. Reine Funktionen, kein DOM –
// läuft im Browser und in Node (Tests).
//
//   ## 2026-11-30 BACAK
//   Squat 70 9,8,6
//   Beinstrecker einbeinig 32 9,8
//   Bauch 15,15            (ohne Gewicht = Körpergewicht)
//   Wadenheben 40 3x15     (3x15 = 15,15,15)
//   Gewicht 78,5           (Körpergewicht)

const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// Grenzen für gelbe Warnungen (Plausibilität, kein Fehler)
const MAX_WDH = 30;
const MAX_GEWICHT = 300;

/** Schreibweise vereinheitlichen: "EZ-Curl" == "ez curl" == "ezcurl". */
export function normKey(s) {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Baut aus der Mapping-Datei ein Nachschlage-Verzeichnis. */
export function buildIndex(mapping) {
  const index = new Map();
  const konflikte = [];
  for (const [id, ex] of Object.entries(mapping.uebungen)) {
    for (const alias of [id, ex.name, ...(ex.synonyme || [])]) {
      const k = normKey(alias);
      if (index.has(k) && index.get(k) !== id) {
        konflikte.push(`"${alias}" gehört zu ${index.get(k)} und ${id}`);
      }
      index.set(k, id);
    }
  }
  const bwKeys = new Set((mapping.koerpergewicht_schluessel || []).map(normKey));
  return { index, bwKeys, konflikte };
}

function parseZahl(tok) {
  const m = /^(\d+(?:[.,]\d+)?)(?:kg)?$/i.exec(tok);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

function parseWdh(tok) {
  let m = /^(\d+)x(\d+)$/i.exec(tok);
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
  return { iso: dt.toISOString().slice(0, 10), wochentag: WOCHENTAGE[dt.getUTCDay()] };
}

/**
 * Parst den ganzen Text.
 * Rückgabe:
 *   zeilen: jede Eingabezeile mit Typ und Status (für die Vorschau)
 *   tage:   sauberes Ergebnis zum Speichern (nur erkannte Zeilen)
 *   fehlerAnzahl, warnAnzahl
 */
export function parse(text, mapping, idx = buildIndex(mapping)) {
  const zeilen = [];
  const tage = [];
  let tag = null;

  text.split(/\r?\n/).forEach((raw, i) => {
    const nr = i + 1;
    const zeile = raw.trim();
    const out = { nr, raw, typ: 'leer', fehler: null, warnungen: [] };
    zeilen.push(out);
    if (!zeile) return;

    // Tageskopf
    const kopf = /^#+\s*(\S+)\s*(.*)$/.exec(zeile);
    if (kopf) {
      const datum = parseDatum(kopf[1]);
      out.typ = 'kopf';
      if (!datum) {
        out.fehler = `"${kopf[1]}" ist kein gültiges Datum (JJJJ-MM-TT oder TT.MM.JJJJ)`;
        tag = null; // folgende Zeilen gehören zu keinem Tag
        return;
      }
      Object.assign(out, { datum: datum.iso, wochentag: datum.wochentag, label: kopf[2] });
      if (tage.some(t => t.datum === datum.iso)) out.warnungen.push('Dieses Datum steht doppelt im Text');
      tag = { datum: datum.iso, label: kopf[2], uebungen: [], koerpergewicht: null, rohZeilen: [raw] };
      tage.push(tag);
      return;
    }

    if (tag) tag.rohZeilen.push(raw);

    // ", " und " ," zusammenziehen: "9, 8, 6" -> "9,8,6"
    const toks = zeile.replace(/\s*,\s*/g, ',').split(/\s+/);

    // Körpergewicht: "Gewicht 78,5"
    if (toks.length >= 2 && idx.bwKeys.has(normKey(toks.slice(0, -1).join(' ')))) {
      const kg = parseZahl(toks.at(-1));
      out.typ = 'gewicht';
      if (kg === null) { out.fehler = `"${toks.at(-1)}" ist keine Zahl`; return; }
      out.kg = kg;
      if (kg < 30 || kg > 250) out.warnungen.push(`${kg} kg Körpergewicht – Tippfehler?`);
      if (!tag) { out.fehler = 'Steht vor dem ersten Datum (## JJJJ-MM-TT)'; return; }
      if (tag.koerpergewicht !== null) out.warnungen.push('Zweites Körpergewicht an diesem Tag, das letzte zählt');
      tag.koerpergewicht = kg;
      return;
    }

    // Übung: Name [Gewicht] Wiederholungen
    out.typ = 'uebung';
    const wdh = toks.length >= 2 ? parseWdh(toks.at(-1)) : null;
    if (!wdh) {
      out.fehler = 'Keine Wiederholungen am Zeilenende (z. B. 9,8,6 oder 3x10)';
      return;
    }
    let gewicht = null;
    let nameToks = toks.slice(0, -1);
    // "Squat 70 kg 9,8" -> einzelnes "kg" vor den Wdh. ignorieren
    if (nameToks.length >= 3 && /^kg$/i.test(nameToks.at(-1))) nameToks = nameToks.slice(0, -1);
    if (nameToks.length >= 2) {
      const g = parseZahl(nameToks.at(-1));
      if (g !== null) { gewicht = g; nameToks = nameToks.slice(0, -1); }
    }
    const name = nameToks.join(' ');
    Object.assign(out, { name, gewicht, wdh });

    const id = idx.index.get(normKey(name));
    if (!id) { out.fehler = `Übung "${name}" steht nicht im Mapping`; return; }
    const ex = mapping.uebungen[id];
    Object.assign(out, { id, kanon: ex.name, einbeinig: !!ex.einbeinig, muskeln: ex.muskeln });

    if (gewicht === null && wdh.length === 1) out.warnungen.push(`Nur eine Zahl: gelesen als 1 Satz mit ${wdh[0]} Wdh. ohne Gewicht`);
    if (wdh.some(w => w === 0)) out.warnungen.push('Ein Satz mit 0 Wiederholungen');
    if (wdh.some(w => w > MAX_WDH)) out.warnungen.push(`Mehr als ${MAX_WDH} Wiederholungen – Gewicht und Wdh. vertauscht?`);
    if (gewicht !== null && gewicht > MAX_GEWICHT) out.warnungen.push(`${gewicht} kg – Tippfehler?`);

    if (!tag) { out.fehler = 'Steht vor dem ersten Datum (## JJJJ-MM-TT)'; return; }
    tag.uebungen.push({ id, gewicht, wdh });
  });

  for (const t of tage) {
    t.roh = t.rohZeilen.join('\n').trimEnd();
    delete t.rohZeilen;
  }

  return {
    zeilen,
    tage,
    fehlerAnzahl: zeilen.filter(z => z.fehler).length,
    warnAnzahl: zeilen.filter(z => z.warnungen.length).length,
  };
}
