// ============================================================================
// Curseur personnalisé : réticule de périscope qui tourne lentement, et double
// ping sonar (anneaux qui s'étendent) à chaque clic.
//
// Activé uniquement sur pointeur fin (souris / trackpad). Sur tactile, rien
// n'est injecté et le comportement natif est conservé.
// ============================================================================

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const INTERACTIVE = 'button, a, input, textarea, select, #wopr';

export function initCursor() {
  if (!window.matchMedia(FINE_POINTER).matches) return;

  const root = document.createElement('div');
  root.id = 'cursor';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="scale">' +
      '<div class="spin">' +
        '<i class="ring"></i>' +
        '<i class="tick up"></i><i class="tick down"></i>' +
        '<i class="tick left"></i><i class="tick right"></i>' +
      '</div>' +
      '<i class="dot"></i>' +
    '</div>';
  document.body.append(root);
  document.body.classList.add('custom-cursor');

  const place = (el, x, y) => {
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  // L'état « survol » est recalculé depuis pointermove plutôt que pointerover :
  // une seule source d'événements, et le cache sur la cible évite d'appeler
  // closest() à chaque déplacement.
  let lastTarget = null;

  document.addEventListener('pointermove', (e) => {
    place(root, e.clientX, e.clientY);
    root.classList.add('visible');

    if (e.target !== lastTarget) {
      lastTarget = e.target;
      root.classList.toggle('hot', Boolean(e.target?.closest?.(INTERACTIVE)));
    }
  }, { passive: true });

  document.addEventListener('pointerdown', (e) => {
    root.classList.add('pressed');
    const ping = document.createElement('div');
    ping.className = 'cursor-ping';
    ping.innerHTML = '<i></i><i class="echo"></i>';
    place(ping, e.clientX, e.clientY);
    document.body.append(ping);
    setTimeout(() => ping.remove(), 1000);
  }, { passive: true });

  document.addEventListener('pointerup',
    () => root.classList.remove('pressed'), { passive: true });

  // le réticule s'efface quand la souris quitte la fenêtre
  const hide = () => root.classList.remove('visible');
  document.documentElement.addEventListener('pointerleave', hide, { passive: true });
  window.addEventListener('blur', hide);
}
