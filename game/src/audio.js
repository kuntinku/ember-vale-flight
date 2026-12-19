// Synthesised sound: engine hum tied to throttle, wind, chimes and thuds.
// No audio files — everything is oscillators and filtered noise.
export class SoundBank {
  constructor() { this.ctx = null; this.engine = null; this.wind = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const master = this.ctx.createGain(); master.gain.value = 0.5;
    master.connect(this.ctx.destination); this.master = master;
    // Engine: two detuned saws through a lowpass, pitch follows the throttle.
    this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = this.ctx.createOscillator(); this.engineOsc2.type = 'square';
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter); this.engineOsc2.connect(filter);
    filter.connect(this.engineGain); this.engineGain.connect(master);
    this.engineOsc.start(); this.engineOsc2.start();
    // Wind: looping noise buffer, gain follows airspeed.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.windSrc = this.ctx.createBufferSource(); this.windSrc.buffer = buffer; this.windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
    this.windSrc.connect(windFilter); windFilter.connect(this.windGain); this.windGain.connect(master);
    this.windSrc.start();
  }
  update(throttle, speed, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 55 + throttle * 95;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.1 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.14, speed / 1600) : 0, t, 0.15);
  }
  tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + dur);
  }
  play(event) {
    if (!this.ctx) return;
    if (event === 'ring') { this.tone(880, 0.35); setTimeout(() => this.tone(1318, 0.45), 90); }
    else if (event === 'pad') { this.tone(659, 0.3); setTimeout(() => this.tone(988, 0.5), 110); }
    else if (event === 'miss') this.tone(220, 0.4, 'triangle', 0.12, 165);
    else if (event === 'drop') this.tone(520, 0.5, 'sine', 0.1, 180);
    else if (event === 'splat') this.tone(90, 0.35, 'triangle', 0.22, 45);
    else if (event === 'bounce') this.tone(140, 0.3, 'square', 0.14, 70);
    else if (event === 'land') { this.tone(523, 0.4); setTimeout(() => this.tone(784, 0.6), 140); }
    else if (event === 'crash') this.tone(160, 0.9, 'sawtooth', 0.24, 38);
    else if (event === 'click') this.tone(740, 0.08, 'triangle', 0.08);
  }
}
