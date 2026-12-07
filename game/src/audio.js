// Stadion Senja — every sound is synthesised with WebAudio. No audio files,
// no network: whistles, kicks, bounces and a crowd that cheers a goal.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  // Browsers only allow audio after a gesture; call this from any key/click.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, filterFreq, when = 0, type = 'bandpass') {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // A short click for menus.
  click() {
    this.tone(660, 0.07, 'triangle', 0.16);
  }

  // The thump of a boot on the ball; harder kicks sound deeper and louder.
  kick(power = 0.5) {
    this.tone(150 - power * 60, 0.12, 'sine', 0.25 + power * 0.3, 0, 55);
    this.noise(0.06, 0.1 + power * 0.12, 900, 0, 'lowpass');
  }

  // The ball bouncing off a post or the boards.
  bounce() {
    this.tone(220, 0.08, 'square', 0.1, 0, 140);
  }

  // The referee's whistle: one blast for kickoff, three for full time.
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this.tone(2350, 0.32, 'square', 0.11, i * 0.42);
      this.tone(2480, 0.32, 'square', 0.07, i * 0.42);
    }
  }

  // The crowd erupts: a swell of noise plus a rising cheer of voices.
  cheer() {
    this.noise(2.4, 0.5, 1100);
    this.noise(1.8, 0.3, 2400, 0.1);
    this.tone(392, 0.5, 'triangle', 0.1, 0.05, 523);
    this.tone(523, 0.5, 'triangle', 0.08, 0.15, 659);
    this.tone(659, 0.7, 'triangle', 0.08, 0.25, 784);
  }

  // A low murmur when the away team scores — the home crowd goes quiet.
  groan() {
    this.noise(1.2, 0.22, 500);
    this.tone(220, 0.9, 'sawtooth', 0.05, 0, 165);
  }
}
