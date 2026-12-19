"use client";

import React, { useMemo } from "react";

interface MiniMapProps {
  points: [number, number][];
  racers: { x: number; z: number; isPlayer: boolean; color: string }[];
}

export function MiniMap({ points, racers }: MiniMapProps) {
  const mapped = useMemo(() => {
    if (points.length < 2) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [x, z] of points) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const pad = 16;
    const spanX = Math.max(10, maxX - minX);
    const spanZ = Math.max(10, maxZ - minZ);
    const scale = Math.min((120 - pad * 2) / spanX, (120 - pad * 2) / spanZ);
    const offX = (120 - spanX * scale) * 0.5;
    const offZ = (120 - spanZ * scale) * 0.5;

    const toSvg = (x: number, z: number): [number, number] => [
      offX + (x - minX) * scale,
      120 - (offZ + (z - minZ) * scale),
    ];

    const d = points
      .map(([x, z], i) => {
        const [sx, sy] = toSvg(x, z);
        return `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)}`;
      })
      .join(" ") + " Z";

    return { d, toSvg };
  }, [points]);

  if (!mapped) return null;

  return (
    <div className="rounded-xl border border-white/12 bg-[#070a12]/88 p-2 shadow-xl">
      <svg viewBox="0 0 120 120" className="h-28 w-28 sm:h-32 sm:w-32" aria-label="Track minimap">
        <path
          d={mapped.d}
          fill="none"
          stroke="rgba(148,163,184,0.38)"
          strokeWidth={6}
          strokeLinejoin="round"
        />
        <path
          d={mapped.d}
          fill="none"
          stroke="rgba(226,232,240,0.85)"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {racers.map((r, i) => {
          const [sx, sy] = mapped.toSvg(r.x, r.z);
          return (
            <circle
              key={`${r.isPlayer ? "p" : "a"}_${i}`}
              cx={sx}
              cy={sy}
              r={r.isPlayer ? 4.5 : 3.2}
              fill={r.isPlayer ? "#06b6d4" : r.color}
              stroke="#070a12"
              strokeWidth={1.2}
            />
          );
        })}
      </svg>
    </div>
  );
}
