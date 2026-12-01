// Emberfall Isle — all sound is synthesised with WebAudio: no audio files, no
// network. Created lazily on the first user gesture so the page never needs one.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // No audio on this browser: the game plays silent.
    }
  }

  tone(freq, dur, type = 'sine', gain = 0.5, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Ignore one bad blip.
    }
  }

  noise(dur, gain = 0.3, filterFreq = 1200) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
    } catch {
      // Ignore one bad blip.
    }
  }

  chop() {
    this.noise(0.09, 0.5, 900);
    this.tone(140, 0.08, 'triangle', 0.4, 70);
  }

  pickup() {
    this.tone(660, 0.09, 'sine', 0.4, 990);
  }

  eat() {
    this.tone(420, 0.08, 'sine', 0.4, 620);
    this.tone(520, 0.1, 'sine', 0.3, 780);
  }

  hurt() {
    this.tone(160, 0.25, 'sawtooth', 0.5, 60);
    this.noise(0.15, 0.35, 500);
  }

  growl() {
    this.tone(90, 0.5, 'sawtooth', 0.35, 55);
  }

  swing() {
    this.noise(0.12, 0.25, 2400);
  }

  build() {
    this.tone(220, 0.08, 'triangle', 0.45);
    this.tone(330, 0.12, 'triangle', 0.4);
  }

  chime() {
    this.tone(523, 0.25, 'sine', 0.35);
    this.tone(784, 0.35, 'sine', 0.3);
  }

  click() {
    this.tone(880, 0.05, 'sine', 0.25);
  }
}
