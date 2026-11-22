"use client";

import React, { useEffect, useRef, useState } from "react";

interface ParticleCloakProps {
  videoSrc?: string;
  headline?: string;
  caption?: string;
  className?: string;
}

export function ParticleCloak({
  videoSrc = "/videos/hero-terrain.mp4",
  headline = "INTELLIGENCE UNVEILED",
  caption = "KIRIN 659 BIG-CLUSTER // ZERO-PORT GATEWAY // CLOTH DISPERSION",
  className = "",
}: ParticleCloakProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [particleCount, setParticleCount] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let particles: Array<{
      hx: number;
      hy: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    }> = [];
    let rafId = 0;

    let pointerEntered = false;
    let isTouch = false;
    let rawPointerX = 0;
    let rawPointerY = 0;
    let easedX = 0;
    let easedY = 0;
    const startTime = performance.now();

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      w = rect.width || window.innerWidth;
      h = rect.height || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!pointerEntered) {
        easedX = w * 0.5;
        easedY = h * 0.5;
        rawPointerX = w * 0.5;
        rawPointerY = h * 0.5;
      }

      initParticles();
    }

    function initParticles() {
      const step = Math.max(9, Math.min(w, h) / 22);
      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;

      const offsetX = (w - (cols - 1) * step) * 0.5;
      const offsetY = (h - (rows - 1) * step) * 0.5;

      particles = [];

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const px = offsetX + c * step;
          const py = offsetY + r * step;
          particles.push({
            hx: px,
            hy: py,
            x: px,
            y: py,
            vx: 0,
            vy: 0,
            r: 1.0 + Math.random() * 1.6, // 1 to 2.6px
          });
        }
      }

      setParticleCount(particles.length);
    }

    function step(now: number) {
      if (!ctx) return;
      const elapsed = (now - startTime) * 0.001;

      // Lissajous curve
      const lissX = w * 0.5 + Math.sin(elapsed * 0.65) * (w * 0.28);
      const lissY = h * 0.5 + Math.sin(elapsed * 0.95 + 0.78) * (h * 0.22);

      let targetX: number, targetY: number;
      if (isTouch) {
        const anchorX = rawPointerX || w * 0.5;
        const anchorY = rawPointerY || h * 0.5;
        const driftRadiusX = Math.min(w * 0.22, 100);
        const driftRadiusY = Math.min(h * 0.18, 80);
        targetX = anchorX + Math.sin(elapsed * 0.65) * driftRadiusX;
        targetY = anchorY + Math.sin(elapsed * 0.95 + 0.78) * driftRadiusY;
      } else if (!pointerEntered) {
        targetX = lissX;
        targetY = lissY;
      } else {
        targetX = rawPointerX;
        targetY = rawPointerY;
      }

      // Lerp at 0.16
      easedX += (targetX - easedX) * 0.16;
      easedY += (targetY - easedY) * 0.16;

      const minDim = Math.min(w, h);
      const R = 0.34 * minDim;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const dx = p.x - easedX;
        const dy = p.y - easedY;
        const d = Math.hypot(dx, dy);

        if (d < R) {
          const f = Math.pow(1 - d / R, 2) * 3.4;
          let nx = 0;
          let ny = -1;
          if (d > 0.0001) {
            nx = dx / d;
            ny = dy / d;
          } else {
            const ang = Math.random() * Math.PI * 2;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
          }
          p.vx += nx * f;
          p.vy += ny * f;
        }

        // Home spring
        p.vx += (p.hx - p.x) * 0.024;
        p.vy += (p.hy - p.y) * 0.024;

        // Damp
        p.vx *= 0.86;
        p.vy *= 0.86;

        // Integrate
        p.x += p.vx;
        p.y += p.vy;

        // Fade by displacement
        const distHome = Math.hypot(p.x - p.hx, p.y - p.hy);
        const alpha = Math.max(0, 0.72 - distHome / 70);

        if (alpha > 0.003) {
          ctx.fillStyle = `rgba(224, 238, 255, ${alpha.toFixed(4)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(step);
    }

    function onPointerMove(e: PointerEvent) {
      if (!canvas) return;
      if (e.pointerType === "touch") isTouch = true;
      pointerEntered = true;
      const rect = canvas.getBoundingClientRect();
      rawPointerX = e.clientX - rect.left;
      rawPointerY = e.clientY - rect.top;
    }

    function onPointerEnter(e: PointerEvent) {
      if (!canvas) return;
      pointerEntered = true;
      const rect = canvas.getBoundingClientRect();
      rawPointerX = e.clientX - rect.left;
      rawPointerY = e.clientY - rect.top;
    }

    function onPointerLeave() {
      pointerEntered = false;
    }

    function onTouchStart(e: TouchEvent) {
      if (!canvas) return;
      isTouch = true;
      pointerEntered = true;
      if (e.touches && e.touches[0]) {
        const rect = canvas.getBoundingClientRect();
        rawPointerX = e.touches[0].clientX - rect.left;
        rawPointerY = e.touches[0].clientY - rect.top;
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (!canvas) return;
      isTouch = true;
      pointerEntered = true;
      if (e.touches && e.touches[0]) {
        const rect = canvas.getBoundingClientRect();
        rawPointerX = e.touches[0].clientX - rect.left;
        rawPointerY = e.touches[0].clientY - rect.top;
      }
    }

    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerenter", onPointerEnter, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: true });

    resize();
    rafId = requestAnimationFrame(step);

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerenter", onPointerEnter);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className={`relative w-full h-full min-h-[500px] overflow-hidden bg-[#04060a] ${className}`}>
      {/* ─── Underneath: Background Video & Typography Plate ─── */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none z-[1] overflow-hidden">
        {/* Video Backdrop */}
        <div className="absolute inset-0 w-full h-full overflow-hidden">
          <video
            ref={videoRef}
            src={videoSrc}
            autoPlay
            muted={isMuted}
            loop
            playsInline
            aria-hidden="true"
            className="w-full h-full object-cover filter brightness-[0.78] saturate-[1.4] contrast-[1.15]"
          />
          {/* Vignette Overlay */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, transparent 35%, rgba(4, 6, 10, 0.72) 85%), linear-gradient(to top, rgba(4, 6, 10, 0.85) 0%, transparent 25%, transparent 75%, rgba(4, 6, 10, 0.85) 100%)",
            }}
          />
        </div>

        {/* Revealed Plate Content */}
        <div className="relative z-[3] flex flex-col items-center justify-center text-center px-8 max-w-5xl -translate-y-[2%]">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 mb-6 rounded-full bg-slate-900/65 border border-cyan-400/30 backdrop-blur-md shadow-[0_0_25px_rgba(56,189,248,0.15)]">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#38bdf8] animate-pulse" />
            <span className="font-mono text-xs tracking-[0.22em] uppercase text-slate-200 font-semibold">
              HS AI Solutions &bull; Embedded Edge
            </span>
          </div>

          <h1
            className="text-[clamp(2.4rem,7vw,5.8rem)] font-black tracking-tight leading-none text-center mb-5"
            style={{
              background:
                "linear-gradient(135deg, #ffffff 0%, #38bdf8 35%, #818cf8 65%, #c084fc 85%, #f472b6 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 0 45px rgba(56, 189, 248, 0.25))",
            }}
          >
            {headline}
          </h1>

          <p className="font-mono text-[clamp(0.72rem,1.4vw,0.88rem)] font-medium tracking-[0.24em] uppercase text-slate-300/80 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
            {caption}
          </p>
        </div>
      </div>

      {/* ─── The Cloak: Canvas Over Normal DOM ─── */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-10 cursor-crosshair touch-none"
      />

      {/* HUD Info Chip */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-full bg-slate-950/75 border border-white/10 backdrop-blur-xl shadow-2xl text-xs font-mono text-slate-300">
        <span>PARTICLES: <strong className="text-cyan-400">{particleCount.toLocaleString()}</strong></span>
        <span className="text-white/20">&bull;</span>
        <button
          onClick={() => {
            if (videoRef.current) {
              videoRef.current.muted = !videoRef.current.muted;
              setIsMuted(videoRef.current.muted);
            }
          }}
          className="hover:text-cyan-400 transition-colors pointer-events-auto"
        >
          {isMuted ? "🔇 Unmute" : "🔊 Mute"}
        </button>
      </div>
    </div>
  );
}
