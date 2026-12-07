/**
 * Procedural background music built with the Web Audio API.
 * A small step sequencer (16th notes) with kick, snare, hats, bass and an arpeggio.
 * Tempo follows the run's difficulty and the progression darkens during boss rushes.
 */

const MUTE_KEY = "reflex-arena-muted";

// MIDI note numbers
const A2 = 45;

type Chord = { root: number; tones: number[] }; // tones as semitones from A2

// Am – F – C – G
const NORMAL: Chord[] = [
  { root: 0, tones: [12, 15, 19, 24] },
  { root: -4, tones: [8, 12, 15, 20] },
  { root: 3, tones: [7, 12, 15, 19] },
  { root: -2, tones: [10, 14, 17, 22] },
];

// Am – Bb – Am – E (phrygian, tense)
const BOSS: Chord[] = [
  { root: 0, tones: [12, 15, 19, 24] },
  { root: 1, tones: [13, 17, 20, 25] },
  { root: 0, tones: [12, 15, 19, 24] },
  { root: -5, tones: [11, 14, 19, 23] },
];

const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 1, 3, 2];
const BASS_PATTERN = [0, -1, 12, -1, 0, -1, 12, 0, 0, -1, 12, -1, 0, 12, -1, 12]; // -1 = rest

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  private step = 0;
  private nextTime = 0;
  private intensity = 0; // 0..1
  private boss = false;
  private fire = false;
  private playing = false;

  muted = false;
  private listeners = new Set<() => void>();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  constructor() {
    if (typeof window !== "undefined") {
      this.muted = localStorage.getItem(MUTE_KEY) === "1";
    }
  }

  private ensureContext() {
    if (this.ctx) return this.ctx;

    const ctx = new AudioContext();

    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.3;
    master.connect(comp);

    const len = ctx.sampleRate;
    const noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.ctx = ctx;
    this.master = master;
    this.noise = noise;
    return ctx;
  }

  start() {
    const ctx = this.ensureContext();
    ctx.resume();
    if (this.playing) return;

    this.playing = true;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stop() {
    this.playing = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  setIntensity(intensity: number, boss: boolean) {
    this.intensity = Math.min(1, Math.max(0, intensity));
    this.boss = boss;
  }

  /** ON FIRE adds a bright lead layer on top of the beat. */
  setFire(fire: boolean) {
    this.fire = fire;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.3,
        this.ctx.currentTime,
        0.05,
      );
    }
    this.listeners.forEach((fn) => fn());
    return this.muted;
  }

  private get bpm() {
    return 108 + this.intensity * 36 + (this.boss ? 12 : 0);
  }

  /** Lookahead scheduler: queue every 16th note that falls in the next 120 ms. */
  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.playing) return;

    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += 60 / this.bpm / 4;
      this.step = (this.step + 1) % 64; // 4 bars
    }
  }

  private playStep(step: number, t: number) {
    const s = step % 16;
    const chords = this.boss ? BOSS : NORMAL;
    const chord = chords[Math.floor(step / 16)];
    const level = this.intensity;

    // drums
    if (s % 4 === 0) this.kick(t);
    if (this.boss && s === 14) this.kick(t);
    if (s === 4 || s === 12) this.snare(t);
    // offbeat hats always, full 16ths once things heat up
    if (s % 4 === 2) this.hat(t, 0.09);
    else if (this.boss || level > 0.5) this.hat(t, 0.04);

    // bass
    const b = BASS_PATTERN[s];
    if (b >= 0) this.bass(midiToHz(A2 + chord.root + b), t);

    // ON FIRE: kirkas lead oktaavia ylempänä + tiheät hatit
    if (this.fire) {
      if (s % 2 === 0) {
        const tone = chord.tones[ARP_PATTERN[(s + 4) % 16]];
        this.lead(midiToHz(A2 + tone + 24), t);
      }
      if (s % 4 !== 2) this.hat(t, 0.035);
    }

    // arpeggio comes in after the run warms up a bit
    if (level > 0.08 || this.boss) {
      const tone = chord.tones[ARP_PATTERN[s]];
      this.arp(midiToHz(A2 + tone + 12), t);
    }
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private noiseHit(t: number, filter: BiquadFilterType, freq: number, vol: number, len: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + len + 0.01);
  }

  private snare(t: number) {
    this.noiseHit(t, "bandpass", 1800, 0.35, 0.15);
  }

  private hat(t: number, vol: number) {
    this.noiseHit(t, "highpass", 7000, vol, 0.04);
  }

  private bass(hz: number, t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = hz;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = this.boss ? 900 : 500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  private lead(hz: number, t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = hz;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  private arp(hz: number, t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = hz;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 1200 + this.intensity * 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06 + this.intensity * 0.03, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(f).connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.13);
  }
}

let engine: MusicEngine | null = null;

export function music() {
  if (!engine) engine = new MusicEngine();
  return engine;
}
