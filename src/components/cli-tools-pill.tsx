"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "@/components/ui/icons";
import { useMultiverse } from "@/components/multiverse/MultiverseContext";

interface CliCommand {
  os: "Windows PowerShell" | "Linux / Tails OS";
  code: string;
}

interface CliTool {
  id: string;
  name: string;
  tag: string;
  accent: string;
  description: string;
  commands: CliCommand[];
  externalHref?: string;
  externalLabel?: string;
  internalHref?: string;
  internalLabel?: string;
}

const CLI_TOOLS: CliTool[] = [
  {
    id: "sree",
    name: "SREE Local AI",
    tag: "Local AI",
    accent: "#22d3ee",
    description:
      "One-command installer for SREE Local AI on Windows 10/11 (x64). Installs to %LOCALAPPDATA%\\SREE with no admin privileges required.",
    commands: [
      {
        os: "Windows PowerShell",
        code: "irm https://raw.githubusercontent.com/25it038-beep/sree/main/scripts/install.ps1 | iex",
      },
    ],
    externalHref: "https://github.com/25it038-beep/sree",
    externalLabel: "GitHub",
  },
  {
    id: "neuro-audio",
    name: "Neuro Audio CLI",
    tag: "Audio CLI",
    accent: "#34d399",
    description:
      "Extract audio and keep what matters directly from your terminal. Installs into %LOCALAPPDATA%\\NeuroAudioCLI inside an isolated Python environment.",
    commands: [
      {
        os: "Windows PowerShell",
        code: "irm https://raw.githubusercontent.com/harshanseliyan28-netizen/Neuro-Audio-/main/install.ps1 | iex",
      },
    ],
    externalHref: "https://github.com/harshanseliyan28-netizen/Neuro-Audio-",
    externalLabel: "GitHub",
  },
  {
    id: "july-llm",
    name: "July LLM",
    tag: "Multi-Model LLM",
    accent: "#38bdf8",
    description:
      "Autonomous multi-model CLI tool with native llama.cpp execution, smart auto-routing, and ephemeral RAM mode across Windows and Linux.",
    commands: [
      {
        os: "Windows PowerShell",
        code: "irm https://raw.githubusercontent.com/25it038-beep/julyllm/main/july_distribution/installer/start.ps1 | iex",
      },
      {
        os: "Linux / Tails OS",
        code: "curl -fsSL https://raw.githubusercontent.com/25it038-beep/julyllm/main/july_distribution/installer/start.sh | bash",
      },
    ],
    externalHref: "https://github.com/25it038-beep/julyllm",
    externalLabel: "GitHub",
  },
  {
    id: "endless-journey",
    name: "Endless Journey v2",
    tag: "Interactive CLI",
    accent: "#a78bfa",
    description:
      "Launch the cinematic HS AI Solutions terminal experience directly in Windows PowerShell.",
    commands: [
      {
        os: "Windows PowerShell",
        code: 'powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/25it038-beep/HS-AI-STUDIO-/main/hs-cinematic-journey-v2.ps1 | iex"',
      },
    ],
    internalHref: "/journey",
    internalLabel: "Open Journey Page",
  },
];

async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below for restricted clipboard contexts.
    }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function CommandRow({ cmd, isCopied, onCopy }: { cmd: CliCommand; isCopied: boolean; onCopy: () => void }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-white/45">
          {cmd.os}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
            isCopied
              ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
              : "border-white/12 bg-white/[0.04] text-white/75 hover:border-cyan-400/50 hover:bg-cyan-400/10 hover:text-cyan-200"
          }`}
        >
          {isCopied ? (
            <>
              <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Copied</span>
            </>
          ) : (
            <>
              <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
                <path d="M10.5 5.5V4A1.5 1.5 0 009 2.5H4A1.5 1.5 0 002.5 4v5A1.5 1.5 0 004 10.5h1.5" />
              </svg>
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#05080e] px-3.5 py-2.5">
        <code className="block whitespace-pre font-mono text-[11.5px] leading-relaxed text-emerald-300/95">
          {cmd.code}
        </code>
      </div>
    </div>
  );
}

export function CliToolsPill() {
  const { phase } = useMultiverse();
  const [isOpen, setIsOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const handleCopy = useCallback(async (key: string, text: string) => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  }, []);

  if (phase !== "idle") return null;

  const modal =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {isOpen ? (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6">
                <motion.div
                  className="fixed inset-0 bg-black/80 backdrop-blur-md"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsOpen(false)}
                />

                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="cli-tools-modal-title"
                  className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#0b0f17] text-white shadow-[0_0_60px_-15px_rgba(34,211,238,0.35)]"
                  initial={{ opacity: 0, scale: 0.95, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 18 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div
                    className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
                    style={{
                      background:
                        "radial-gradient(circle, #34d399 0%, #22d3ee 50%, transparent 100%)",
                    }}
                    aria-hidden="true"
                  />

                  <div className="relative flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        <span>HS AI Solutions</span>
                      </div>
                      <h2
                        id="cli-tools-modal-title"
                        className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-white"
                      >
                        CLI Tools
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-white/55">
                        One-command installers ready to copy and run in your terminal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label="Close CLI Tools dialog"
                      className="rounded-full border border-white/12 p-1.5 text-white/55 transition-colors hover:border-white/30 hover:bg-white/5 hover:text-white"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                        <path d="M4 4l8 8m0-8l-8 8" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  <div className="relative flex-1 space-y-4 overflow-y-auto px-6 py-5">
                    {CLI_TOOLS.map((tool) => (
                      <div
                        key={tool.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition-colors hover:border-white/20"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor: tool.accent,
                                  boxShadow: `0 0 10px ${tool.accent}`,
                                }}
                                aria-hidden="true"
                              />
                              <h3 className="font-display text-base font-semibold text-white">
                                {tool.name}
                              </h3>
                              <span className="font-mono text-[10px] uppercase tracking-wider text-white/45">
                                {tool.tag}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed text-white/60">
                              {tool.description}
                            </p>
                          </div>

                          {tool.externalHref ? (
                            <a
                              href={tool.externalHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/12 px-3 py-1 font-mono text-[10.5px] text-white/75 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                            >
                              <span>{tool.externalLabel ?? "Source"}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : tool.internalHref ? (
                            <Link
                              href={tool.internalHref}
                              onClick={() => setIsOpen(false)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/12 px-3 py-1 font-mono text-[10.5px] text-white/75 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                            >
                              <span>{tool.internalLabel ?? "Open"}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ) : null}
                        </div>

                        <div className="mt-3.5 space-y-3">
                          {tool.commands.map((cmd, idx) => {
                            const key = `${tool.id}-${idx}`;
                            return (
                              <CommandRow
                                key={key}
                                cmd={cmd}
                                isCopied={copiedKey === key}
                                onCopy={() => void handleCopy(key, cmd.code)}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <>
      <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
        <motion.button
          type="button"
          onClick={() => setIsOpen(true)}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="group relative inline-flex items-center rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-500 p-[1.5px] shadow-[0_0_28px_rgba(34,211,238,0.45),0_0_12px_rgba(52,211,153,0.3)] transition-shadow duration-300 hover:shadow-[0_0_38px_rgba(34,211,238,0.7),0_0_18px_rgba(52,211,153,0.45)]"
          aria-label="Open CLI Tools"
        >
          <span
            className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-emerald-400/35 via-cyan-400/35 to-sky-500/35 blur-md animate-pulse"
            aria-hidden="true"
          />
          <span className="relative flex items-center gap-2 rounded-full bg-[#070b12]/95 px-4 py-2.5 text-xs font-semibold tracking-wide text-white backdrop-blur-xl sm:px-5">
            <svg
              className="h-3.5 w-3.5 text-emerald-300 transition-transform duration-300 group-hover:scale-110"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2.5 4.5L6.5 8l-4 3.5" />
              <path d="M8.5 11.5h5" />
            </svg>
            <span className="whitespace-nowrap">CLI Tools</span>
            <span className="rounded-full bg-cyan-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200 tabular-nums">
              {CLI_TOOLS.length}
            </span>
          </span>
        </motion.button>
      </div>
      {modal}
    </>
  );
}
