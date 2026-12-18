"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PreviewFrame } from "@/components/previews/PreviewFrame";

const accent = "#38bdf8";

type NotchTab = "reasoning" | "voice" | "automation" | "widgets";

export function NeuroPreview({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const [activeTab, setActiveTab] = useState<NotchTab>("reasoning");
  const [approvalMode, setApprovalMode] = useState<"ask" | "confirm" | "continuous">("ask");
  const [notchExpanded, setNotchExpanded] = useState(true);

  return (
    <PreviewFrame
      label="NEURO v2.0.0 · Floating Desktop Notch & Automation Workspace (Interactive UI Preview)"
      accent={accent}
      className={className}
    >
      <div
        className="relative aspect-[16/10] overflow-hidden bg-[#07090d] p-3 text-xs text-zinc-200 sm:p-5"
        onMouseEnter={() => setNotchExpanded(true)}
      >
        {/* Subtle studio lighting */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-52 w-[28rem] -translate-x-1/2 rounded-full blur-[95px] opacity-25"
          style={{ background: "radial-gradient(circle, #e2e8f0 0%, #38bdf8 55%, transparent 100%)" }}
        />
        <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-20" />

        {/* Simulated Windows Desktop Backdrop Chrome */}
        <div className="relative flex h-full flex-col justify-between">
          {/* Top-Anchored Floating Notch */}
          <div className="mx-auto w-full max-w-[540px]">
            {/* Notch Pill Header */}
            <div className="flex items-center justify-between gap-2 rounded-t-2xl border border-white/15 bg-[#0d1017]/95 px-3.5 py-2 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white text-[9px] font-bold tracking-tight text-black">
                  N
                </span>
                <span className="font-display text-xs font-semibold tracking-wide text-white truncate">
                  NEURO v2.0.0
                </span>
                <span className="hidden sm:inline text-[10px] font-mono text-white/45 truncate">
                  · NVIDIA NIM · qwen/qwen4-35b-a3b
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden md:inline font-mono text-[9.5px] text-white/45">
                  Ctrl+Alt+N
                </span>
                <button
                  type="button"
                  onClick={() => setNotchExpanded((v) => !v)}
                  className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/80 transition-colors hover:bg-white/10"
                >
                  {notchExpanded ? "Collapse" : "Expand"}
                </button>
              </div>
            </div>

            {/* Expanded Floating Notch Workspace */}
            {notchExpanded && (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="rounded-b-2xl border-x border-b border-white/12 bg-[#0b0e14]/95 p-3 sm:p-4 backdrop-blur-xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)]"
              >
                {/* Interactive Mode Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-black/50 p-1">
                    {(
                      [
                        { id: "reasoning", label: "AI Reasoning" },
                        { id: "voice", label: "Voice (STT/TTS)" },
                        { id: "automation", label: "CUA & Browser" },
                        { id: "widgets", label: "Live Widgets" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`rounded-md px-2.5 py-1 text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                          activeTab === tab.id
                            ? "bg-white text-black font-semibold"
                            : "text-white/60 hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[9.5px] text-sky-300/80 hidden sm:inline">
                    DPAPI Encrypted Vault
                  </span>
                </div>

                {/* Tab Content */}
                <div className="mt-3 min-h-[155px] sm:min-h-[175px]">
                  {activeTab === "reasoning" && (
                    <div className="space-y-2.5">
                      <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/90">
                        <span className="font-mono text-[10px] text-white/45 mr-2">Prompt:</span>
                        Research quarterly AI benchmarks, compile slides via Office agent, and verify links in Edge.
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-sky-300">Execution Plan</p>
                          <ul className="mt-1.5 space-y-1 text-white/75">
                            <li>1. Interpret objective via NVIDIA NIM</li>
                            <li>2. Launch Playwright (Edge / Chrome)</li>
                            <li>3. Build PowerPoint deck via Office agent</li>
                            <li>4. Verify output &amp; present summary</li>
                          </ul>
                        </div>
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-white/50">Provider Routing</p>
                          <div className="mt-1.5 space-y-1 font-mono text-[10px] text-white/80">
                            <p>Primary: NVIDIA NIM (qwen4-35b-a3b)</p>
                            <p className="text-white/55">Fallback: OpenAI · OpenRouter · DeepSeek</p>
                            <p className="text-emerald-300/90">Offline Mode: llama-server.exe GGUF</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "voice" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                        <div>
                          <p className="font-semibold text-white text-[11px]">On-Device Voice Pipeline</p>
                          <p className="text-[10px] text-white/55">
                            Wake-word &ldquo;neuro&rdquo; · Voice Activity Detection (VAD) · Barge-in ready
                          </p>
                        </div>
                        <span className="font-mono text-[10px] text-sky-300">Ctrl+Alt+V</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-white/50">Speech-to-Text Worker</p>
                          <p className="mt-1 font-semibold text-white">Local Whisper STT</p>
                          <p className="mt-1 text-white/60 text-[10px]">
                            Runs locally in background worker with zero audio upload.
                          </p>
                        </div>
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-white/50">Text-to-Speech Worker</p>
                          <p className="mt-1 font-semibold text-white">Kokoro Neural TTS</p>
                          <p className="mt-1 text-white/60 text-[10px]">
                            Natural speech synthesis with instant barge-in interruption.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "automation" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                        <span className="text-[11px] font-medium text-white">
                          Tool Approval Mode
                        </span>
                        <div className="flex items-center gap-1 rounded-md bg-black/60 p-0.5 font-mono text-[9.5px]">
                          {(["ask", "confirm", "continuous"] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setApprovalMode(mode)}
                              className={`rounded px-2 py-0.5 capitalize transition-colors ${
                                approvalMode === mode
                                  ? "bg-sky-400 text-black font-semibold"
                                  : "text-white/55 hover:text-white"
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-sky-300">Desktop CUA Driver</p>
                          <p className="mt-1 text-white/75">
                            Mouse, keyboard &amp; window actions with step monitoring and Ctrl+Alt+X emergency stop.
                          </p>
                        </div>
                        <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                          <p className="font-mono text-[9.5px] text-white/60">Browser Engine</p>
                          <p className="mt-1 text-white/75">
                            Playwright automation over Microsoft Edge, Google Chrome, and Chromium runtime.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "widgets" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10.5px]">
                      <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                        <p className="font-mono text-[9px] text-white/45">System Telemetry</p>
                        <p className="mt-1 font-mono text-white font-semibold tabular-nums">
                          CPU · RAM · Battery
                        </p>
                        <p className="text-[10px] text-white/55">Live host metrics &amp; network</p>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-black/40 p-2.5">
                        <p className="font-mono text-[9px] text-white/45">Schedule &amp; Alerts</p>
                        <p className="mt-1 font-semibold text-white">.ics Calendar &amp; Mirror</p>
                        <p className="text-[10px] text-white/55">Windows notifications &amp; reminders</p>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-black/40 p-2.5 col-span-2 sm:col-span-1">
                        <p className="font-mono text-[9px] text-white/45">Specialized Agents</p>
                        <p className="mt-1 font-semibold text-white">Office · PPTX · Dev</p>
                        <p className="text-[10px] text-white/55">Kaggle, Quiz &amp; Media controls</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Notch Status Strip */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[10px] font-mono text-white/50">
                  <span>Windows 10/11 (x64) · Auto-Updater (SHA-256)</span>
                  <span>Ctrl+Alt+X: Stop Execution</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Interactive Architecture Disclaimer */}
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-white/40">
            <span>Interactive UI Architecture Preview · NEURO v2.0.0</span>
            <span className="hidden sm:inline">Hover or click tabs to explore the notch</span>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}
