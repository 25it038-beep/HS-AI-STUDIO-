import type { PieceSymbol } from "chess.js";

/**
 * Procedural Web Audio API spatial sound engine for HS AI Battle Chess.
 * Generates zero-404 medieval combat sounds, metallic clashes, hooves,
 * arcane blasts, horns, and ambient wind on demand.
 */
export class BattleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.65;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  private connectSpatial(node: AudioNode, panX = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, panX));
      node.connect(panner);
      panner.connect(this.masterGain);
    } else {
      node.connect(this.masterGain);
    }
  }

  public playSelect(panX = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    this.connectSpatial(g, panX);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playMoveStep(piece: PieceSymbol, panX = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (piece === "n") {
      // Rhythmic horse hooves
      [0, 0.11, 0.22].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const f = idx % 2 === 0 ? 155 : 195;
        osc.frequency.setValueAtTime(f, t + offset);
        osc.frequency.exponentialRampToValueAtTime(65, t + offset + 0.06);
        g.gain.setValueAtTime(0.18, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.07);
        osc.connect(g);
        this.connectSpatial(g, panX);
        osc.start(t + offset);
        osc.stop(t + offset + 0.08);
      });
      return;
    }

    // Weighted stone/marble placement thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const heavy = piece === "r" || piece === "k" || piece === "q";
    osc.frequency.setValueAtTime(heavy ? 120 : 165, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + (heavy ? 0.16 : 0.11));
    g.gain.setValueAtTime(heavy ? 0.28 : 0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.18 : 0.12));
    osc.connect(g);
    this.connectSpatial(g, panX);
    osc.start(t);
    osc.stop(t + 0.2);

    // Subtle metallic settle click
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = piece === "b" ? 2400 : 1100;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.05, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      noise.connect(filter);
      filter.connect(ng);
      this.connectSpatial(ng, panX);
      noise.start(t);
      noise.stop(t + 0.07);
    }
  }

  private playMetallicClash(at: number, freq: number, gainAmp: number, panX: number) {
    const ctx = this.ctx;
    if (!ctx) return;

    // Harmonic steel ringing
    [1, 1.47, 2.32].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq * mult, at);
      osc.frequency.exponentialRampToValueAtTime(freq * mult * 0.78, at + 0.32);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq * mult;
      filter.Q.value = 6;
      g.gain.setValueAtTime(gainAmp / (idx + 1), at);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.38);
      osc.connect(filter);
      filter.connect(g);
      this.connectSpatial(g, panX);
      osc.start(at);
      osc.stop(at + 0.4);
    });

    // Spark burst noise
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 2200;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gainAmp * 0.9, at);
      ng.gain.exponentialRampToValueAtTime(0.001, at + 0.14);
      noise.connect(hp);
      hp.connect(ng);
      this.connectSpatial(ng, panX);
      noise.start(at);
      noise.stop(at + 0.15);
    }
  }

  private playHeavyImpact(at: number, gainAmp: number, panX: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, at);
    osc.frequency.exponentialRampToValueAtTime(28, at + 0.34);
    g.gain.setValueAtTime(gainAmp, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.38);
    osc.connect(g);
    this.connectSpatial(g, panX);
    osc.start(at);
    osc.stop(at + 0.4);
  }

  public playCombat(attacker: PieceSymbol, panX = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    switch (attacker) {
      case "p":
        this.playMetallicClash(t, 680, 0.2, panX);
        this.playHeavyImpact(t + 0.02, 0.2, panX);
        break;
      case "r":
        this.playHeavyImpact(t, 0.44, panX);
        this.playMetallicClash(t + 0.03, 360, 0.24, panX);
        break;
      case "n":
        this.playMoveStep("n", panX);
        this.playHeavyImpact(t + 0.26, 0.38, panX);
        this.playMetallicClash(t + 0.28, 520, 0.25, panX);
        break;
      case "b": {
        // Ethereal arcane charge + crystalline burst
        const sweep = ctx.createOscillator();
        const sg = ctx.createGain();
        sweep.type = "sine";
        sweep.frequency.setValueAtTime(280, t);
        sweep.frequency.exponentialRampToValueAtTime(1480, t + 0.24);
        sg.gain.setValueAtTime(0.14, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        sweep.connect(sg);
        this.connectSpatial(sg, panX);
        sweep.start(t);
        sweep.stop(t + 0.34);

        this.playMetallicClash(t + 0.22, 1180, 0.22, panX);
        this.playHeavyImpact(t + 0.24, 0.22, panX);
        break;
      }
      case "q":
        // Rapid two-hit royal sword combination
        this.playMetallicClash(t, 820, 0.22, panX);
        this.playMetallicClash(t + 0.16, 980, 0.26, panX);
        this.playHeavyImpact(t + 0.18, 0.3, panX);
        break;
      case "k":
        // Deep royal cleave + resonant brass chord
        this.playHeavyImpact(t, 0.46, panX);
        this.playMetallicClash(t + 0.04, 440, 0.28, panX);
        [220, 330].forEach((freq) => {
          const horn = ctx.createOscillator();
          const hg = ctx.createGain();
          horn.type = "sawtooth";
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 650;
          horn.frequency.setValueAtTime(freq, t + 0.06);
          hg.gain.setValueAtTime(0.07, t + 0.06);
          hg.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
          horn.connect(lp);
          lp.connect(hg);
          this.connectSpatial(hg, panX);
          horn.start(t + 0.06);
          horn.stop(t + 0.7);
        });
        break;
    }
  }

  public playCheck() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Low dramatic warning horn fifth
    [146.83, 220].forEach((f) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, t);
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(900, t);
      lp.frequency.exponentialRampToValueAtTime(320, t + 0.6);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(lp);
      lp.connect(g);
      this.connectSpatial(g, 0);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  public playVictory(isPlayerWin: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = isPlayerWin
      ? [261.63, 329.63, 392.0, 523.25]
      : [220.0, 207.65, 196.0, 146.83];

    notes.forEach((freq, i) => {
      const start = t + i * 0.14;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      lp.type = "lowpass";
      lp.frequency.value = 1400;
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, start + 1.1);
      osc.connect(lp);
      lp.connect(g);
      this.connectSpatial(g, 0);
      osc.start(start);
      osc.stop(start + 1.2);
    });
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
