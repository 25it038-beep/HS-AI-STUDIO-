"use client";

import { useEffect, useRef } from "react";
import { createRealisticCubeScene } from "@/components/puzzle-cube/createRealisticCubeScene";

export function PuzzleCubeTurns() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    return createRealisticCubeScene(el);
  }, []);

  return (
    <div
      className="mt-12 border-t border-white/[0.08] pt-10"
      data-piece="realistic-puzzle-cube"
    >
      <div className="relative h-[320px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060a12] sm:h-[420px]">
        <div
          ref={mountRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />
      </div>
    </div>
  );
}
