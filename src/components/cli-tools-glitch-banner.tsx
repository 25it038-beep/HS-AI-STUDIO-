"use client";

import { useEffect, useRef } from "react";

const WORDS = ["HS AI", "SOLUTIONS", "CLI TOOL"] as const;
const PERIOD_SEC = 3.2;
const COLS = 116;
const ROWS = 18;
const JUNK = "▚▞░▒#@%&$/\\<>01";

const COLORS = {
  white: "#ffffff",
  red: "#ff3860",
  cyan: "#2ee6ff",
  redDim: "#7a1a2e",
  cyanDim: "#145a66",
  grid: "#1a2230",
  muted: "#6e7681",
  violet: "#d2a8ff",
} as const;

const FONT_5X7: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  N: ["#...#", "##..#", "#.#.#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  S: [".###.", "#...#", "#....", ".###.", "....#", "#...#", ".###."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

interface TextMask {
  w: number;
  h: number;
  pixels: Uint8Array;
}

function buildMask(word: string): TextMask {
  const sx = 2;
  const sy = 2;
  const gap = 2;
  const charW = 5 * sx;
  const h = 7 * sy;
  const w = word.length * charW + Math.max(0, word.length - 1) * gap;
  const pixels = new Uint8Array(w * h);

  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const glyph = FONT_5X7[ch] ?? FONT_5X7[" "];
    const ox = i * (charW + gap);
    for (let gy = 0; gy < 7; gy++) {
      const row = glyph[gy];
      for (let gx = 0; gx < 5; gx++) {
        if (row[gx] !== "#") continue;
        for (let dy = 0; dy < sy; dy++) {
          for (let dx = 0; dx < sx; dx++) {
            const px = ox + gx * sx + dx;
            const py = gy * sy + dy;
            pixels[py * w + px] = 1;
          }
        }
      }
    }
  }
  return { w, h, pixels };
}

function hash3(a: number, b: number, c: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function CliToolsGlitchBanner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const masks = WORDS.map((word) => {
      const mask = buildMask(word);
      return {
        mask,
        x0: Math.floor((COLS - mask.w) / 2),
        y0: Math.floor((ROWS - mask.h) / 2),
      };
    });

    const sampleMask = (m: TextMask, x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
      return m.pixels[y * m.w + x] === 1;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(88, Math.floor(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    let size = resize();
    const ro = new ResizeObserver(() => {
      size = resize();
    });
    ro.observe(canvas);

    startRef.current = performance.now();
    let rafId = 0;
    let lastDraw = 0;
    const stepMs = 1000 / 30;

    const renderFrame = (elapsedSec: number) => {
      const { w, h } = size;
      ctx.clearRect(0, 0, w, h);

      // Subtle terminal scanline background
      ctx.fillStyle = "#04070d";
      ctx.fillRect(0, 0, w, h);

      const cw = w / COLS;
      const ch = h / ROWS;
      const fontSize = Math.max(5, Math.min(ch * 0.96, cw * 1.45));
      ctx.font = `700 ${fontSize.toFixed(1)}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const totalPeriod = PERIOD_SEC * masks.length;
      const cyc = ((elapsedSec % totalPeriod) + totalPeriod) % totalPeriod;
      const wi = reduceMotion ? 0 : Math.floor(cyc / PERIOD_SEC);
      const lt = reduceMotion ? 1.8 : cyc - wi * PERIOD_SEC;
      const { mask, x0, y0 } = masks[wi];

      // Glitch intensity: sharp burst at entry, exponential decay to crisp settle, pre-burst before next word
      let intensity = reduceMotion
        ? 0
        : lt < 0.24
          ? 1
          : Math.exp(-(lt - 0.24) * 2.1);
      if (!reduceMotion && lt > PERIOD_SEC - 0.45) {
        intensity = Math.max(intensity, (lt - (PERIOD_SEC - 0.45)) / 0.45);
      }

      const tick = Math.floor(elapsedSec * 22);
      const split = Math.round(intensity * 5.2);

      // Subtle background scan dots
      ctx.fillStyle = COLORS.grid;
      for (let ry = 1; ry < ROWS; ry += 2) {
        ctx.fillRect(0, ry * ch + ch * 0.5, w, 1);
      }

      // Compute per-row horizontal slice tear offset
      const sliceOffset = (ry: number): number => {
        if (intensity < 0.08) return 0;
        const band = Math.floor(ry / 2);
        const r = hash3(band, tick, wi);
        if (r > intensity * 0.85) return 0;
        return Math.round((hash3(band + 17, tick, wi) - 0.5) * 18 * intensity);
      };

      for (let ry = 0; ry < ROWS; ry++) {
        const dxSlice = sliceOffset(ry);
        const pyCenter = (ry + 0.5) * ch;

        for (let rx = 0; rx < COLS; rx++) {
          const mx = rx - x0 - dxSlice;
          const my = ry - y0;

          const baseHit = sampleMask(mask, mx, my);
          const redHit = split > 0 && sampleMask(mask, mx + split, my);
          const cyanHit = split > 0 && sampleMask(mask, mx - split, my);

          if (!baseHit && !redHit && !cyanHit) {
            // Occasional sparse corrupted block noise during active glitch bursts
            if (intensity > 0.22 && hash3(rx, ry, tick) > 0.992 - intensity * 0.015) {
              const glyph = JUNK[Math.floor(hash3(rx + 3, ry + 7, tick) * JUNK.length)];
              ctx.fillStyle =
                hash3(rx, ry, tick + 9) > 0.55 ? COLORS.cyanDim : COLORS.redDim;
              ctx.fillText(glyph, (rx + 0.5) * cw, pyCenter);
            }
            continue;
          }

          let char = "█";
          let color: string = COLORS.white;

          if (baseHit) {
            if (intensity > 0.16 && hash3(rx, ry, tick + 5) < intensity * 0.48) {
              char = JUNK[Math.floor(hash3(rx + 11, ry + 2, tick) * JUNK.length)];
              const pick = hash3(rx, ry + 19, tick);
              color =
                pick < 0.36 ? COLORS.cyan : pick < 0.72 ? COLORS.red : COLORS.violet;
            } else {
              color = COLORS.white;
            }
          } else if (redHit && !cyanHit) {
            char = intensity > 0.45 ? "▓" : "░";
            color = COLORS.red;
          } else if (cyanHit && !redHit) {
            char = intensity > 0.45 ? "▓" : "░";
            color = COLORS.cyan;
          } else {
            char = "▒";
            color = COLORS.muted;
          }

          ctx.fillStyle = color;
          ctx.fillText(char, (rx + 0.5) * cw, pyCenter);
        }
      }

      // Subtle CRT scan beam during high glitch
      if (intensity > 0.15) {
        const beamY = ((elapsedSec * 240) % h);
        ctx.fillStyle = `rgba(46, 230, 255, ${(intensity * 0.14).toFixed(3)})`;
        ctx.fillRect(0, beamY, w, 2);
      }
    };

    renderFrame(reduceMotion ? 1.8 : 0);

    if (!reduceMotion) {
      const loop = (now: number) => {
        if (now - lastDraw >= stepMs) {
          lastDraw = now;
          renderFrame((now - startRef.current) / 1000);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        startRef.current = performance.now();
      }}
      aria-hidden="true"
      tabIndex={-1}
      title="Replay glitch animation"
      className="relative block w-full overflow-hidden rounded-xl border border-cyan-400/20 bg-[#04070d] p-1 focus:outline-none"
    >
      <canvas
        ref={canvasRef}
        className="block h-[88px] w-full sm:h-[116px]"
      />
    </button>
  );
}
