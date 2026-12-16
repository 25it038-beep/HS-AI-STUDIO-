"use client";

import { useEffect, useRef } from "react";
import { MinimapSnapshot } from "../engine/GameEngine";

interface MinimapProps {
  snapshot: MinimapSnapshot | null;
}

export function Minimap({ snapshot }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshot) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { maze, playerGridX, playerGridZ, playerYaw, drones } = snapshot;
    const size = canvas.width;
    const cellPx = size / maze.width;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "rgba(4, 8, 18, 0.92)";
    ctx.fillRect(0, 0, size, size);

    // Draw maze cells
    for (let z = 0; z < maze.height; z++) {
      for (let x = 0; x < maze.width; x++) {
        const cell = maze.grid[z][x];
        if (cell === 1) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
          ctx.fillRect(x * cellPx, z * cellPx, cellPx + 0.4, cellPx + 0.4);
        } else if (cell === 2) {
          const door = maze.doors.find((d) => d.gx === x && d.gz === z);
          ctx.fillStyle = door?.unlocked
            ? "rgba(16, 185, 129, 0.5)"
            : "rgba(244, 63, 94, 0.85)";
          ctx.fillRect(x * cellPx, z * cellPx, cellPx, cellPx);
        } else if (cell === 3) {
          const hp = maze.hiddenPassages.find((h) => h.gx === x && h.gz === z);
          ctx.fillStyle = hp?.discovered
            ? "rgba(168, 85, 247, 0.2)"
            : "rgba(139, 92, 246, 0.48)";
          ctx.fillRect(x * cellPx, z * cellPx, cellPx, cellPx);
        }
      }
    }

    // Energy stations (emerald squares)
    for (const st of maze.stations) {
      ctx.fillStyle = st.cooldown <= 0 ? "#10b981" : "#64748b";
      ctx.fillRect(
        (st.gx + 0.2) * cellPx,
        (st.gz + 0.2) * cellPx,
        cellPx * 0.6,
        cellPx * 0.6
      );
    }

    // Collectibles
    for (const col of maze.collectibles) {
      if (col.collected) continue;
      ctx.fillStyle = col.type === "key" ? "#fbbf24" : "#22d3ee";
      ctx.beginPath();
      ctx.arc(
        (col.gx + 0.5) * cellPx,
        (col.gz + 0.5) * cellPx,
        Math.max(2.2, cellPx * 0.26),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Exit Portal (cyan-violet ring)
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(
      (maze.exit.x + 0.5) * cellPx,
      (maze.exit.z + 0.5) * cellPx,
      Math.max(3.5, cellPx * 0.42),
      0,
      Math.PI * 2
    );
    ctx.stroke();

    // Active Drones
    for (const d of drones) {
      ctx.fillStyle = d.chasing ? "#ff2a55" : "#fb7185";
      ctx.beginPath();
      ctx.arc(
        (d.x + 0.5) * cellPx,
        (d.z + 0.5) * cellPx,
        Math.max(2.5, cellPx * 0.28),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Player Marker & Direction Cone
    const px = (playerGridX + 0.5) * cellPx;
    const pz = (playerGridZ + 0.5) * cellPx;
    const lookX = -Math.sin(playerYaw);
    const lookZ = -Math.cos(playerYaw);

    ctx.fillStyle = "rgba(34, 211, 238, 0.25)";
    ctx.beginPath();
    ctx.moveTo(px, pz);
    const angle = Math.atan2(lookZ, lookX);
    ctx.arc(px, pz, cellPx * 2.1, angle - 0.45, angle + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px, pz, Math.max(2.8, cellPx * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }, [snapshot]);

  return (
    <div className="neuro-glass rounded-xl p-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-cyan-300/80">
        <span>Tactical Grid</span>
        <span className="text-white/50">LIVE</span>
      </div>
      <canvas
        ref={canvasRef}
        width={156}
        height={156}
        className="block rounded-lg border border-cyan-500/20"
      />
      <div className="mt-1.5 flex items-center justify-between text-[9px] font-mono text-white/55">
        <span className="text-cyan-300">● Core</span>
        <span className="text-amber-300">● Key</span>
        <span className="text-rose-400">● Drone</span>
      </div>
    </div>
  );
}
