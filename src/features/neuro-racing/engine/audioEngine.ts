import type { SurfaceType, WeatherType } from "../types";

export class RacingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;

  private rainGain: GainNode | null = null;
  private nitroGain: GainNode | null = null;
  private windGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private initialized = false;
  private enabled = true;
  private masterVol = 0.72;
  private engineVol = 0.8;
  private sfxVol = 0.85;
  private lastGear = 1;

  public unlock() {
    if (typeof window === "undefined") return;
    if (!this.initialized) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.masterVol : 0;
        this.masterGain.connect(this.ctx.destination);

        // Build reusable white noise buffer
        const sr = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // Engine synthesizer (dual saw/tri + sub-bass through resonant LP filter)
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = "lowpass";
        this.engineFilter.frequency.value = 380;
        this.engineFilter.Q.value = 3.2;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0;
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);

        this.engineOsc1 = this.ctx.createOscillator();
        this.engineOsc1.type = "sawtooth";
        this.engineOsc1.frequency.value = 62;
        this.engineOsc1.connect(this.engineFilter);
        this.engineOsc1.start();

        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = "triangle";
        this.engineOsc2.frequency.value = 124;
        this.engineOsc2.connect(this.engineFilter);
        this.engineOsc2.start();

        this.engineSub = this.ctx.createOscillator();
        this.engineSub.type = "sine";
        this.engineSub.frequency.value = 31;
        const subGain = this.ctx.createGain();
        subGain.gain.value = 0.55;
        this.engineSub.connect(subGain);
        subGain.connect(this.engineFilter);
        this.engineSub.start();

        // Turbo whine
        this.turboOsc = this.ctx.createOscillator();
        this.turboOsc.type = "sine";
        this.turboOsc.frequency.value = 900;
        this.turboGain = this.ctx.createGain();
        this.turboGain.gain.value = 0;
        this.turboOsc.connect(this.turboGain);
        this.turboGain.connect(this.masterGain);
        this.turboOsc.start();

        // Tire screech / drift noise
        const screechSrc = this.ctx.createBufferSource();
        screechSrc.buffer = this.noiseBuffer;
        screechSrc.loop = true;
        this.screechFilter = this.ctx.createBiquadFilter();
        this.screechFilter.type = "bandpass";
        this.screechFilter.frequency.value = 1450;
        this.screechFilter.Q.value = 4.5;
        this.screechGain = this.ctx.createGain();
        this.screechGain.gain.value = 0;
        screechSrc.connect(this.screechFilter);
        this.screechFilter.connect(this.screechGain);
        this.screechGain.connect(this.masterGain);
        screechSrc.start();

        // Rain ambience
        const rainSrc = this.ctx.createBufferSource();
        rainSrc.buffer = this.noiseBuffer;
        rainSrc.loop = true;
        const rainFilter = this.ctx.createBiquadFilter();
        rainFilter.type = "highpass";
        rainFilter.frequency.value = 1800;
        this.rainGain = this.ctx.createGain();
        this.rainGain.gain.value = 0;
        rainSrc.connect(rainFilter);
        rainFilter.connect(this.rainGain);
        this.rainGain.connect(this.masterGain);
        rainSrc.start();

        // Wind noise
        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        const windFilter = this.ctx.createBiquadFilter();
        windFilter.type = "lowpass";
        windFilter.frequency.value = 420;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0;
        windSrc.connect(windFilter);
        windFilter.connect(this.windGain);
        this.windGain.connect(this.masterGain);
        windSrc.start();

        // Nitro jet roar
        const nitroSrc = this.ctx.createBufferSource();
        nitroSrc.buffer = this.noiseBuffer;
        nitroSrc.loop = true;
        const nitroFilter = this.ctx.createBiquadFilter();
        nitroFilter.type = "bandpass";
        nitroFilter.frequency.value = 620;
        nitroFilter.Q.value = 1.2;
        this.nitroGain = this.ctx.createGain();
        this.nitroGain.gain.value = 0;
        nitroSrc.connect(nitroFilter);
        nitroFilter.connect(this.nitroGain);
        this.nitroGain.connect(this.masterGain);
        nitroSrc.start();

        this.initialized = true;
      } catch {
        // Ignore browsers blocking AudioContext
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public setVolumes(master: number, engine: number, sfx: number, muted: boolean) {
    this.masterVol = master;
    this.engineVol = engine;
    this.sfxVol = sfx;
    this.enabled = !muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.masterVol : 0,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public playStartupRoar() {
    this.unlock();
    if (!this.ctx || !this.engineGain || !this.engineOsc1 || !this.engineOsc2) return;
    const now = this.ctx.currentTime;
    this.engineGain.gain.cancelScheduledValues(now);
    this.engineGain.gain.setValueAtTime(0.001, now);
    this.engineGain.gain.linearRampToValueAtTime(0.24 * this.engineVol, now + 0.16);
    this.engineGain.gain.exponentialRampToValueAtTime(0.08 * this.engineVol, now + 1.1);
    this.engineOsc1.frequency.setValueAtTime(48, now);
    this.engineOsc1.frequency.exponentialRampToValueAtTime(165, now + 0.38);
    this.engineOsc1.frequency.exponentialRampToValueAtTime(64, now + 1.05);
    this.engineOsc2.frequency.setValueAtTime(96, now);
    this.engineOsc2.frequency.exponentialRampToValueAtTime(330, now + 0.38);
    this.engineOsc2.frequency.exponentialRampToValueAtTime(128, now + 1.05);
  }

  public updateTelemetry(
    active: boolean,
    rpm: number,
    redline: number,
    throttle: number,
    speedKmh: number,
    gear: number,
    slipAngleDeg: number,
    nitroActive: boolean,
    surface: SurfaceType,
    weather: WeatherType
  ) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;

    if (!active) {
      this.engineGain?.gain.setTargetAtTime(0, t, 0.12);
      this.turboGain?.gain.setTargetAtTime(0, t, 0.12);
      this.screechGain?.gain.setTargetAtTime(0, t, 0.08);
      this.nitroGain?.gain.setTargetAtTime(0, t, 0.08);
      this.windGain?.gain.setTargetAtTime(0, t, 0.12);
      this.rainGain?.gain.setTargetAtTime(0, t, 0.15);
      return;
    }

    const rpmNorm = Math.max(0.08, Math.min(1.08, rpm / Math.max(1000, redline)));
    const baseFreq = 42 + rpmNorm * 168;

    this.engineOsc1?.frequency.setTargetAtTime(baseFreq, t, 0.035);
    this.engineOsc2?.frequency.setTargetAtTime(baseFreq * 1.98, t, 0.035);
    this.engineSub?.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.04);

    const filterFreq = 260 + rpmNorm * 1100 + throttle * 650;
    this.engineFilter?.frequency.setTargetAtTime(filterFreq, t, 0.04);
    const engLevel = (0.055 + throttle * 0.095 + rpmNorm * 0.045) * this.engineVol;
    this.engineGain?.gain.setTargetAtTime(engLevel, t, 0.04);

    // Gear change pop
    if (gear !== this.lastGear && gear >= 1 && this.lastGear >= 1 && speedKmh > 25) {
      this.playExhaustPop();
    }
    this.lastGear = gear;

    // Turbo spool whine
    const turboLevel = Math.max(0, (rpmNorm - 0.45) * throttle) * 0.022 * this.engineVol;
    this.turboOsc?.frequency.setTargetAtTime(800 + rpmNorm * 1850, t, 0.05);
    this.turboGain?.gain.setTargetAtTime(turboLevel, t, 0.06);

    // Tire screech / drift / gravel crunch
    const isGravel = surface === "gravel" || surface === "sand" || surface === "grass";
    const slipIntensity =
      speedKmh > 18 ? Math.max(0, Math.min(1, (slipAngleDeg - 7) / 26)) : 0;
    const screechTarget =
      (isGravel && speedKmh > 15 ? 0.065 : slipIntensity * (surface === "wet" ? 0.05 : 0.095)) *
      this.sfxVol;
    this.screechFilter?.frequency.setTargetAtTime(
      isGravel ? 420 : surface === "wet" ? 2100 : 1480 + slipIntensity * 420,
      t,
      0.04
    );
    this.screechGain?.gain.setTargetAtTime(screechTarget, t, 0.045);

    // Nitro roar
    this.nitroGain?.gain.setTargetAtTime(
      nitroActive ? 0.14 * this.sfxVol : 0,
      t,
      0.05
    );

    // Wind rush at speed
    const windLevel = Math.max(0, (speedKmh - 60) / 320) * 0.055 * this.sfxVol;
    this.windGain?.gain.setTargetAtTime(windLevel, t, 0.08);

    // Rain ambience
    const rainTarget =
      weather === "heavy_rain"
        ? 0.07 * this.sfxVol
        : weather === "rain"
        ? 0.038 * this.sfxVol
        : 0;
    this.rainGain?.gain.setTargetAtTime(rainTarget, t, 0.2);
  }

  public playExhaustPop() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 320;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18 * this.engineVol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.1);
  }

  public playCollision(strength: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520 + strength * 700, t);
    filter.frequency.exponentialRampToValueAtTime(110, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.45, 0.14 + strength * 0.3) * this.sfxVol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.3);
  }

  public playCountdownBeep(isGo: boolean) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isGo ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isGo ? 880 : 440, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * this.sfxVol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isGo ? 0.38 : 0.18));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + (isGo ? 0.42 : 0.2));
  }

  public playFinishFanfare() {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const t = this.ctx.currentTime;
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t + idx * 0.1);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.12 * this.sfxVol, t + idx * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.5);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.1);
      osc.stop(t + idx * 0.1 + 0.55);
    });
  }

  public dispose() {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.engineSub?.stop();
      this.turboOsc?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already closed contexts
    }
    this.initialized = false;
  }
}
