// Schlichte Körperfigur (vorne/hinten) als SVG. Muskelgruppen-Schlüssel wie im Mapping.
// figurSVG({ quadrizeps: 1, gesaess: 0.5 }) -> Hauptmuskel kräftig, Nebenmuskel hell.

// Eine Hälfte (linke Körperseite, Mitte x = 50); wird gespiegelt.
// [Muskel oder null (neutral), SVG-Element]
const VORNE_HALB = [
  ['schulter_seitlich', '<ellipse cx="30.5" cy="40" rx="4.2" ry="6.8"/>'],
  ['schulter_vorne', '<ellipse cx="37" cy="37.5" rx="5.6" ry="6"/>'],
  ['brust', '<path d="M49 34.5 H41.5 Q36 37 37.2 45 Q41 51.5 49 50 Z"/>'],
  ['bizeps', '<ellipse cx="30.8" cy="55" rx="4.3" ry="9.2"/>'],
  ['unterarme', '<ellipse cx="28.8" cy="75" rx="3.7" ry="9.5"/>'],
  [null, '<circle cx="27.8" cy="89" r="2.8"/>'],
  ['quadrizeps', '<ellipse cx="43.2" cy="114" rx="6.6" ry="17.5"/>'],
  [null, '<circle cx="43.4" cy="134.5" r="3.2"/>'],
  ['waden', '<ellipse cx="43.6" cy="152" rx="4.3" ry="12.5"/>'],
  [null, '<ellipse cx="43.6" cy="168.5" rx="4.2" ry="2.4"/>'],
];
const VORNE_MITTE = [
  [null, '<ellipse cx="50" cy="13" rx="7.6" ry="9"/>'],
  [null, '<rect x="46" y="21" width="8" height="7" rx="2.5"/>'],
  ['trapez', '<path d="M43 30.5 Q50 26.5 57 30.5 L55 33 H45 Z"/>'],
  ['bauch', '<rect x="42.5" y="53" width="15" height="30" rx="5.5"/>'],
  [null, '<rect x="40" y="85.5" width="20" height="9" rx="4.5"/>'],
];

const HINTEN_HALB = [
  ['schulter_hinten', '<ellipse cx="35.5" cy="38.5" rx="6" ry="6.2"/>'],
  ['schulter_seitlich', '<ellipse cx="30" cy="41" rx="3.6" ry="6"/>'],
  ['ruecken', '<path d="M48.6 44 Q43 41.5 40.6 42 Q37 51 41 63 Q45 68.5 48.6 70 Z"/>'],
  ['trizeps', '<ellipse cx="30.8" cy="55" rx="4.3" ry="9.2"/>'],
  ['unterarme', '<ellipse cx="28.8" cy="75" rx="3.7" ry="9.5"/>'],
  [null, '<circle cx="27.8" cy="89" r="2.8"/>'],
  ['gesaess', '<ellipse cx="44" cy="93" rx="6.8" ry="7.6"/>'],
  ['beinbeuger', '<ellipse cx="43.4" cy="117.5" rx="6.2" ry="15"/>'],
  [null, '<circle cx="43.4" cy="135" r="3.2"/>'],
  ['waden', '<ellipse cx="43.6" cy="150.5" rx="5.4" ry="12"/>'],
  [null, '<ellipse cx="43.6" cy="168.5" rx="4.2" ry="2.4"/>'],
];
const HINTEN_MITTE = [
  [null, '<ellipse cx="50" cy="13" rx="7.6" ry="9"/>'],
  [null, '<rect x="46" y="21" width="8" height="5" rx="2.5"/>'],
  ['trapez', '<path d="M50 25 L39.5 33.5 Q45 37 50 46 Q55 37 60.5 33.5 Z"/>'],
  ['ruecken', '<rect x="43" y="71" width="14" height="12" rx="4"/>'],
];

function anteilKlasse(anteile) {
  return (muskel) => {
    const a = anteile[muskel] ?? 0;
    return a >= 1 ? 'haupt' : a > 0 ? 'neben' : '';
  };
}

function ansicht(halb, mitte, zusatz, titel) {
  const klasse = (m) => (m ? `m ${zusatz(m)}`.trim() : 'n');
  const teile = [];
  for (const [m, form] of mitte) teile.push(`<g class="${klasse(m)}"${m ? ` data-m="${m}"` : ''}>${form}</g>`);
  for (const [m, form] of halb) {
    const k = klasse(m);
    const dm = m ? ` data-m="${m}"` : '';
    teile.push(`<g class="${k}"${dm}>${form}</g>`);
    teile.push(`<g class="${k}"${dm} transform="translate(100 0) scale(-1 1)">${form}</g>`);
  }
  return `<svg viewBox="18 0 64 174" role="img" aria-label="${titel}">${teile.join('')}</svg>`;
}

function zweiAnsichten(zusatz, extraKlasse = '') {
  return `<div class="figur ${extraKlasse}">
    <figure>${ansicht(VORNE_HALB, VORNE_MITTE, zusatz, 'Körper vorne')}<figcaption>vorne</figcaption></figure>
    <figure>${ansicht(HINTEN_HALB, HINTEN_MITTE, zusatz, 'Körper hinten')}<figcaption>hinten</figcaption></figure>
  </div>`;
}

/** Haupt-/Nebenmuskeln einer Übung. */
export function figurSVG(anteile = {}) {
  return zweiAnsichten(anteilKlasse(anteile));
}

/** Wärmebild: stufen = { muskel: 0..5 }, aktiv = angetippter Muskel. */
export function waermeSVG(stufen, aktiv = null) {
  return zweiAnsichten((m) => `s${stufen[m] ?? 0}${m === aktiv ? ' aktiv' : ''}`, 'gross');
}
