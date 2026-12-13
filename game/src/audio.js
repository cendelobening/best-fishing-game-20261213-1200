// Tiny WebAudio synth: no audio files, everything is oscillators + noise.
// Starts lazily on the first user gesture; M toggles mute.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain = 0.15, lowpass = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = this.ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.35, 0.08, 1600); }
  plip() { this.tone(620, 0.14, 'sine', 0.1, 240); this.noise(0.12, 0.05, 1200); }
  nibble() { this.tone(880, 0.07, 'sine', 0.05, 660); }
  biteAlarm() { this.tone(1180, 0.12, 'triangle', 0.14); this.tone(1180, 0.12, 'triangle', 0.14, null, 0.14); }
  hookSet() { this.noise(0.2, 0.14, 700); this.tone(320, 0.2, 'triangle', 0.12, 520); }
  reelClick() { this.tone(1900 + Math.random() * 500, 0.03, 'square', 0.025); }
  surge() { this.noise(0.4, 0.13, 600); }
  splashBig() { this.noise(0.5, 0.2, 800); }
  snap() { this.tone(1400, 0.08, 'square', 0.12, 300); this.noise(0.15, 0.1, 2000); }
  coin() { this.tone(1320, 0.1, 'sine', 0.1); this.tone(1760, 0.16, 'sine', 0.1, null, 0.09); }
  landed(rare) {
    const notes = rare ? [659, 880, 1108, 1318, 1760] : [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, null, i * 0.1));
    this.splashBig();
  }
  denied() { this.tone(220, 0.16, 'square', 0.06, 180); }
}
