// Procedural Web Audio engine for K-26 (no external audio assets required)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.droneGain = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.chaseGain = null;
    this.chaseOsc = null;
    this.bossGain = null;
    this.bossOsc = null;
    this.initialized = false;
    this.noiseBuffer = null;
    this.lastHeartbeat = 0;
    this.lastPulseBeat = 0;
    this.muted = false;
    this.volumes = { master: 0.85, music: 0.7, sfx: 0.85, ambient: 0.75 };
    try {
      const saved = JSON.parse(localStorage.getItem('k26_audio_vols') || 'null');
      if (saved && typeof saved === 'object') {
        ['master', 'music', 'sfx', 'ambient'].forEach((k) => {
          if (typeof saved[k] === 'number') this.volumes[k] = Math.max(0, Math.min(1, saved[k]));
        });
      }
    } catch {}
  }

  setVolume(bus, val) {
    const v = Math.max(0, Math.min(1, Number(val)));
    if (!Number.isFinite(v)) return;
    this.volumes[bus] = v;
    try { localStorage.setItem('k26_audio_vols', JSON.stringify(this.volumes)); } catch {}
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (bus === 'master' && this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master * 0.45, now, 0.04);
    if (bus === 'music' && this.musicGain) this.musicGain.gain.setTargetAtTime(this.volumes.music, now, 0.04);
    if (bus === 'sfx' && this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, now, 0.04);
    if (bus === 'ambient' && this.ambientGain) this.ambientGain.gain.setTargetAtTime(this.volumes.ambient, now, 0.04);
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master * 0.45, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  connectPanned(node, pan = 0, bus = 'sfx') {
    const target = bus === 'music' ? (this.musicGain || this.master)
      : bus === 'ambient' ? (this.ambientGain || this.master)
        : (this.sfxGain || this.master);
    if (this.ctx && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      panner.connect(target);
    } else {
      node.connect(target);
    }
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volumes.master * 0.45;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.volumes.music;
    this.musicGain.connect(this.master);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.volumes.sfx;
    this.sfxGain.connect(this.master);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.volumes.ambient;
    this.ambientGain.connect(this.master);

    // Reusable white noise buffer
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Ambient bunker drone (routed through ambient bus)
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.14;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 46;

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 69.2;

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.ambientGain);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // Dynamic Chase & Boss Music layers (routed through music bus)
    this.chaseGain = this.ctx.createGain();
    this.chaseGain.gain.value = 0.0;
    this.chaseOsc = this.ctx.createOscillator();
    this.chaseOsc.type = 'sawtooth';
    this.chaseOsc.frequency.value = 73.42;
    const cFilter = this.ctx.createBiquadFilter();
    cFilter.type = 'lowpass';
    cFilter.frequency.value = 260;
    this.chaseOsc.connect(cFilter);
    cFilter.connect(this.chaseGain);
    this.chaseGain.connect(this.musicGain);
    this.chaseOsc.start();

    this.bossGain = this.ctx.createGain();
    this.bossGain.gain.value = 0.0;
    this.bossOsc = this.ctx.createOscillator();
    this.bossOsc.type = 'square';
    this.bossOsc.frequency.value = 55;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.value = 220;
    this.bossOsc.connect(bFilter);
    bFilter.connect(this.bossGain);
    this.bossGain.connect(this.musicGain);
    this.bossOsc.start();

    this.initialized = true;
  }

  updateDynamicMusic({ isBlackout = false, chaseIntensity = 0, hasBoss = false, bossPhase = 1 } = {}) {
    if (!this.initialized || !this.ctx || !this.chaseGain || !this.bossGain) return;
    const now = this.ctx.currentTime;
    const targetChase = Math.min(0.14, chaseIntensity * 0.14 + (isBlackout ? 0.045 : 0));
    this.chaseGain.gain.setTargetAtTime(targetChase, now, 0.35);
    const targetBoss = hasBoss ? (0.09 + bossPhase * 0.03) : 0;
    this.bossGain.gain.setTargetAtTime(targetBoss, now, 0.4);

    // Subtle rhythmic pulse during chase/boss encounters
    const gap = hasBoss ? Math.max(0.28, 0.56 - bossPhase * 0.09) : 0.48;
    if ((chaseIntensity > 0.35 || hasBoss) && now - this.lastPulseBeat >= gap) {
      this.lastPulseBeat = now;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hasBoss ? 82 : 68, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      g.gain.setValueAtTime(hasBoss ? 0.16 : 0.09 * Math.min(1, chaseIntensity), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  updateAmbient(isBlackout, corruption) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const targetGain = isBlackout ? 0.03 : 0.12 + corruption * 0.0007;
    this.droneGain.gain.setTargetAtTime(targetGain, now, 0.25);
    const detune = corruption * 0.45;
    this.droneOsc1.frequency.setTargetAtTime(46 - detune * 0.08, now, 0.25);
    this.droneOsc2.frequency.setTargetAtTime(69.2 + detune * 0.12, now, 0.25);
  }

  playSonar(isMutation = false) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = isMutation ? 620 : 980;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.85);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  playTaser() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    filter.Q.value = 3;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.12);
  }

  playStrobe() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playDoor() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playPickup(isBig = false) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBig ? 520 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(isBig ? 880 : 980, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playHurt() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.2);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playLevelUp() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const freqs = [330, 440, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playBreakerTrip() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.7);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  playBreakerRestore() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.45);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  playHeartbeat(intensity = 0.5) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const minGap = Math.max(0.38, 1.0 - intensity * 0.55);
    if (now - this.lastHeartbeat < minGap) return;
    this.lastHeartbeat = now;

    [0, 0.16].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.12);
      gain.gain.setValueAtTime((i === 0 ? 0.34 : 0.22) * Math.max(0.35, intensity), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playKill() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playHeal() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playSplash() {
    if (!this.initialized || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680 + Math.random() * 220;
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.13);
  }

  playHover() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playClick() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.1);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playWatcherAlert() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  playMimicPing() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.25);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playBossIntro() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep ominous horn / sub-bass drop
    [55, 82.41, 110].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * 1.12, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 1.35);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 1.35);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.12, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  playBossPhase() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.65);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  playBossWeakHit() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(940, now);
    osc.frequency.exponentialRampToValueAtTime(1680, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBossDefeat() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    // Low dramatic boom
    const boom = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(120, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.9);
    bGain.gain.setValueAtTime(0.32, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    boom.connect(bGain);
    bGain.connect(this.master);
    boom.start(now);
    boom.stop(now + 1.0);
    // Victory chime triad
    [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.25 + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  playAudioTape() {
    if (!this.initialized || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Brief radio static burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 2.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.09, now + 0.08);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 0.9);
    // Cryptic distress signal Morse-like pulses
    [0.12, 0.34, 0.56].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 1 ? 680 : 540, now + off);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.09, now + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + off);
      osc.stop(now + off + 0.16);
    });
  }

  playThunder() {
    if (!this.initialized || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 1.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 1.5);
  }

  playDistantEvent() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.72);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(g);
    this.connectPanned(g, (Math.random() - 0.5) * 1.4, 'sfx');
    osc.start(now);
    osc.stop(now + 0.78);
  }

  playFootstep(pan = 0, proximity = 0.5) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(88 + Math.random() * 24, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.08);
    const vol = Math.max(0.02, Math.min(0.14, 0.14 * proximity));
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    this.connectPanned(g, pan, 'sfx');
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playMonsterBreath(pan = 0, intensity = 0.5) {
    if (!this.initialized || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, now);
    bp.frequency.linearRampToValueAtTime(190, now + 0.55);
    bp.Q.value = 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09 * Math.max(0.25, intensity), now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan, 'sfx');
    src.start(now);
    src.stop(now + 0.65);
  }

  playMetalImpact(pan = 0) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [320, 487].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.42, now + 0.28);
      g.gain.setValueAtTime(idx === 0 ? 0.08 : 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g);
      this.connectPanned(g, pan, 'sfx');
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  playWhisper(pan = 0) {
    if (!this.initialized || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(840, now + 0.7);
    bp.Q.value = 5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan, 'ambient');
    src.start(now);
    src.stop(now + 0.78);
  }

  playEmergencyAlarm() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(520, now + 0.28);
    osc.frequency.linearRampToValueAtTime(340, now + 0.56);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(g);
    this.connectPanned(g, 0, 'sfx');
    osc.start(now);
    osc.stop(now + 0.65);
  }
}

window.soundEngine = new SoundEngine();
