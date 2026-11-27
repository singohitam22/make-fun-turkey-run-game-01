// audio.js — all sound is synthesized with WebAudio, no audio files.
// A tiny synth: gobbles, chirps, thuds and a Thanksgiving-ish jingle.

export const SoundBank = {
  context: null,
  muted: false,

  ensureContext() {
    if (!this.context) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.context = new AC();
      } catch (e) {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
    return this.context;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  // One oscillator blip: freq slides from `from` to `to` over `dur` seconds.
  blip(from, to, dur, type, gainValue, when = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(gainValue || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  gobble() {
    // The turkey's signature: three fast low gobbles.
    this.blip(320, 140, 0.09, 'sawtooth', 0.10);
    this.blip(300, 120, 0.09, 'sawtooth', 0.10, 0.10);
    this.blip(340, 150, 0.12, 'sawtooth', 0.12, 0.21);
  },

  jumpWhoosh() { this.blip(300, 720, 0.16, 'sine', 0.07); },
  slideSwish() { this.blip(500, 180, 0.18, 'triangle', 0.06); },
  pickupChirp() {
    this.blip(880, 1320, 0.09, 'sine', 0.09);
    this.blip(1320, 1760, 0.10, 'sine', 0.07, 0.08);
  },
  powerupFanfare() {
    [523, 659, 784].forEach((f, i) => this.blip(f, f, 0.14, 'triangle', 0.10, i * 0.09));
  },
  hitThud() {
    this.blip(160, 55, 0.22, 'square', 0.14);
    this.blip(90, 40, 0.25, 'sine', 0.16, 0.02);
  },
  knifeWhistle() { this.blip(1400, 500, 0.28, 'sine', 0.05); },
  ovenRoar() { this.blip(120, 220, 0.4, 'sawtooth', 0.06); },
  farmerShout() {
    this.blip(220, 90, 0.25, 'square', 0.11);
    this.blip(180, 80, 0.2, 'square', 0.09, 0.18);
  },
  hideRustle() { this.blip(900, 300, 0.2, 'triangle', 0.05); },
  stageJingle() {
    // A short rising arpeggio when Pip crosses into a harder stage.
    [392, 523, 659].forEach((f, i) => this.blip(f, f, 0.12, 'triangle', 0.09, i * 0.08));
  },
  escapeJingle() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.blip(f, f, 0.18, 'triangle', 0.11, i * 0.13));
  },
  caughtSting() {
    [392, 370, 349, 311].forEach((f, i) => this.blip(f, f * 0.94, 0.22, 'sawtooth', 0.09, i * 0.16));
  },
};
