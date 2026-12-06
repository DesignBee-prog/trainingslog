// Haptisches Feedback.
// iPhone: Safari kennt navigator.vibrate nicht. Ab iOS 18 löst aber das
// Umschalten eines <input type="checkbox" switch> ein kurzes "Tick" aus –
// auch wenn es über ein <label> per Code ausgelöst wird (im Tipp-Ereignis).
// Android: navigator.vibrate. Ältere iPhones: einfach nichts.

/**
 * iOS-Tick: Schalter im Label, unsichtbar in <head>, Label antippen, wieder weg.
 * (Genau diese Bauweise löst auf dem iPhone die Haptik aus.)
 */
function iosTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.head.append(label);
  label.click();
  label.remove();
}

/** Ein kurzes Tick. */
export function tick() {
  if (navigator.vibrate) { navigator.vibrate(8); return; }
  iosTick();
}

/**
 * Zweiter Tick für Erfolg (gespeichert, kopiert) – der erste kam schon beim
 * Antippen. Auf dem iPhone klappt das nur, solange iOS den Tipp noch als
 * frisch gilt; sonst bleibt es bei einem Tick.
 */
export function erfolg() {
  if (navigator.vibrate) { navigator.vibrate([0, 70, 14]); return; }
  setTimeout(iosTick, 90);
}

/** Tick bei jedem Antippen von Knöpfen, Chips, Aufklappzeilen und Muskeln. */
export function haptikAn() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('head')) return; // Klick vom iOS-Tick selbst
    const ziel = e.target.closest('button:not(:disabled), summary, a.knopf-link, [data-m]');
    if (ziel) tick();
  }, true);
}
