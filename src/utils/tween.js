// Mini-moteur de tweens : suffisant pour nos séquences, sans dépendance.

const active = new Set();

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  // petit rebond métallique en fin de course
  outBack: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
};

/**
 * tween(duration, apply, { ease, delay, onDone })
 * `apply` reçoit la progression easée [0..1].
 * Renvoie une promesse résolue à la fin.
 */
export function tween(duration, apply, opts = {}) {
  const easing = opts.ease || ease.inOut;
  const delay = opts.delay || 0;
  return new Promise((resolve) => {
    active.add({
      elapsed: -delay,
      duration,
      apply,
      easing,
      done: () => {
        opts.onDone?.();
        resolve();
      },
    });
  });
}

export function wait(seconds) {
  return tween(seconds, () => {}, { ease: ease.linear });
}

export function updateTweens(dt) {
  for (const t of active) {
    t.elapsed += dt;
    if (t.elapsed < 0) continue;
    const p = Math.min(t.elapsed / t.duration, 1);
    t.apply(t.easing(p));
    if (p >= 1) {
      active.delete(t);
      t.done();
    }
  }
}
