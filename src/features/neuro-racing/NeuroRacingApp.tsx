"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import "./styles/neuro-racing.css";
import { Audio } from "./engine/audio";
import { I18n, resolveLocale } from "./engine/i18n";
import { Input } from "./engine/input";
import { GameLoop } from "./engine/loop";
import { SAVE_KEY, SaveStore, type SaveData } from "./engine/save";
import { TouchControls } from "./ui/touch";
import { Ui } from "./ui/ui";

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function NeuroRacingApp() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uiRootRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const uiRoot = uiRootRef.current;
    if (!container || !canvas || !uiRoot) return;

    let cancelled = false;
    let bootTimer = 0;
    let resultsTimer = 0;
    let loop: GameLoop | undefined;
    let game: import("./game/game").Game | undefined;
    let renderer: import("./engine/renderer").Renderer | undefined;
    let touch: TouchControls | undefined;

    const save = new SaveStore();
    const firstRun = safeGet(SAVE_KEY) === null;
    const i18n = new I18n(resolveLocale(save.data.locale, navigator.languages));
    const input = new Input(canvas);
    const audio = new Audio();

    const applySettings = (data: SaveData) => {
      input.sensitivity = data.sensitivity;
      input.invertY = data.invertY;
      audio.setVolumes(data.musicVolume, data.sfxVolume, data.muted);
      if (game) game.reducedMotion = data.reducedMotion;
    };

    const pause = () => {
      if (!game || game.mode !== "playing") return;
      game.pause();
      ui.show("pause");
      input.unlockPointer();
    };

    const resume = () => {
      if (!game || game.mode !== "paused") return;
      audio.unlock();
      game.resume();
      ui.show("hud");
      loop?.resetAccumulator();
    };

    const startRun = (mode: Parameters<import("./game/game").Game["start"]>[0] = "quick") => {
      if (!game) return;
      audio.unlock();
      audio.startMusic();
      game.start(mode);
      ui.show("hud");
      loop?.resetAccumulator();
    };

    const ui = new Ui(uiRoot, i18n, save, audio, input, {
      play: (mode) => startRun(mode),
      restart: () => startRun(game?.raceMode ?? "quick"),
      resume,
      quit: () => {
        game?.toTitle();
        ui.show("title");
        input.unlockPointer();
      },
      exit: () => {
        game?.toTitle();
        router.push("/");
      },
      selectVehicle: (id) => game?.setVehicle(id),
      selectTrack: (id) => game?.setTrack(id),
      selectWeather: (w) => game?.setWeather(w),
      onScreenChange: (screen) => {
        game?.setShowroom(screen === "garage");
      },
      settings: (patch) => {
        const qualityChanged = patch.quality !== undefined && patch.quality !== save.data.quality;
        save.update(patch);
        applySettings(save.data);
        if (patch.locale) i18n.set(patch.locale);
        if (qualityChanged) game?.setQuality(save.data.quality);
      },
    });

    ui.show("boot");
    applySettings(save.data);

    const onVisibility = () => {
      if (document.hidden) pause();
    };
    const onPauseEvent = () => pause();

    const boot = async () => {
      let loaded = 0;
      const track = <T,>(promise: Promise<T>): Promise<T> =>
        promise.then((value) => {
          loaded += 1;
          ui.setBootProgress(0.1 + (loaded / 4) * 0.9);
          return value;
        });

      ui.setBootProgress(0.1);
      const fontsWithTimeout = Promise.race([
        document.fonts.ready.catch(() => undefined),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
      const [{ Game }, { Renderer, suggestQuality }, { loadHypercarModel }] = await Promise.all([
        track(import("./game/game")),
        track(import("./engine/renderer")),
        track(import("./engine/assets")),
        track(fontsWithTimeout),
      ]);

      if (cancelled) return;

      if (firstRun) {
        save.update({ quality: suggestQuality() });
        ui.refreshSettings();
      }

      renderer = new Renderer(canvas, save.data.quality);
      const currentGame = new Game(renderer, input, audio, {
        status: (text) => {
          container.dataset.status = text;
        },
        end: (result) => {
          input.unlockPointer();
          resultsTimer = window.setTimeout(() => {
            if (!cancelled) ui.showResults(result);
          }, 500);
        },
      });
      game = currentGame;
      currentGame.reducedMotion = save.data.reducedMotion;
      currentGame.setQuality(save.data.quality);

      loop = new GameLoop({
        beforeFrame: (frameSeconds) => input.update(frameSeconds),
        step: (dt) => currentGame.step(dt),
        render: (alpha, frameSeconds) => {
          if (input.consume("pause")) {
            if (currentGame.mode === "playing") pause();
            else if (currentGame.mode === "paused" && ui.screen === "pause") resume();
          }
          ui.frame(frameSeconds);
          loop!.paused = currentGame.mode === "paused";
          currentGame.render(alpha, frameSeconds);
          ui.updateRace(currentGame.telemetry());
        },
      });
      loop.start();

      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("nr:pause", onPauseEvent);
      touch = new TouchControls(container, uiRoot, canvas, input, () => currentGame.mode === "playing");

      bootTimer = window.setTimeout(() => {
        if (!cancelled) ui.show("title");
      }, 200);

      // Stream the verified 3D hypercar GLB and MP3 audio assets in the background
      // so the title screen is immediately interactive without waiting on 9 MB of media.
      void loadHypercarModel().then((model) => {
        if (!cancelled && model) {
          currentGame.setHypercarModel(model);
        }
      });
      void audio.preloadRaceAudio().catch(() => undefined);
    };

    boot().catch((error) => {
      if (cancelled) return;
      console.error(error);
      const safeMsg = String((error as Error)?.message ?? error).replace(/[<>&]/g, "");
      uiRoot.innerHTML = `<div class="nr-fatal">Failed to start NEURO RACING: ${safeMsg}</div>`;
    });

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      window.clearTimeout(resultsTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("nr:pause", onPauseEvent);
      loop?.stop();
      touch?.dispose();
      ui.dispose();
      input.dispose();
      game?.dispose();
      renderer?.dispose();
      audio.dispose();
    };
  }, [router]);

  return (
    <div ref={containerRef} className="neuro-racing-root">
      <canvas ref={canvasRef} className="nr-canvas" />
      <div ref={uiRootRef} className="nr-ui" />
    </div>
  );
}
