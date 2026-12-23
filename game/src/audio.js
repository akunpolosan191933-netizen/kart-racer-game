export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.enabled = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.lastEnginePitch = 0;
  }

  init() {
    if (this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.15;
      this.musicGain.connect(this.masterGain);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineGain.connect(this.sfxGain);

      this.enabled = true;
    } catch (e) {
      console.warn('WebAudio not available:', e);
      this.enabled = false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(frequency, duration, type = 'sine', gain = 0.3, startTime = 0) {
    if (!this.enabled) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(this.ctx.currentTime + startTime);
    osc.stop(this.ctx.currentTime + startTime + duration);
  }

  playNoise(duration, gain = 0.2, filterFreq = 2000) {
    if (!this.enabled) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    source.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    source.start(this.ctx.currentTime);
  }

  startEngine(basePitch = 60) {
    if (!this.enabled || this.engineOsc) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = basePitch;
    this.engineGain.gain.value = 0.15;
    this.engineOsc.connect(this.engineGain);
    this.engineOsc.start();
    this.lastEnginePitch = basePitch;
  }

  updateEngine(speed, maxSpeed, boosting) {
    if (!this.enabled || !this.engineOsc) return;
    const ratio = speed / maxSpeed;
    const targetPitch = 55 + ratio * 80 + (boosting ? 40 : 0);
    this.engineOsc.frequency.exponentialRampToValueAtTime(targetPitch, this.ctx.currentTime + 0.1);
    const targetGain = 0.08 + ratio * 0.12 + (boosting ? 0.1 : 0);
    this.engineGain.gain.exponentialRampToValueAtTime(targetGain, this.ctx.currentTime + 0.1);
    this.lastEnginePitch = targetPitch;
  }

  stopEngine() {
    if (this.engineOsc) {
      this.engineGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
      this.engineOsc.stop(this.ctx.currentTime + 0.3);
      this.engineOsc = null;
    }
  }

  playBoost() {
    this.playTone(220, 0.15, 'square', 0.4);
    this.playTone(440, 0.1, 'square', 0.3, 0.05);
    this.playTone(880, 0.08, 'sine', 0.2, 0.1);
  }

  playDriftRelease() {
    this.playTone(330, 0.1, 'sine', 0.3);
    this.playTone(660, 0.08, 'sine', 0.2, 0.03);
    this.playNoise(0.15, 0.15, 1500);
  }

  playHit() {
    this.playTone(150, 0.12, 'square', 0.4);
    this.playNoise(0.15, 0.25, 800);
  }

  playShield() {
    this.playTone(523, 0.1, 'sine', 0.3);
    this.playTone(784, 0.1, 'sine', 0.25, 0.05);
    this.playTone(1047, 0.15, 'sine', 0.2, 0.1);
  }

  playSlick() {
    this.playNoise(0.2, 0.2, 600);
    this.playTone(120, 0.15, 'sawtooth', 0.2);
  }

  playHoming() {
    this.playTone(880, 0.08, 'sine', 0.3);
    this.playTone(1320, 0.08, 'sine', 0.25, 0.05);
    this.playTone(1760, 0.1, 'sine', 0.2, 0.1);
  }

  playItemPickup() {
    this.playTone(660, 0.06, 'sine', 0.25);
    this.playTone(880, 0.06, 'sine', 0.2, 0.03);
    this.playTone(1320, 0.08, 'sine', 0.15, 0.06);
  }

  playCountdown() {
    this.playTone(440, 0.3, 'sine', 0.3);
  }

  playGo() {
    this.playTone(523, 0.15, 'sine', 0.4);
    this.playTone(784, 0.15, 'sine', 0.3, 0.05);
    this.playTone(1047, 0.3, 'sine', 0.35, 0.1);
  }

  playFinish() {
    this.playTone(523, 0.2, 'sine', 0.3);
    this.playTone(659, 0.2, 'sine', 0.25, 0.1);
    this.playTone(784, 0.2, 'sine', 0.2, 0.2);
    this.playTone(1047, 0.4, 'sine', 0.3, 0.3);
  }

  setMasterVolume(vol) {
    if (this.masterGain) this.masterGain.gain.value = vol;
  }

  setSfxVolume(vol) {
    if (this.sfxGain) this.sfxGain.gain.value = vol;
  }

  setMusicVolume(vol) {
    if (this.musicGain) this.musicGain.gain.value = vol;
  }
}
