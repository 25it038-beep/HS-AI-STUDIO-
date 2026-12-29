"use client";

import { PreviewFrame } from "@/components/previews/PreviewFrame";

const accent = "#D6B46A";

const WORKFLOW_STEPS = [
  { num: "01", label: "Understand instructions", area: "Planning", state: "done" },
  { num: "02", label: "Research requirements", area: "Planning", state: "done" },
  { num: "03", label: "Create implementation plan", area: "Planning", state: "done" },
  { num: "04", label: "Operate Linux VM", area: "Execution", state: "done" },
  { num: "05", label: "Write project files", area: "Execution", state: "done" },
  { num: "06", label: "Execute terminal commands", area: "Execution", state: "done" },
  { num: "07", label: "Build applications", area: "Execution", state: "done" },
  { num: "08", label: "Test and debug", area: "Verification", state: "active" },
  { num: "09", label: "Deliver completed project", area: "Delivery", state: "next" },
] as const;

export function NeuroCodePreview({ className = "" }: { className?: string }) {
  return (
    <PreviewFrame
      label="NEURO Code · Linux VM"
      url="neurocode-six.vercel.app"
      accent={accent}
      className={className}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050505] p-3.5 text-[#F5F4F0] sm:p-4">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-[60px]"
          style={{ background: "rgba(214,180,106,0.18)" }}
          aria-hidden="true"
        />

        <div className="relative flex h-full flex-col gap-2.5">
          {/* Workspace header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#D6B46A]/40 bg-[#D6B46A]/10 font-mono text-[9px] font-bold"
                style={{ color: accent }}
              >
                NC
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[11px] font-semibold tracking-wide text-[#F5F4F0]">
                  NEURO Code
                </p>
                <p className="truncate font-mono text-[8.5px] text-white/45">
                  /workspace/project · isolated linux vm
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded border border-[#D6B46A]/35 bg-[#D6B46A]/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[#D6B46A]">
              Autonomous
            </span>
          </div>

          {/* Two-column workspace: 9-step workflow + terminal */}
          <div className="grid min-h-0 flex-1 grid-cols-[1.1fr_1fr] gap-2.5">
            {/* Workflow panel */}
            <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-[#0c0c0f] p-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">
                  9-Step Workflow
                </span>
                <span className="font-mono text-[8px] text-[#D6B46A]">8 / 9</span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-[3px] overflow-hidden">
                {WORKFLOW_STEPS.map((s) => (
                  <div
                    key={s.num}
                    className={`flex items-center gap-1.5 rounded px-1.5 py-[2px] text-[8.5px] ${
                      s.state === "active"
                        ? "border border-[#D6B46A]/35 bg-[#D6B46A]/10 text-[#F5F4F0]"
                        : s.state === "done"
                        ? "text-white/70"
                        : "text-white/35"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        background:
                          s.state === "active"
                            ? accent
                            : s.state === "done"
                            ? "#34d399"
                            : "rgba(255,255,255,0.2)",
                      }}
                    />
                    <span className="font-mono text-[7.5px] text-white/40">{s.num}</span>
                    <span className="truncate">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Code + Verification terminal */}
            <div className="flex min-h-0 flex-col gap-2">
              <div className="rounded-lg border border-white/10 bg-[#0c0c0f] p-2 font-mono text-[8px] leading-[1.45]">
                <div className="mb-1 flex items-center justify-between border-b border-white/8 pb-1 text-[7.5px] text-white/45">
                  <span>agent.config.ts</span>
                  <span style={{ color: accent }}>TS</span>
                </div>
                <p className="text-white/60">
                  <span className="text-[#D6B46A]">const</span> vm ={" "}
                  <span className="text-[#D6B46A]">await</span> createWorkspace(
                </p>
                <p className="pl-2 text-white/55">
                  {"{ os: "}
                  <span className="text-emerald-300">&quot;linux&quot;</span>
                  {", isolated: "}
                  <span className="text-amber-200">true</span>
                  {" }"}
                </p>
                <p className="text-white/60">);</p>
              </div>

              <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-white/10 bg-[#08080a] p-2 font-mono text-[8px] leading-[1.5]">
                <div className="mb-1 flex items-center justify-between border-b border-white/8 pb-1 text-[7.5px] text-white/45">
                  <span>verify.sh</span>
                  <span className="text-emerald-400">● ready</span>
                </div>
                <p className="truncate text-white/60">1. Checking TypeScript types...</p>
                <p className="truncate text-white/60">2. Running unit tests...</p>
                <p className="truncate text-white/45">$ tsx --test src/**/*.test.ts</p>
                <p className="truncate text-white/60">3. Compiling production bundle...</p>
                <p className="mt-auto truncate font-semibold text-[#D6B46A]">
                  ✓ Verification complete. Ready to deliver.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}
