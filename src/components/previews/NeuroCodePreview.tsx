"use client";

import { PreviewFrame } from "@/components/previews/PreviewFrame";

const accent = "#D6B46A";

export function NeuroCodePreview({ className = "" }: { className?: string }) {
  return (
    <PreviewFrame
      label="NEURO Code · Theia + Monaco IDE"
      url="neurocode-six.vercel.app"
      accent={accent}
      className={className}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050505] text-[#F5F4F0]">
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-[55px]"
          style={{ background: "rgba(214,180,106,0.16)" }}
          aria-hidden="true"
        />

        <div className="relative flex h-full flex-col">
          {/* IDE top bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0b0b0e] px-3 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border border-[#D6B46A]/45 bg-[#D6B46A]/15 font-mono text-[8px] font-bold"
                style={{ color: accent }}
              >
                NC
              </span>
              <span className="truncate font-display text-[10.5px] font-semibold tracking-wide">
                NEURO Code
              </span>
              <span className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[7.5px] text-white/50 sm:inline">
                Eclipse Theia · Monaco
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="rounded border border-[#D6B46A]/35 bg-[#D6B46A]/10 px-1.5 py-0.5 font-mono text-[7.5px] text-[#D6B46A]">
                Lightning 30B
              </span>
              <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[7.5px] text-emerald-300">
                ▶ Run
              </span>
            </div>
          </div>

          {/* Main IDE Workbench */}
          <div className="grid min-h-0 flex-1 grid-cols-[0.6fr_1.45fr_0.95fr]">
            {/* File Explorer */}
            <div className="hidden flex-col border-r border-white/8 bg-[#09090c] p-2 font-mono text-[7.5px] text-white/50 sm:flex">
              <p className="mb-1.5 text-[7px] uppercase tracking-[0.14em] text-white/35">
                Explorer
              </p>
              <p className="truncate text-white/75">▾ src/</p>
              <p className="truncate rounded bg-[#D6B46A]/12 px-1 py-0.5 text-[#D6B46A]">
                &nbsp;&nbsp;deploy.ts
              </p>
              <p className="truncate py-0.5">&nbsp;&nbsp;agent.ts</p>
              <p className="truncate py-0.5">&nbsp;&nbsp;api.ts</p>
              <p className="mt-1 truncate text-white/35">⊘ .env (ignored)</p>
              <p className="mt-auto truncate text-[7px] text-emerald-400/80">
                Open VSX · Ready
              </p>
            </div>

            {/* Editor + Terminal */}
            <div className="col-span-2 flex min-h-0 flex-col border-r border-white/8 sm:col-span-1">
              {/* Editor Tab */}
              <div className="flex items-center justify-between border-b border-white/8 bg-[#0d0d11] px-2.5 py-1 font-mono text-[7.5px]">
                <span className="text-[#F5F4F0]">deploy.ts</span>
                <span className="text-[7px] text-[#D6B46A]">Ctrl+I Diff</span>
              </div>
              {/* Code with Ghost-Text */}
              <div className="flex-1 space-y-[3px] overflow-hidden bg-[#060608] px-2.5 py-2 font-mono text-[8px] leading-[1.45]">
                <p className="truncate text-white/65">
                  <span className="mr-2 text-white/25">1</span>
                  <span className="text-[#D6B46A]">export async function</span> ship(target) {"{"}
                </p>
                <p className="truncate text-white/65">
                  <span className="mr-2 text-white/25">2</span>
                  &nbsp;&nbsp;<span className="text-sky-300">const</span> res ={" "}
                  <span className="text-[#D6B46A]">await</span> neuro.deploy(target);
                </p>
                <p className="truncate bg-emerald-500/10 text-emerald-300">
                  <span className="mr-2 text-emerald-400/50">3</span>
                  +&nbsp;if (!res.ok) throw new Error(res.error);
                </p>
                <p className="truncate text-white/35 italic">
                  <span className="mr-2 not-italic text-white/20">4</span>
                  &nbsp;&nbsp;return res.previewUrl;{" "}
                  <span className="not-italic rounded border border-white/15 px-1 text-[6.5px] text-white/45">
                    Tab
                  </span>
                </p>
                <p className="truncate text-white/65">
                  <span className="mr-2 text-white/25">5</span>
                  {"}"}
                </p>
              </div>
              {/* Interactive Terminal */}
              <div className="border-t border-white/8 bg-[#08080b] px-2.5 py-1.5 font-mono text-[7.5px] leading-[1.4]">
                <div className="flex items-center justify-between text-white/35">
                  <span>TERMINAL · node-pty</span>
                  <span className="text-emerald-400">GitHub · Vercel</span>
                </div>
                <p className="truncate text-white/70">
                  <span className="text-[#D6B46A]">$</span> neuro deploy --vercel --render
                </p>
                <p className="truncate text-emerald-300/90">
                  ✓ Preview live · Tokens: 10M Free tier
                </p>
              </div>
            </div>

            {/* NEURO Chat / Agent Panel */}
            <div className="flex min-h-0 flex-col bg-[#0a0a0d] p-2">
              <div className="mb-1.5 flex items-center justify-between border-b border-white/8 pb-1 font-mono text-[7.5px]">
                <span className="font-semibold text-[#D6B46A]">NEURO Chat</span>
                <span className="text-white/35">Ctrl+Shift+I</span>
              </div>
              <div className="flex flex-1 flex-col gap-1.5 overflow-hidden text-[7.5px]">
                <div className="rounded border border-white/8 bg-white/[0.03] p-1.5 text-white/70">
                  <span className="font-mono text-[#D6B46A]">/fix</span> Add error guard before returning deploy URL
                </div>
                <div className="rounded border border-[#D6B46A]/25 bg-[#D6B46A]/8 p-1.5 text-white/80 leading-[1.35]">
                  Side-by-side diff ready. Explicit Accept / Reject required.
                </div>
                <div className="mt-auto flex flex-wrap gap-1 font-mono text-[6.5px] text-white/45">
                  <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1 py-0.5 text-emerald-300">
                    Accept
                  </span>
                  <span className="rounded border border-white/10 px-1 py-0.5">
                    Reject
                  </span>
                  <span className="rounded border border-white/10 px-1 py-0.5">
                    Agent Ctrl+Alt+N
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}
