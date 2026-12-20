"use client";

import { useEffect, useRef, useState } from "react";

const ASCII_SCRIPT_SRC = "https://www.ascii-magic.com/ascii/ascii.js";
const CUBE_COLS = 64;
const CHAR_WIDTH_RATIO = 0.62;
const MIN_FONT_PX = 5;
const MAX_FONT_PX = 12;

function loadAsciiMagicScript() {
  if (typeof document === "undefined") return;
  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${ASCII_SCRIPT_SRC}"]`,
  );
  if (existing) return;

  const script = document.createElement("script");
  script.type = "module";
  script.src = ASCII_SCRIPT_SRC;
  script.crossOrigin = "anonymous";
  script.async = true;
  document.head.appendChild(script);
}

function computeFontSize(width: number): number {
  const available = Math.max(200, width - 24);
  const next = Math.floor(available / (CUBE_COLS * CHAR_WIDTH_RATIO));
  return Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, next));
}

export function PuzzleCubeTurns() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState<number | null>(null);

  useEffect(() => {
    loadAsciiMagicScript();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = (width: number) => {
      if (width <= 0) return;
      const clamped = computeFontSize(width);
      setFontSize((prev) => (prev === clamped ? prev : clamped));
    };

    updateSize(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) updateSize(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="mt-12 border-t border-white/[0.08] pt-10"
      data-piece="puzzle-cube-turns"
    >
      <div
        ref={containerRef}
        className="relative flex min-h-[200px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060a12] px-3 py-6 sm:min-h-[360px]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse 55% 55% at 50% 50%, rgba(56,189,248,0.12), rgba(16,185,129,0.05) 55%, transparent 80%)",
          }}
          aria-hidden="true"
        />
        <div className="relative flex w-full items-center justify-center overflow-x-auto">
          {fontSize !== null ? (
            <ascii-art
              key="puzzle-cube-turns"
              piece="puzzle-cube-turns"
              size={fontSize}
              aria-label="Animated puzzle cube turning its layers"
              className="block leading-none select-none"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
