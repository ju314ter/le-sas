// ============================================================================
// Tout le son est synthétisé en WebAudio : aucun fichier audio.
// Ambiance (hum machine + ping sonar) et effets (frappes, refus, hydraulique,
// klaxon, fanfare chiptune).
// ============================================================================

export class SFX {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.humOsc = null;
    this.humGain = null;
    this.pingTimer = null;
  }

  /** à appeler sur un geste utilisateur (autoplay policy) */
  enable() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.#startAmbience();
    }
    this.ctx.resume();
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
    this.ctx?.suspend();
  }

  toggle() {
    if (this.enabled) this.disable(); else this.enable();
    return this.enabled;
  }

  // -- ambiance --------------------------------------------------------------

  #startAmbience() {
    const ctx = this.ctx;
    // hum grave de machinerie : deux oscillateurs légèrement désaccordés
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    this.humGain.connect(filter).connect(this.master);

    for (const f of [48, 48.7, 96]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = f > 90 ? 0.25 : 1;
      osc.connect(g).connect(this.humGain);
      osc.start();
      if (!this.humOsc) this.humOsc = osc;
    }

    // ping sonar périodique
    const schedulePing = () => {
      this.pingTimer = setTimeout(() => {
        if (this.enabled) this.ping(0.12);
        schedulePing();
      }, 14000 + Math.random() * 8000);
    };
    schedulePing();
  }

  /** la tension monte : le hum s'intensifie et grimpe légèrement */
  setTension(p) {
    if (!this.ctx) return;
    this.humGain.gain.setTargetAtTime(0.05 + p * 0.06, this.ctx.currentTime, 0.5);
    this.humOsc.frequency.setTargetAtTime(48 + p * 14, this.ctx.currentTime, 0.8);
  }

  // -- helpers ---------------------------------------------------------------

  #env(duration, peak = 0.3, attack = 0.005) {
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    g.connect(this.master);
    return g;
  }

  #osc(type, freq, dest, start = 0, stop = 1) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(dest);
    o.start(this.ctx.currentTime + start);
    o.stop(this.ctx.currentTime + stop);
    return o;
  }

  #noise(duration, dest) {
    const len = Math.ceil(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(dest);
    src.start();
    return src;
  }

  #ready() { return this.enabled && this.ctx; }

  // -- effets ----------------------------------------------------------------

  key() {
    if (!this.#ready()) return;
    const g = this.#env(0.045, 0.06);
    this.#osc('square', 620 + Math.random() * 240, g, 0, 0.05);
  }

  ping(vol = 0.2) {
    if (!this.#ready()) return;
    const g = this.#env(1.6, vol, 0.01);
    const o = this.#osc('sine', 1180, g, 0, 1.6);
    o.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 1.4);
  }

  deny() {
    if (!this.#ready()) return;
    const g = this.#env(0.5, 0.22);
    const o = this.#osc('square', 140, g, 0, 0.5);
    o.frequency.setValueAtTime(140, this.ctx.currentTime);
    o.frequency.setValueAtTime(96, this.ctx.currentTime + 0.22);
  }

  /** hiss hydraulique + clunk métallique (verrou qui s'ouvre) */
  unlockLock() {
    if (!this.#ready()) return;
    // hiss
    const hg = this.#env(0.65, 0.24, 0.02);
    const hf = this.ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = 3600;
    hf.Q.value = 0.7;
    hf.connect(hg);
    this.#noise(0.65, hf);
    // clunk
    const t = this.ctx.currentTime + 0.32;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0, t);
    cg.gain.linearRampToValueAtTime(0.5, t + 0.008);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    cg.connect(this.master);
    const co = this.#osc('triangle', 92, cg, 0.32, 0.75);
    co.frequency.exponentialRampToValueAtTime(38, t + 0.32);
    // résonance métallique
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0, t);
    rg.gain.linearRampToValueAtTime(0.07, t + 0.01);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    rg.connect(this.master);
    this.#osc('sine', 317, rg, 0.32, 1.3);
  }

  /** validation d'un flag : bip ascendant satisfaisant */
  accept() {
    if (!this.#ready()) return;
    const notes = [523, 659, 784];
    notes.forEach((f, i) => {
      const g = this.#env(0.22 + i * 0.06, 0.14);
      this.#osc('square', f, g, i * 0.09, i * 0.09 + 0.3);
    });
  }

  klaxon(repeats = 3) {
    if (!this.#ready()) return;
    for (let i = 0; i < repeats; i++) {
      const t0 = i * 0.7;
      const g = this.ctx.createGain();
      const t = this.ctx.currentTime + t0;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.05);
      g.gain.setValueAtTime(0.16, t + 0.42);
      g.gain.linearRampToValueAtTime(0, t + 0.5);
      g.connect(this.master);
      const o = this.#osc('sawtooth', 310, g, t0, t0 + 0.55);
      o.frequency.setValueAtTime(310, t);
      o.frequency.linearRampToValueAtTime(255, t + 0.45);
    }
  }

  /** grincement massif de la porte qui pivote */
  doorGroan(duration = 3) {
    if (!this.#ready()) return;
    const g = this.#env(duration, 0.2, 0.4);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    f.connect(g);
    this.#noise(duration, f);
    const o = this.#osc('sawtooth', 55, g, 0, duration);
    o.frequency.linearRampToValueAtTime(34, this.ctx.currentTime + duration);
  }

  /** rotation lourde du volant : cliquets réguliers */
  wheelSpin(duration = 3) {
    if (!this.#ready()) return;
    const clicks = Math.floor(duration * 9);
    for (let i = 0; i < clicks; i++) {
      const t0 = (i / clicks) * duration;
      const g = this.ctx.createGain();
      const t = this.ctx.currentTime + t0;
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      g.connect(this.master);
      this.#osc('square', 200 + (i % 3) * 40, g, t0, t0 + 0.06);
    }
  }

  /** fanfare chiptune de victoire */
  fanfare() {
    if (!this.#ready()) return;
    const melody = [
      [392, 0.0, 0.14], [523, 0.14, 0.14], [659, 0.28, 0.14], [784, 0.42, 0.3],
      [659, 0.76, 0.12], [784, 0.9, 0.55],
    ];
    for (const [f, start, len] of melody) {
      for (const [type, det, vol] of [['square', 0, 0.12], ['square', 3, 0.06], ['triangle', -12, 0.1]]) {
        const g = this.ctx.createGain();
        const t = this.ctx.currentTime + start;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.setValueAtTime(vol, t + len * 0.7);
        g.gain.exponentialRampToValueAtTime(0.001, t + len + 0.1);
        g.connect(this.master);
        this.#osc(type, f + det, g, start, start + len + 0.15);
      }
    }
  }
}
