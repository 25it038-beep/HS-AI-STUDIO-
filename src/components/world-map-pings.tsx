"use client";

import { useEffect, useRef, useState } from "react";

const ASCII_SCRIPT_SRC = "https://www.ascii-magic.com/ascii/ascii.js";
const MAP_COLS = 100;
const CHAR_WIDTH_RATIO = 0.62;
const MIN_FONT_PX = 4;
const MAX_FONT_PX = 14;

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

export function WorldMapPings() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [fontSize, setFontSize] = useState(11);

  useEffect(() => {
    loadAsciiMagicScript();
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateSize = (width: number) => {
      if (width <= 0) return;
      const available = Math.max(200, width - 24);
      const next = Math.floor(available / (MAP_COLS * CHAR_WIDTH_RATIO));
      const clamped = Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, next));
      setFontSize((prev) => (prev === clamped ? prev : clamped));
    };

    updateSize(el.clientWidth);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) updateSize(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mt-12 border-t border-white/[0.08] pt-10">
      <div
        ref={containerRef}
        className="relative flex min-h-[160px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060a12] px-3 py-6 sm:min-h-[280px]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse 65% 55% at 50% 50%, rgba(56,189,248,0.14), rgba(16,185,129,0.05) 55%, transparent 80%)",
          }}
          aria-hidden="true"
        />
        <div className="relative flex w-full items-center justify-center overflow-x-auto">
          {mounted ? (
            <ascii-art
              piece="world-map-pings"
              size={fontSize}
              aria-label="Animated world map with pulsing city pings"
              className="block leading-none text-sky-300/90 select-none"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
