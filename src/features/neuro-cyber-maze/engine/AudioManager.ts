import { AudioSettings } from "../utils/gameConfig";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private ambienceNodes: AudioNode[] = [];
  private ambienceRunning = false;
  private settings: AudioSettings;
  private lastAlertTime = 0;

  constructor(initialSettings: AudioSettings) {
    this.settings = { ...initialSettings };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.32, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.03);
  }

  public startAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || this.ambienceRunning) return;
    this.ambienceRunning = true;

    try {
      // Sub-bass drone
      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.value = 55; // A1

      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 82.41; // E2

      // Slow LFO modulating lowpass filter for breathing cyberpunk atmosphere
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 210;
      filter.Q.value = 2.5;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const padGain = ctx.createGain();
      padGain.gain.value = 0.25;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(padGain);
      padGain.connect(this.ambienceGain);

      osc1.start();
      osc2.start();
      lfo.start();

      this.ambienceNodes = [osc1, osc2, lfo, lfoGain, filter, padGain];
    } catch {
      this.ambienceRunning = false;
    }
  }

  public stopAmbience(): void {
    if (!this.ambienceRunning) return;
    this.ambienceRunning = false;
    for (const node of this.ambienceNodes) {
      try {
        if ("stop" in node && typeof (node as OscillatorNode).stop === "function") {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore cleanup issues
      }
    }
    this.ambienceNodes = [];
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.35,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.settings.muted) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(sprinting: boolean): void {
    const pitch = sprinting ? 125 + Math.random() * 25 : 95 + Math.random() * 20;
    this.playTone(pitch, 42, 0.065, "triangle", sprinting ? 0.14 : 0.09);
  }

  public playJump(): void {
    this.playTone(170, 340, 0.14, "sine", 0.16);
  }

  public playCorePickup(): void {
    this.playTone(523.25, 659.25, 0.12, "sine", 0.25, 0);
    this.playTone(783.99, 1046.5, 0.18, "triangle", 0.28, 0.08);
  }

  public playKeyPickup(): void {
    this.playTone(660, 880, 0.1, "square", 0.15, 0);
    this.playTone(990, 1320, 0.18, "sine", 0.26, 0.07);
  }

  public playDoorUnlock(): void {
    this.playTone(140, 260, 0.28, "sawtooth", 0.18, 0);
    this.playTone(440, 880, 0.26, "sine", 0.24, 0.1);
  }

  public playDoorLocked(): void {
    this.playTone(180, 120, 0.14, "sawtooth", 0.2, 0);
  }

  public playEnergyRecharge(): void {
    this.playTone(280, 740, 0.42, "sine", 0.22, 0);
    this.playTone(420, 1110, 0.35, "triangle", 0.18, 0.08);
  }

  public playHiddenPassage(): void {
    this.playTone(220, 620, 0.36, "triangle", 0.24, 0);
    this.playTone(620, 440, 0.28, "sine", 0.16, 0.14);
  }

  public playDroneAlert(): void {
    const now = performance.now();
    if (now - this.lastAlertTime < 1800) return;
    this.lastAlertTime = now;
    this.playTone(840, 1120, 0.11, "sawtooth", 0.18, 0);
    this.playTone(1120, 720, 0.15, "sawtooth", 0.18, 0.11);
  }

  public playLaserHit(): void {
    this.playTone(480, 95, 0.24, "sawtooth", 0.32, 0);
  }

  public playDamage(): void {
    this.playTone(190, 60, 0.22, "square", 0.3, 0);
  }

  public playCheckpoint(): void {
    this.playTone(440, 660, 0.14, "sine", 0.22, 0);
    this.playTone(660, 880, 0.2, "sine", 0.22, 0.08);
  }

  public playVictory(): void {
    this.playTone(523.25, 523.25, 0.18, "triangle", 0.24, 0);
    this.playTone(659.25, 659.25, 0.18, "triangle", 0.24, 0.12);
    this.playTone(783.99, 783.99, 0.2, "triangle", 0.26, 0.24);
    this.playTone(1046.5, 1046.5, 0.45, "sine", 0.3, 0.38);
  }

  public playFailure(): void {
    this.playTone(360, 240, 0.24, "sawtooth", 0.24, 0);
    this.playTone(240, 130, 0.32, "sawtooth", 0.24, 0.2);
    this.playTone(130, 55, 0.45, "triangle", 0.28, 0.42);
  }

  public dispose(): void {
    this.stopAmbience();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
