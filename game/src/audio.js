// All sound is synthesised live with WebAudio — no audio files, no network.
// Engine hum, wind rush, ring chime, warnings and the landing jingle
// are oscillators and filtered noise shaped by the flight itself.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.windSrc = null;
    this.windGain = null;
    this.muted = false;
    this.started = false;
  }

  unlock() {
    if (this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);

      // Engine: two detuned saws through a low-pass, pitch follows throttle.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 62;
      const engineOsc2 = this.ctx.createOscillator();
      engineOsc2.type = 'sawtooth';
      engineOsc2.frequency.value = 93;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(lp);
      engineOsc2.connect(lp);
      lp.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      engineOsc2.start();
      this.engineOsc2 = engineOsc2;

      // Wind: looped noise buffer, gain follows airspeed.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.windSrc = this.ctx.createBufferSource();
      this.windSrc.buffer = buf;
      this.windSrc.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 800;
      bp.Q.value = 0.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      this.windSrc.connect(bp);
      bp.connect(this.windGain);
      this.windGain.connect(this.master);
      this.windSrc.start();
      this.started = true;
    } catch {
      this.started = false;
    }
  }

  setFlight(throttle, speedKmh, flying) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 46 + throttle * 74 + (flying ? speedKmh * 0.08 : 0);
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0.03, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.16, speedKmh / 2200) : 0, t, 0.15);
  }

  blip(freq, dur, type, vol, when = 0) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.22, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  ringChime(combo) {
    const base = 660 + Math.min(combo, 8) * 40;
    this.blip(base, 0.22, 'sine', 0.26);
    this.blip(base * 1.5, 0.3, 'sine', 0.2, 0.07);
  }

  alarm() {
    this.blip(880, 0.12, 'square', 0.1);
    this.blip(880, 0.12, 'square', 0.1, 0.16);
  }

  crash() {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.5);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.65);
    this.blip(90, 0.4, 'sawtooth', 0.2);
  }

  landingJingle() {
    [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.32, 'triangle', 0.22, i * 0.11));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
