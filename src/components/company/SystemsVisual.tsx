"use client";

import { motion, useReducedMotion } from "framer-motion";

interface NodeSpec {
  id: string;
  x: number;
  y: number;
  label: string;
  sublabel: string;
  column: "problem" | "system" | "solution";
}

const NODES: NodeSpec[] = [
  { id: "p1", x: 18, y: 22, label: "Workflow Friction", sublabel: "Manual bottlenecks", column: "problem" },
  { id: "p2", x: 18, y: 50, label: "Privacy Boundaries", sublabel: "Sensitive local data", column: "problem" },
  { id: "p3", x: 18, y: 78, label: "Access Constraints", sublabel: "Hardware & setup", column: "problem" },
  { id: "s1", x: 50, y: 34, label: "Research & Models", sublabel: "Evaluation & routing", column: "system" },
  { id: "s2", x: 50, y: 66, label: "Systems Engineering", sublabel: "Desktop · CLI · Web", column: "system" },
  { id: "o1", x: 82, y: 26, label: "Intelligent Tools", sublabel: "Local & hybrid AI", column: "solution" },
  { id: "o2", x: 82, y: 52, label: "Guided Automation", sublabel: "Approval-first agents", column: "solution" },
  { id: "o3", x: 82, y: 78, label: "Practical Impact", sublabel: "Shipped software", column: "solution" },
];

const EDGES: Array<{ from: string; to: string; accent: "blue" | "violet" }> = [
  { from: "p1", to: "s1", accent: "blue" },
  { from: "p1", to: "s2", accent: "violet" },
  { from: "p2", to: "s1", accent: "blue" },
  { from: "p2", to: "s2", accent: "blue" },
  { from: "p3", to: "s2", accent: "violet" },
  { from: "s1", to: "o1", accent: "blue" },
  { from: "s1", to: "o2", accent: "violet" },
  { from: "s2", to: "o2", accent: "blue" },
  { from: "s2", to: "o3", accent: "violet" },
];

const NODE_BY_ID = new Map(NODES.map((n) => [n.id, n]));

function curvePath(a: NodeSpec, b: NodeSpec): string {
  const x1 = (a.x / 100) * 640;
  const y1 = (a.y / 100) * 380;
  const x2 = (b.x / 100) * 640;
  const y2 = (b.y / 100) * 380;
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

export function SystemsVisual() {
  const reduce = useReducedMotion();

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080a0f] shadow-[0_32px_90px_-32px_rgba(0,0,0,0.85)]"
      aria-label="Diagram showing how HS AI Solutions connects real-world problems through engineering systems to practical solutions"
    >
      <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_85%_85%_at_50%_50%,black,transparent)]" />
      <div
        className="pointer-events-none absolute -top-24 left-1/4 h-64 w-64 rounded-full bg-blue-500/12 blur-[90px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-violet-500/12 blur-[90px]"
        aria-hidden="true"
      />

      {/* Column headers */}
      <div className="relative flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5 text-[11px] font-mono uppercase tracking-[0.18em] text-white/45 sm:px-7">
        <span>01 · Challenges</span>
        <span>02 · Systems</span>
        <span>03 · Solutions</span>
      </div>

      {/* SVG flow canvas */}
      <div className="relative aspect-[16/10] w-full sm:aspect-[16/9.5]">
        <svg
          viewBox="0 0 640 380"
          className="h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="hs-flow-blue" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(59,130,246,0.18)" />
              <stop offset="50%" stopColor="rgba(96,165,250,0.75)" />
              <stop offset="100%" stopColor="rgba(59,130,246,0.2)" />
            </linearGradient>
            <linearGradient id="hs-flow-violet" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(139,92,246,0.16)" />
              <stop offset="50%" stopColor="rgba(167,139,250,0.7)" />
              <stop offset="100%" stopColor="rgba(139,92,246,0.18)" />
            </linearGradient>
          </defs>

          {/* subtle vertical column guides */}
          <line x1="115" y1="24" x2="115" y2="356" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" />
          <line x1="320" y1="24" x2="320" y2="356" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 5" />
          <line x1="525" y1="24" x2="525" y2="356" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" />

          {/* Edges */}
          {EDGES.map((edge, index) => {
            const from = NODE_BY_ID.get(edge.from);
            const to = NODE_BY_ID.get(edge.to);
            if (!from || !to) return null;
            const d = curvePath(from, to);
            const stroke = edge.accent === "blue" ? "url(#hs-flow-blue)" : "url(#hs-flow-violet)";

            return (
              <g key={`${edge.from}-${edge.to}`}>
                <path d={d} stroke="rgba(255,255,255,0.07)" strokeWidth="1.2" />
                {!reduce ? (
                  <motion.path
                    d={d}
                    stroke={stroke}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeDasharray="18 160"
                    initial={{ strokeDashoffset: 178, opacity: 0.35 }}
                    animate={{ strokeDashoffset: -178, opacity: [0.25, 0.95, 0.25] }}
                    transition={{
                      duration: 3.6 + (index % 3) * 0.65,
                      repeat: Infinity,
                      ease: "linear",
                      delay: index * 0.32,
                    }}
                  />
                ) : (
                  <path d={d} stroke={stroke} strokeWidth="1.2" opacity="0.55" />
                )}
              </g>
            );
          })}

          {/* Center subtle halo */}
          <circle cx="320" cy="190" r="88" stroke="rgba(96,165,250,0.08)" strokeWidth="1" />
          <circle cx="320" cy="190" r="132" stroke="rgba(139,92,246,0.05)" strokeWidth="1" />
        </svg>

        {/* HTML Nodes layered cleanly over SVG */}
        {NODES.map((node, index) => {
          const isSystem = node.column === "system";
          const isSolution = node.column === "solution";
          return (
            <motion.div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.55,
                delay: 0.1 + index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div
                className={`min-w-[116px] rounded-xl border px-3 py-2 backdrop-blur-sm sm:min-w-[156px] sm:px-3.5 sm:py-2.5 ${
                  isSystem
                    ? "border-blue-400/30 bg-[#0d1220]/95 shadow-[0_0_28px_-12px_rgba(59,130,246,0.45)]"
                    : isSolution
                    ? "border-violet-400/22 bg-[#0e1018]/95"
                    : "border-white/12 bg-[#0b0d13]/95"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isSystem
                        ? "bg-blue-400"
                        : isSolution
                        ? "bg-violet-400"
                        : "bg-white/45"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap font-display text-[11px] font-medium tracking-tight text-white sm:text-[12.5px]">
                    {node.label}
                  </span>
                </div>
                <p className="mt-0.5 hidden pl-3.5 text-[10.5px] text-white/50 sm:block">
                  {node.sublabel}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom caption line */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-white/[0.015] px-5 py-3 text-[11.5px] text-white/50 sm:px-7">
        <span>Problem-first engineering architecture</span>
        <span className="font-mono text-[11px] text-white/40">
          Desktop · CLI · Web · Local AI
        </span>
      </div>
    </div>
  );
}
