"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Reveal } from "@/components/ui/Reveal";
import { Parallax } from "@/components/ui/Showcase";
import { ArrowUpRight, DownloadIcon } from "@/components/ui/icons";
import { NeuroPreview } from "@/components/previews/NeuroPreview";
import { NeuroCollaborationForm } from "@/components/neuro/NeuroCollaborationForm";
import {
  type CollaborationType,
  NEURO_VERSION,
  NEURO_RELEASE_TAG,
  NEURO_PLATFORM,
  NEURO_ARCHITECTURE,
  NEURO_FILE_NAME,
  NEURO_FILE_SIZE_DISPLAY,
  NEURO_DEFAULT_RELEASE_DATE,
  NEURO_DEFAULT_INSTALLER_URL,
  NEURO_DEFAULT_SHA256,
  NEURO_DEFAULT_GITHUB_REPO_URL,
  NEURO_DEFAULT_RELEASE_PAGE_URL,
  NEURO_REQUIREMENTS,
  NEURO_RELEASE_NOTES,
} from "@/lib/neuro-constants";

interface ReleaseMeta {
  product: string;
  version: string;
  releaseTag: string;
  platform: string;
  architecture: string;
  fileName: string;
  fileSize: string;
  releaseDate: string;
  requirements: string[];
  releaseNotes: string[];
  installerConfigured: boolean;
  installerSource: string;
  installerUrl: string | null;
  sha256: string | null;
  githubRepoUrl: string | null;
  releasePageUrl: string;
  githubProfileUrl: string;
  downloadButtonClicks: number;
}

const IMPLEMENTED_CAPABILITIES = [
  {
    title: "AI-Powered Natural-Language Interaction",
    detail:
      "Interact via text in the floating notch or hands-free with on-device Whisper STT, Kokoro TTS, wake-word ('neuro'), VAD, and barge-in.",
  },
  {
    title: "Intelligent Task Planning & Execution",
    detail:
      "Breaks down requests into executable steps, supports multi-step workflows, monitors progress, detects/recovers from errors, and verifies results.",
  },
  {
    title: "Browser Automation (Chromium & Playwright)",
    detail:
      "Automates supported web workflows across Microsoft Edge, Google Chrome, and the Chromium engine.",
  },
  {
    title: "Desktop Automation (CUA Driver)",
    detail:
      "Performs desktop mouse and keyboard interactions with risk-classified tool approvals (Ask, Confirm, or Continuous) and instant Ctrl+Alt+X stop.",
  },
  {
    title: "NVIDIA NIM & Offline GGUF Reasoning",
    detail:
      "Powered by NVIDIA NIM (default qwen/qwen4-35b-a3b) with OpenAI, OpenRouter, DeepSeek fallback and optional offline GGUF via llama-server.exe.",
  },
  {
    title: "Document, Presentation & Live Workspace Tools",
    detail:
      "Includes specialized Office, PowerPoint, Kaggle, Dev, and Quiz agents alongside system telemetry, weather, .ics calendar, reminders, and media controls.",
  },
  {
    title: "Secure Configuration & Verified Updates",
    detail:
      "API keys encrypted locally with Windows DPAPI (Electron safeStorage); updates verify SHA-256 checksums and support automatic rollback on failure.",
  },
];

const PLANNED_CAPABILITIES = [
  "Cross-platform macOS and Linux floating notch builds",
  "Extensible community plugin SDK for custom workflow agents",
  "Shareable workspace automation recipes and templates",
];

const WORKFLOW_STEPS = [
  { step: "01", title: "Give NEURO an instruction", desc: "Type in the top-screen floating notch (Ctrl+Alt+N) or speak via voice mode (Ctrl+Alt+V)." },
  { step: "02", title: "NEURO interprets the objective", desc: "Natural-language reasoning identifies intent, context, and constraints." },
  { step: "03", title: "Develops an execution plan", desc: "Structures single or multi-step actions before touching desktop or browser state." },
  { step: "04", title: "Selects available tools", desc: "Chooses Playwright browser control, CUA desktop driver, or specialized agents." },
  { step: "05", title: "Performs supported actions", desc: "Executes approved mouse, keyboard, and Chromium interactions under your risk tier." },
  { step: "06", title: "Monitors the workflow", desc: "Tracks active execution state and catches errors or unexpected UI changes." },
  { step: "07", title: "Verifies the results", desc: "Checks completion criteria and attempts recovery if an action fails." },
  { step: "08", title: "Presents completed output", desc: "Delivers clean summaries, generated Office/PPTX assets, or research findings." },
];

const TECH_STACK = [
  {
    title: "NVIDIA NIM & AI Reasoning",
    summary:
      "Primary NVIDIA NIM integration (default qwen/qwen4-35b-a3b) with automatic provider fallback (OpenAI, OpenRouter, DeepSeek, custom OpenAI-compatible) and optional offline GGUF via llama-server.exe.",
  },
  {
    title: "Chromium Engine & Playwright",
    summary:
      "Uses the existing Chromium engine and Playwright browser automation to drive Microsoft Edge and Google Chrome reliably.",
  },
  {
    title: "CUA Desktop Driver & Voice Workers",
    summary:
      "Native Windows CUA mouse/keyboard automation paired with background Whisper STT and Kokoro TTS workers for on-device speech.",
  },
  {
    title: "DPAPI Vault & Electron Architecture",
    summary:
      "Desktop shell with Windows DPAPI (Electron safeStorage) credential encryption, never exposing keys to UI or child processes, plus SHA-256 auto-updates.",
  },
];

export function NeuroSection() {
  const reduce = useReducedMotion();
  const [release, setRelease] = useState<ReleaseMeta>({
    product: "NEURO",
    version: NEURO_VERSION,
    releaseTag: NEURO_RELEASE_TAG,
    platform: NEURO_PLATFORM,
    architecture: NEURO_ARCHITECTURE,
    fileName: NEURO_FILE_NAME,
    fileSize: NEURO_FILE_SIZE_DISPLAY,
    releaseDate: NEURO_DEFAULT_RELEASE_DATE,
    requirements: NEURO_REQUIREMENTS,
    releaseNotes: NEURO_RELEASE_NOTES,
    installerConfigured: true,
    installerSource: "github-release",
    installerUrl: NEURO_DEFAULT_INSTALLER_URL,
    sha256: NEURO_DEFAULT_SHA256,
    githubRepoUrl: NEURO_DEFAULT_GITHUB_REPO_URL,
    releasePageUrl: NEURO_DEFAULT_RELEASE_PAGE_URL,
    githubProfileUrl: "https://github.com/25it038-beep",
    downloadButtonClicks: 0,
  });

  const [capabilityTab, setCapabilityTab] = useState<"implemented" | "planned">("implemented");
  const [showReleaseNotes, setShowReleaseNotes] = useState(false);
  const [copiedSha, setCopiedSha] = useState(false);

  // Download state
  const [downloadState, setDownloadState] = useState<
    "idle" | "preparing" | "downloading" | "initiated" | "error"
  >("idle");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);
  const [showPostDownloadInvite, setShowPostDownloadInvite] = useState(false);

  // Collaboration state
  const [collabType, setCollabType] = useState<CollaborationType>("collaborator");
  const [githubNotice, setGithubNotice] = useState<string | null>(null);
  const collabSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/neuro/download?meta=1")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.success && data.release) {
          setRelease(data.release);
        }
      })
      .catch(() => {
        // Keep defaults if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const scrollToCollabForm = (mode: CollaborationType) => {
    setCollabType(mode);
    collabSectionRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const trackExternalDownload = () => {
    setDownloadState("initiated");
    setDownloadMessage(
      `Downloading ${release.fileName} (${release.version}) over HTTPS from GitHub Releases. Verify the SHA-256 checksum before running the installer manually.`
    );
    setShowPostDownloadInvite(true);

    fetch("/api/neuro/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
    })
      .then((r) => r.json())
      .then((data) => {
        if (typeof data?.downloadButtonClicks === "number") {
          setRelease((prev) => ({
            ...prev,
            downloadButtonClicks: data.downloadButtonClicks,
          }));
        }
      })
      .catch(() => {
        // Non-blocking telemetry
      });
  };

  const handleCopySha = () => {
    if (!release.sha256 || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(release.sha256);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2500);
  };

  const handleDownloadNeuro = async () => {
    setDownloadState("preparing");
    setDownloadProgress(null);
    setDownloadMessage(null);

    try {
      // Track download-button click & retrieve verified HTTPS release target
      const res = await fetch("/api/neuro/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json().catch(() => ({}));

      if (typeof data.downloadButtonClicks === "number") {
        setRelease((prev) => ({
          ...prev,
          downloadButtonClicks: data.downloadButtonClicks,
        }));
      }

      if (!res.ok || !data.success || !data.installerConfigured || !data.downloadUrl) {
        setDownloadState("error");
        setDownloadMessage(
          data.error ||
            "The NEURO Windows installer URL is not configured yet. Supply NEURO_INSTALLER_URL (HTTPS) in the server environment to enable live downloads."
        );
        // Still surface collaboration invite so users can participate without false completion claims
        setShowPostDownloadInvite(true);
        return;
      }

      const targetUrl: string = data.downloadUrl;
      // Validate HTTPS or safe same-origin API path
      if (!targetUrl.startsWith("/api/neuro/download") && !targetUrl.startsWith("https://")) {
        setDownloadState("error");
        setDownloadMessage("Blocked unsafe non-HTTPS installer URL.");
        return;
      }

      // If hosted on same-origin (/api/neuro/download), stream with real progress tracking
      if (targetUrl.startsWith("/api/neuro/download")) {
        setDownloadState("downloading");
        const fileRes = await fetch(targetUrl);
        if (!fileRes.ok) {
          throw new Error("Installer download failed from server.");
        }

        const totalBytes = Number(fileRes.headers.get("content-length") || 0);
        const reader = fileRes.body?.getReader();

        if (!reader) {
          const blob = await fileRes.blob();
          const objectUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = objectUrl;
          a.download = release.fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(objectUrl);
        } else {
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              received += value.length;
              if (totalBytes > 0) {
                setDownloadProgress(Math.min(100, Math.round((received / totalBytes) * 100)));
              }
            }
          }
          const blob = new Blob(chunks as BlobPart[], {
            type: "application/vnd.microsoft.portable-executable",
          });
          const objectUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = objectUrl;
          a.download = release.fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(objectUrl);
        }

        setDownloadState("initiated");
        setDownloadMessage(
          `Download started for ${release.fileName}. Verify the SHA-256 checksum before running the installer manually.`
        );
        setShowPostDownloadInvite(true);
        return;
      }

      // External HTTPS release (GitHub Releases / Object Storage CDN)
      const anchor = document.createElement("a");
      anchor.href = targetUrl;
      anchor.rel = "noopener noreferrer";
      anchor.target = "_blank";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setDownloadState("initiated");
      setDownloadMessage(
        `Opened official HTTPS installer download (${release.fileName}). Your browser handles transfer progress; run NEURO-Setup.exe manually after verifying the checksum.`
      );
      setShowPostDownloadInvite(true);
    } catch (err: unknown) {
      setDownloadState("error");
      setDownloadMessage(
        err instanceof Error
          ? err.message
          : "Unable to initiate the NEURO download right now. Please try again."
      );
    }
  };

  return (
    <section
      id="neuro"
      aria-labelledby="neuro-hero-heading"
      className="relative overflow-hidden border-t border-white/10 bg-[#08090c] py-28 text-white md:py-36"
    >
      {/* Subtle metallic & atmospheric lighting */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full blur-[160px] opacity-25"
        style={{
          background:
            "radial-gradient(closest-side, rgba(56,189,248,0.28), rgba(226,232,240,0.08), transparent)",
        }}
      />
      <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_75%_55%_at_50%_15%,black,transparent)]" />

      <div className="container-x relative">
        {/* ========================================================= */}
        {/* 1. HERO LAUNCH BANNER                                     */}
        {/* ========================================================= */}
        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div>
            <Reveal y={14}>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-white/55">
                <span>HS AI Solutions</span>
                <span aria-hidden="true">·</span>
                <span>Version {release.version}</span>
                <span aria-hidden="true">·</span>
                <span>{release.platform} ({release.architecture})</span>
              </div>
            </Reveal>

            <Reveal y={24} delay={0.05}>
              <h2
                id="neuro-hero-heading"
                className="display-xl mt-5 bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-[clamp(2.8rem,7vw,5.75rem)] text-transparent"
              >
                MEET NEURO.
              </h2>
            </Reveal>

            <Reveal y={20} delay={0.1}>
              <p className="mt-3 font-display text-xl font-semibold text-sky-300 sm:text-2xl">
                Intelligence That Powers Possibility.
              </p>
              <p className="mt-1.5 text-sm font-medium text-white/75">
                Your AI. Your Workspace. Your Possibilities.
              </p>
            </Reveal>

            <Reveal y={18} delay={0.15}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-[17px]">
                &ldquo;An intelligent workspace designed to help you think, automate, create, and accomplish more.&rdquo;
              </p>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-dark">
                NEURO is a floating desktop AI assistant and automation notch for Windows, built by Harshan Seliyan (HS AI Solutions). It sits unobtrusively at the top of your screen and expands on hover or shortcut to give you instant access to AI chat, on-device voice interaction, desktop and browser automation, and live system widgets without leaving your workflow.
              </p>
            </Reveal>

            <Reveal y={18} delay={0.2}>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#neuro-download"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Download NEURO</span>
                  <DownloadIcon className="h-4 w-4" />
                </a>
                <a
                  href="#neuro-overview"
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 text-sm font-medium text-white transition-colors duration-200 hover:border-white/45 hover:bg-white/[0.07] whitespace-nowrap"
                >
                  <span>Explore NEURO</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <Link
                  href="/products/neuro"
                  className="inline-flex h-12 items-center gap-1.5 px-2 text-xs font-medium text-white/60 transition-colors hover:text-white whitespace-nowrap"
                >
                  <span>Full Specifications</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </Reveal>

            <Reveal y={14} delay={0.25}>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-5 font-mono text-[11px] text-white/50">
                <span>Ctrl+Alt+N Toggle</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl+Alt+V Voice</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl+Alt+X Emergency Stop</span>
                <span aria-hidden="true">·</span>
                <span>Windows DPAPI Encrypted</span>
              </div>
            </Reveal>
          </div>

          <Parallax depth={-32}>
            <NeuroPreview className="w-full" />
          </Parallax>
        </div>

        {/* ========================================================= */}
        {/* 2. COMPLETE PRODUCT DESCRIPTION & CAPABILITIES            */}
        {/* ========================================================= */}
        <div
          id="neuro-overview"
          className="mt-28 border-t border-white/10 pt-24 scroll-mt-24"
        >
          <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-start">
            <Reveal y={18}>
              <p className="eyebrow text-white/45">What is NEURO?</p>
              <h3 className="display-lg mt-4 text-[clamp(2rem,4.5vw,3.4rem)] text-white">
                AI Reasoning Connected to Real Desktop &amp; Browser Execution.
              </h3>
              <p className="mt-5 text-[15.5px] leading-relaxed text-muted-dark">
                NEURO is an AI-powered desktop productivity and automation environment developed by HS AI Solutions. It connects natural-language reasoning with real Chromium/Playwright browser control and Windows CUA desktop execution, letting you complete supported multi-step workflows with risk-classified tool approvals and zero-exposure DPAPI credential storage.
              </p>

              {/* Segmented Filter: Implemented vs Planned */}
              <div className="mt-8 inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                <button
                  type="button"
                  onClick={() => setCapabilityTab("implemented")}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    capabilityTab === "implemented"
                      ? "bg-white text-black font-semibold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Implemented in v{release.version}
                </button>
                <button
                  type="button"
                  onClick={() => setCapabilityTab("planned")}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    capabilityTab === "planned"
                      ? "bg-white text-black font-semibold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Planned Roadmap
                </button>
              </div>
            </Reveal>

            <div>
              {capabilityTab === "implemented" ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {IMPLEMENTED_CAPABILITIES.map((cap, idx) => (
                    <motion.div
                      key={cap.title}
                      initial={reduce ? false : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: idx * 0.04 }}
                      className="rounded-xl border border-white/10 bg-[#111319]/80 p-5 transition-colors hover:border-white/25"
                    >
                      <p className="font-mono text-[11px] text-sky-300 tabular-nums">
                        {String(idx + 1).padStart(2, "0")}.
                      </p>
                      <h4 className="mt-1.5 text-sm font-semibold text-white">
                        {cap.title}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-muted-dark">
                        {cap.detail}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#111319]/80 p-6 sm:p-8">
                  <p className="font-mono text-xs text-white/50">
                    Future Exploration · Not Yet Included in v{release.version}
                  </p>
                  <h4 className="mt-2 font-display text-xl font-semibold text-white">
                    Planned Capabilities Under Development
                  </h4>
                  <p className="mt-2 text-sm text-muted-dark">
                    To distinguish shipped features from upcoming work, the capabilities below are planned for future releases and are not present in the current Windows v{release.version} installer:
                  </p>
                  <ul className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm text-white/80">
                    {PLANNED_CAPABILITIES.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="font-mono text-xs text-sky-300">→</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 8-Step Execution Pipeline */}
          <div className="mt-20">
            <Reveal y={16}>
              <p className="eyebrow text-white/45">How it works</p>
              <h3 className="display-lg mt-3 text-2xl sm:text-3xl text-white">
                From Natural-Language Instruction to Verified Output
              </h3>
            </Reveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item, i) => (
                <motion.div
                  key={item.step}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.03 }}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-5 transition-colors hover:border-white/25"
                >
                  <span className="font-mono text-xs font-semibold text-sky-300 tabular-nums">
                    {item.step}.
                  </span>
                  <h4 className="mt-2 text-sm font-semibold text-white">{item.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-dark">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Technology Stack */}
          <div className="mt-20">
            <Reveal y={16}>
              <p className="eyebrow text-white/45">Technology</p>
              <h3 className="display-lg mt-3 text-2xl sm:text-3xl text-white">
                Architecture &amp; Runtime Stack
              </h3>
            </Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {TECH_STACK.map((t) => (
                <div
                  key={t.title}
                  className="rounded-xl border border-white/10 bg-[#101218] p-5"
                >
                  <h4 className="text-sm font-semibold text-white">{t.title}</h4>
                  <p className="mt-2 text-xs leading-relaxed text-muted-dark">{t.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 3. DOWNLOAD NEURO CARD                                    */}
        {/* ========================================================= */}
        <div
          id="neuro-download"
          className="mt-28 border-t border-white/10 pt-24 scroll-mt-24"
        >
          <div className="rounded-3xl border border-white/15 bg-gradient-to-b from-[#13161f] to-[#0b0d12] p-6 shadow-2xl sm:p-10 lg:p-12">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
              <div>
                <p className="eyebrow text-sky-300">Desktop Distribution</p>
                <h3 className="display-lg mt-4 text-[clamp(2rem,4.8vw,3.5rem)] text-white">
                  Take NEURO With You.
                </h3>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-300">
                  &ldquo;Bring intelligent automation to your desktop. Download NEURO and experience a new way to interact with your digital workspace.&rdquo;
                </p>

                {/* Primary Download Action */}
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  {release.installerSource !== "local" &&
                  release.installerUrl &&
                  release.installerUrl.startsWith("https://") ? (
                    <a
                      href={release.installerUrl}
                      download={release.fileName}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={trackExternalDownload}
                      aria-label={`Download ${release.fileName} for Windows 64-bit`}
                      className="inline-flex h-12 items-center gap-2.5 rounded-full bg-white px-7 text-sm font-semibold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap"
                    >
                      <DownloadIcon className="h-4 w-4" />
                      <span>DOWNLOAD FOR WINDOWS</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDownloadNeuro}
                      disabled={downloadState === "preparing" || downloadState === "downloading"}
                      aria-label={`Download ${release.fileName} for Windows 64-bit`}
                      className="inline-flex h-12 items-center gap-2.5 rounded-full bg-white px-7 text-sm font-semibold text-black transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                    >
                      <DownloadIcon className="h-4 w-4" />
                      <span>
                        {downloadState === "preparing"
                          ? "Preparing HTTPS Download..."
                          : downloadState === "downloading"
                          ? `Downloading${downloadProgress !== null ? ` (${downloadProgress}%)` : "..."}`
                          : "DOWNLOAD FOR WINDOWS"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowReleaseNotes((v) => !v)}
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-5 text-xs font-semibold text-white/85 transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
                  >
                    {showReleaseNotes ? "Hide Release Notes" : "View Release Notes"}
                  </button>
                </div>

                {/* Progress Bar (when streaming) */}
                {downloadState === "downloading" && (
                  <div className="mt-4 max-w-md">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-sky-400 transition-all duration-200"
                        style={{ width: `${downloadProgress ?? 25}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Download feedback / error handling */}
                {downloadMessage && (
                  <div
                    role={downloadState === "error" ? "alert" : "status"}
                    className={`mt-5 rounded-xl border p-4 text-xs leading-relaxed ${
                      downloadState === "error"
                        ? "border-amber-400/40 bg-amber-950/30 text-amber-100"
                        : "border-emerald-400/35 bg-emerald-950/25 text-emerald-100"
                    }`}
                  >
                    <p className="font-semibold">
                      {downloadState === "error"
                        ? "Installer Configuration Required"
                        : "Download Initiated"}
                    </p>
                    <p className="mt-1 opacity-90">{downloadMessage}</p>
                  </div>
                )}

                {/* Release Notes Drawer */}
                {showReleaseNotes && (
                  <div className="mt-6 rounded-2xl border border-white/10 bg-black/45 p-5">
                    <p className="font-mono text-xs text-white/60">
                      NEURO v{release.version} Release Notes ({release.releaseDate})
                    </p>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-300">
                      {release.releaseNotes.map((note) => (
                        <li key={note} className="flex items-start gap-2.5">
                          <span className="text-sky-300">·</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Quick Start After Installing */}
                <div className="mt-8 rounded-2xl border border-white/10 bg-black/35 p-5">
                  <p className="font-mono text-xs uppercase tracking-wider text-white/60">
                    Quick Start After Installing
                  </p>
                  <ol className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-300">
                    <li>1. Download and manually run <span className="font-mono text-white">{release.fileName}</span>.</li>
                    <li>2. Open NEURO from your Desktop or Start Menu (or press <span className="font-mono text-white">Control+Alt+N</span>).</li>
                    <li>
                      3. Go to <span className="font-medium text-white">Settings → NVIDIA NIM</span> and click{" "}
                      <a
                        href="https://build.nvidia.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-300 underline underline-offset-4 hover:text-white"
                      >
                        Get key ↗ (build.nvidia.com)
                      </a>{" "}
                      to generate your free API key, then paste and save it (or choose a local GGUF model).
                    </li>
                    <li>4. Future releases update automatically inside the app with SHA-256 verification.</li>
                  </ol>
                </div>
              </div>

              {/* Release Metadata & Checksum Table */}
              <div className="rounded-2xl border border-white/10 bg-black/45 p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="font-mono text-xs text-white/75">Release Details</span>
                  <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                    {release.installerConfigured ? "HTTPS Verified" : "URL Pending Config"}
                  </span>
                </div>

                <dl className="mt-4 divide-y divide-white/8 text-xs">
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Product</dt>
                    <dd className="font-medium text-white">{release.product}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Installer File</dt>
                    <dd className="font-mono text-white">{release.fileName}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Platform</dt>
                    <dd className="font-medium text-white">{release.platform}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Architecture</dt>
                    <dd className="font-mono text-white">{release.architecture}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Published Version</dt>
                    <dd className="flex items-center gap-2 font-mono text-white tabular-nums">
                      <span>{release.version}</span>
                      <a
                        href={release.releasePageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-sky-300 hover:border-sky-400/50 hover:text-white"
                      >
                        Tag: {release.releaseTag} ↗
                      </a>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">File Size</dt>
                    <dd className="font-mono text-white tabular-nums">{release.fileSize}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-white/50">Release Date</dt>
                    <dd className="font-mono text-white tabular-nums">{release.releaseDate}</dd>
                  </div>
                  <div className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-white/50">SHA-256 Checksum</dt>
                      {release.sha256 && (
                        <button
                          type="button"
                          onClick={handleCopySha}
                          className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/75 transition-colors hover:border-white/35 hover:text-white"
                        >
                          {copiedSha ? "Copied ✓" : "Copy SHA-256"}
                        </button>
                      )}
                    </div>
                    <dd className="mt-1.5 break-all rounded-lg border border-white/10 bg-black/60 px-3 py-2 font-mono text-[11px] text-sky-200 tabular-nums select-all">
                      {release.sha256 ||
                        "Pending publication checksum (set NEURO_INSTALLER_SHA256 when publishing NEURO-Setup.exe)"}
                    </dd>
                    {release.sha256 && (
                      <p className="mt-2 font-mono text-[10px] text-white/45">
                        Verify in PowerShell: <span className="text-white/70">Get-FileHash .\{release.fileName} -Algorithm SHA256</span>
                      </p>
                    )}
                  </div>
                  <div className="py-3">
                    <dt className="text-white/50">System Requirements</dt>
                    <dd className="mt-2 space-y-1.5 text-zinc-300">
                      {release.requirements.map((req) => (
                        <p key={req}>· {req}</p>
                      ))}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Post-Download Collaboration Invitation */}
            {showPostDownloadInvite && (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-sky-400/30 bg-sky-950/20 p-6 sm:flex-row sm:items-center"
              >
                <div>
                  <h4 className="font-display text-lg font-semibold text-white">
                    Downloaded NEURO? Let&apos;s create more together.
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    Share feedback, suggest a workflow agent, report an issue, or join the NEURO engineering effort.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollToCollabForm("collaborator")}
                    className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
                  >
                    Become a Collaborator
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToCollabForm("bug")}
                    className="rounded-full border border-white/25 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                  >
                    Report a Bug
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* 4. COLLABORATION EXPERIENCE                               */}
        {/* ========================================================= */}
        <div
          id="neuro-collaborate"
          ref={collabSectionRef}
          className="mt-28 border-t border-white/10 pt-24 scroll-mt-24"
        >
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <Reveal y={16}>
                <p className="eyebrow text-sky-300">Open Engineering Community</p>
                <h3 className="display-xl mt-4 text-[clamp(2.2rem,5vw,3.8rem)] text-white">
                  LET&apos;S BUILD THE FUTURE TOGETHER.
                </h3>
                <p className="mt-5 text-base leading-relaxed text-zinc-300">
                  &ldquo;NEURO is more than an application. It is an evolving vision. Every idea, contribution, experiment, and improvement helps us make it better.&rdquo;
                </p>
              </Reveal>

              <Reveal y={16} delay={0.08}>
                <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                  <h4 className="font-display text-lg font-semibold text-white">
                    Downloaded NEURO? Let&apos;s create more together.
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-muted-dark">
                    Become a collaborator and help shape the future of NEURO. Explore ideas, improve features, contribute code, report bugs, suggest enhancements, and build new possibilities alongside HS AI Solutions.
                  </p>

                  {/* 4 Required Collaboration Actions */}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => scrollToCollabForm("collaborator")}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-white px-5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
                    >
                      Become a Collaborator
                    </button>

                    {release.githubRepoUrl ? (
                      <a
                        href={release.githubRepoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 px-5 text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
                      >
                        <span>Contribute on GitHub</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setGithubNotice(
                            "The dedicated NEURO GitHub repository URL is configurable via NEURO_GITHUB_REPO_URL. You can reach the studio GitHub profile at github.com/25it038-beep or submit your GitHub profile in the collaboration form."
                          )
                        }
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 px-5 text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
                      >
                        <span>Contribute on GitHub</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => scrollToCollabForm("feature")}
                      className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 px-5 text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
                    >
                      Suggest a Feature
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToCollabForm("bug")}
                      className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 px-5 text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
                    >
                      Report a Bug
                    </button>
                  </div>

                  {githubNotice && (
                    <div className="mt-4 rounded-xl border border-white/12 bg-black/40 p-3.5 text-xs text-zinc-300">
                      <p>{githubNotice}</p>
                      <a
                        href={release.githubProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-medium text-sky-300 underline underline-offset-4 hover:text-white"
                      >
                        <span>Visit HS AI Solutions on GitHub (25it038-beep)</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              </Reveal>
            </div>

            <div>
              <NeuroCollaborationForm
                activeType={collabType}
                onTypeChange={setCollabType}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
