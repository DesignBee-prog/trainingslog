// Haptisches Feedback.
// iPhone: Safari kennt navigator.vibrate nicht. Ab iOS 18 löst aber das
// Umschalten eines <input type="checkbox" switch> ein kurzes "Tick" aus –
// auch wenn es über ein <label> per Code ausgelöst wird (im Tipp-Ereignis).
// Android: navigator.vibrate. Ältere iPhones: einfach nichts.

let label = null;

function schalter() {
  if (label) return label;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.id = 'haptik-schalter';
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  label = document.createElement('label');
  label.htmlFor = input.id;
  label.setAttribute('aria-hidden', 'true');
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
  box.append(input, label);
  document.body.append(box);
  return label;
}

/** Ein kurzes Tick. */
export function tick() {
  if (navigator.vibrate) { navigator.vibrate(8); return; }
  schalter().click();
}

/**
 * Zweiter Tick für Erfolg (gespeichert, kopiert) – der erste kam schon beim
 * Antippen. Auf dem iPhone klappt das nur, solange iOS den Tipp noch als
 * frisch gilt; sonst bleibt es bei einem Tick.
 */
export function erfolg() {
  if (navigator.vibrate) { navigator.vibrate([0, 70, 14]); return; }
  setTimeout(() => schalter().click(), 90);
}

/** Tick bei jedem Antippen von Knöpfen, Chips, Aufklappzeilen und Muskeln. */
export function haptikAn() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('#haptik-schalter, label[for="haptik-schalter"]')) return;
    const ziel = e.target.closest('button:not(:disabled), summary, a.knopf-link, [data-m]');
    if (ziel) tick();
  }, true);
}
