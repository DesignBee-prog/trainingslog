// Anatomische Figur (vorne/hinten) als SVG – ohne Haut, Muskelgruppen wie im Mapping.
//   figurSVG(anteile)        Haupt-/Nebenmuskel einer Übung (statisch)
//   waermeFigur(el, stufen)  Wärmebild mit Antippen: Zoom auf den Muskel, Leuchten

import { t as tx } from './i18n.js';
import { FIGUR, VIEWBOX } from './figur-daten.js';

let zaehler = 0; // eindeutige IDs für clipPath/Filter, falls mehrere Figuren auf der Seite sind

function ansicht(name, klasse) {
  const id = `f${++zaehler}`;
  const [, , breite, hoehe] = VIEWBOX[name].split(' ').map(Number);
  const clips = new Map();
  const teile = FIGUR[name].map(({ m, p, clip }) => {
    let cp = '';
    if (clip) {
      const key = clip.join('');
      if (!clips.has(key)) {
        const [richtung, x] = clip;
        const rect = richtung === '<' ? `x="0" width="${x}"` : `x="${x}" width="${breite - x}"`;
        clips.set(key, `<clipPath id="${id}c${clips.size}"><rect ${rect} y="0" height="${hoehe}"/></clipPath>`);
      }
      cp = ` clip-path="url(#${id}c${[...clips.keys()].indexOf(key)})"`;
    }
    if (!m) return `<polygon class="n" points="${p}"/>`;
    const poly = `<polygon class="m ${klasse(m)}" data-m="${m}" points="${p}"${cp}/>`;
    // Zugeschnittene Teile in eine Gruppe: Leuchten kommt dann nach dem Zuschnitt
    return cp ? `<g>${poly}</g>` : poly;
  }).join('');
  // Leuchten in der eigenen Farbe: weichgezeichnete Kopie unter dem Muskel
  const filter = `<filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  return `<svg viewBox="${VIEWBOX[name]}" data-ansicht="${name}" data-glow="${id}g" role="img" aria-label="${tx('figur.aria', { x: tx('figur.' + name) })}">
    <defs>${[...clips.values()].join('')}${filter}</defs>${teile}</svg>`;
}

function zweiAnsichten(klasse, extra = '') {
  return `<div class="figur ${extra}">
    <figure>${ansicht('vorne', klasse)}<figcaption>${tx('figur.vorne')}</figcaption></figure>
    <figure>${ansicht('hinten', klasse)}<figcaption>${tx('figur.hinten')}</figcaption></figure>
  </div>`;
}

/** Haupt-/Nebenmuskeln einer Übung. */
export function figurSVG(anteile = {}) {
  return zweiAnsichten((m) => {
    const a = anteile[m] ?? 0;
    return a >= 1 ? 'haupt' : a > 0 ? 'neben' : '';
  });
}

// ---------- Wärmebild mit Animation ----------

const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t) => 1 - Math.pow(1 - t, 3);

function animiereViewBox(svg, ziel, dauer = 380) {
  const start = svg.getAttribute('viewBox').split(' ').map(Number);
  cancelAnimationFrame(svg._anim);
  if (ruhig()) { svg.setAttribute('viewBox', ziel.join(' ')); return; }
  const t0 = performance.now();
  const schritt = (t) => {
    const k = ease(Math.min(1, (t - t0) / dauer));
    svg.setAttribute('viewBox', start.map((v, i) => v + (ziel[i] - v) * k).join(' '));
    if (k < 1) svg._anim = requestAnimationFrame(schritt);
  };
  svg._anim = requestAnimationFrame(schritt);
}

/** Ausschnitt um alle Teile eines Muskels, im Seitenverhältnis der Ansicht. */
function ausschnitt(svg, muskel) {
  const voll = VIEWBOX[svg.dataset.ansicht].split(' ').map(Number);
  let boxen = [...svg.querySelectorAll(`[data-m="${muskel}"]`)].map((t) => t.getBBox());
  if (!boxen.length) return null;
  const huelle = (bs) => bs.reduce((h, b) => [Math.min(h[0], b.x), Math.min(h[1], b.y),
    Math.max(h[2], b.x + b.width), Math.max(h[3], b.y + b.height)], [Infinity, Infinity, -Infinity, -Infinity]);
  // Paarige Muskeln weit außen (Schultern, Arme): auf eine Körperseite zoomen
  if (huelle(boxen)[2] - huelle(boxen)[0] > voll[2] * 0.55) boxen = boxen.filter((b) => b.x + b.width / 2 < voll[2] / 2);
  const [x0, y0, x1, y1] = huelle(boxen);
  const verh = voll[2] / voll[3];
  let w = Math.max(x1 - x0, 40) * 1.7, h = Math.max(y1 - y0, 40) * 1.7;
  if (w / h > verh) h = w / verh; else w = h * verh;
  if (w > voll[2]) { w = voll[2]; h = voll[3]; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const x = Math.min(Math.max(cx - w / 2, 0), voll[2] - w);
  const y = Math.min(Math.max(cy - h / 2, 0), voll[3] - h);
  return [x, y, w, h];
}

/**
 * Zeichnet das Wärmebild in `el` und gibt eine Steuerung zurück.
 * stufen = { muskel: 0..5 }. Antippen: erster Tipp zoomt und leuchtet, zweiter zurück.
 * beiAuswahl(muskel | null) wird nach jedem Wechsel aufgerufen.
 */
export function waermeFigur(el, stufen, beiAuswahl) {
  el.innerHTML = zweiAnsichten((m) => `s${stufen[m] ?? 0}`, 'gross');
  const svgs = [...el.querySelectorAll('svg')];
  let aktiv = null;

  function waehle(muskel) {
    aktiv = aktiv === muskel ? null : muskel;
    for (const svg of svgs) {
      svg.querySelectorAll('.m').forEach((p) => {
        const an = p.dataset.m === aktiv;
        p.classList.toggle('aktiv', an);
        const traeger = p.hasAttribute('clip-path') ? p.parentNode : p;
        if (an) traeger.setAttribute('filter', `url(#${svg.dataset.glow})`); else traeger.removeAttribute('filter');
      });
      const ziel = aktiv ? ausschnitt(svg, aktiv) : null;
      svg.closest('figure').classList.toggle('blass', !!aktiv && !ziel); // Muskel in dieser Ansicht nicht sichtbar
      svg.closest('figure').classList.toggle('gezoomt', !!ziel);
      animiereViewBox(svg, ziel ?? VIEWBOX[svg.dataset.ansicht].split(' ').map(Number));
    }
    beiAuswahl?.(aktiv);
  }

  el.onclick = (e) => {
    const p = e.target.closest('[data-m]');
    if (p) waehle(p.dataset.m);
    else if (aktiv) waehle(aktiv); // Tipp daneben: zurück
  };
  return { waehle, get aktiv() { return aktiv; } };
}
