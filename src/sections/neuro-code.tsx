"use client";

import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { Parallax } from "@/components/ui/Showcase";
import { ArrowUpRight } from "@/components/ui/icons";
import { NeuroCodePreview } from "@/components/previews/NeuroCodePreview";

const HIGHLIGHTS = [
  {
    number: "01",
    title: "Eclipse Theia & Monaco IDE",
    detail:
      "Full VS Code-compatible workbench with File Explorer, Git, Debug Adapter Protocol, Open VSX extensions, mini-browser preview, and node-pty terminal across 12 languages.",
  },
  {
    number: "02",
    title: "Ghost-Text & Inline AI Diffs",
    detail:
      "320ms debounced inline completions with LRU caching and race-guard protection, plus Ctrl+I side-by-side Diff edits with explicit Accept / Reject.",
  },
  {
    number: "03",
    title: "NEURO Chat & Agent Mode",
    detail:
      "Streaming chat with Open Tabs context and 7 slash commands (/explain, /fix, /refactor, /test, /doc, /optimize, /review), plus guarded multi-step agent execution.",
  },
  {
    number: "04",
    title: "NEURO Cloud & One-Click Deploys",
    detail:
      "Centralized FastAPI + PostgreSQL 16 + Redis 8.1 gateway with Clerk RS256 auth and Fernet-encrypted tokens for GitHub, Render, Vercel, Netlify, and Railway.",
  },
] as const;

const MODELS_SUMMARY = [
  { name: "NEURO Lightning 30B", tier: "Free · Default", spec: "32K output · tools" },
  { name: "NEURO Inkling 2 Mini", tier: "Free · Fast", spec: "16K output · inline" },
  { name: "NEURO Omni 30B Reasoning", tier: "Pro", spec: "32K · tools + vision" },
  { name: "NEURO Laguna XS 2.1", tier: "Pro · Code", spec: "32K output · tools" },
  { name: "NEURO Super VL 120B", tier: "Ultra", spec: "32K · tools + vision" },
] as const;

const PLANS_SUMMARY: ReadonlyArray<{
  name: string;
  price: string;
  tokens: string;
  limit: string;
  highlight?: boolean;
}> = [
  { name: "Free", price: "₹0 / mo", tokens: "10M tokens", limit: "30 RPM / 300K TPM" },
  { name: "Pro", price: "₹499 / mo", tokens: "100M tokens", limit: "90 RPM / 1M TPM", highlight: true },
  { name: "Ultra", price: "₹1,499 / mo", tokens: "400M tokens", limit: "200 RPM / 2.5M TPM" },
];

export function NeuroCodeSection() {
  return (
    <section
      id="neuro-code"
      aria-labelledby="neuro-code-hero-heading"
      className="relative overflow-hidden border-t border-white/10 bg-[#050505] py-28 text-white md:py-36"
    >
      {/* Subtle gold atmospheric glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full blur-[160px] opacity-25"
        style={{
          background:
            "radial-gradient(closest-side, rgba(214,180,106,0.28), rgba(245,244,240,0.06), transparent)",
        }}
      />
      <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_75%_55%_at_50%_15%,black,transparent)]" />

      <div className="container-x relative">
        {/* Hero launch banner */}
        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div>
            <Reveal y={14}>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-white/55">
                <span>HS AI Solutions</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#D6B46A]">Flagship IDE</span>
                <span aria-hidden="true">·</span>
                <span>Eclipse Theia &amp; NEURO Cloud</span>
              </div>
            </Reveal>

            <Reveal y={24} delay={0.05}>
              <h2
                id="neuro-code-hero-heading"
                className="display-xl mt-5 bg-gradient-to-b from-[#F5F4F0] via-[#F5F4F0] to-[#D6B46A]/80 bg-clip-text text-[clamp(2.6rem,6.6vw,5.4rem)] text-transparent"
              >
                MEET NEURO CODE.
              </h2>
            </Reveal>

            <Reveal y={20} delay={0.1}>
              <p className="mt-3 font-display text-xl font-semibold text-[#D6B46A] sm:text-2xl">
                Your AI Engineer. Your Development Universe.
              </p>
              <p className="mt-1.5 text-sm font-medium text-white/75">
                AI-Native Desktop &amp; Cloud Code IDE
              </p>
            </Reveal>

            <Reveal y={18} delay={0.15}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-[17px]">
                NEURO Code is a professional, VS Code-compatible AI development environment built
                on Eclipse Theia, powered by NEURO Cloud — combining full IDE engineering workflows
                with Copilot-style inline editing, autonomous agent assistance, and one-click GitHub
                &amp; deployment integrations.
              </p>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-dark">
                Connects AI directly to your editor, diagnostics, terminal, and project workflow
                while keeping all AI provider credentials, usage metering, and account entitlements
                securely on the backend.
              </p>
            </Reveal>

            <Reveal y={18} delay={0.2}>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="https://neurocode-six.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#D6B46A] px-7 text-sm font-semibold text-[#050505] transition-all duration-200 hover:bg-[#e2c686] active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Launch NEURO Code</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <Link
                  href="/products/neuro-code"
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 text-sm font-medium text-white transition-colors duration-200 hover:border-[#D6B46A]/60 hover:bg-white/[0.07] whitespace-nowrap"
                >
                  <span>Full Specifications</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </Reveal>

            <Reveal y={14} delay={0.25}>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-5 font-mono text-[11px] text-white/50">
                <span>Ctrl+I Inline Diff</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl+Shift+I Chat</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl+Alt+N Agent</span>
                <span aria-hidden="true">·</span>
                <span>Alt+\ Complete</span>
              </div>
            </Reveal>
          </div>

          <Parallax depth={-28}>
            <NeuroCodePreview className="w-full" />
          </Parallax>
        </div>

        {/* Highlights grid */}
        <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item, i) => (
            <Reveal key={item.number} y={24} delay={0.05 + i * 0.05}>
              <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-colors duration-300 hover:border-[#D6B46A]/40">
                <span className="font-mono text-[11px] text-[#D6B46A]">{item.number}</span>
                <h3 className="mt-3 text-[16px] font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted-dark">{item.detail}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Verified models & pricing snapshot */}
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal y={22}>
            <div className="h-full rounded-2xl border border-white/10 bg-white/[0.02] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow text-white/45">NEURO Cloud Verified Models</p>
                <span className="font-mono text-[10.5px] text-white/40">
                  FastAPI · PostgreSQL 16 · Redis 8.1
                </span>
              </div>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {MODELS_SUMMARY.map((m) => (
                  <div
                    key={m.name}
                    className="flex flex-col rounded-xl border border-white/8 bg-[#0b0b0e] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-white">{m.name}</span>
                      <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-wider text-[#D6B46A]">
                        {m.tier}
                      </span>
                    </div>
                    <span className="mt-1 font-mono text-[11px] text-white/45">{m.spec}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal y={22} delay={0.08}>
            <div className="h-full rounded-2xl border border-white/10 bg-white/[0.02] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow text-white/45">Token Plans</p>
                <span className="font-mono text-[10.5px] text-white/40">
                  Razorpay (Test Mode)
                </span>
              </div>
              <div className="mt-5 space-y-2.5">
                {PLANS_SUMMARY.map((p) => (
                  <div
                    key={p.name}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 ${
                      p.highlight
                        ? "border-[#D6B46A]/50 bg-[#D6B46A]/8"
                        : "border-white/8 bg-[#0b0b0e]"
                    }`}
                  >
                    <div>
                      <p className="text-[13.5px] font-semibold text-white">{p.name}</p>
                      <p className="font-mono text-[10.5px] text-white/45">
                        {p.tokens} · {p.limit}
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-[15px] font-bold text-[#D6B46A]">
                      {p.price}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 font-mono text-[10.5px] text-white/40">
                Top-ups: 10M (₹149) · 50M (₹499) · 250M (₹1,999) · Never expire
              </p>
            </div>
          </Reveal>
        </div>

        {/* Attribution footer note */}
        <p className="mt-8 text-center font-mono text-[11px] text-white/35">
          Built on Eclipse Theia (EPL-2.0 / GPL-2.0-only w/ Classpath-exception-2.0), Monaco Editor
          (MIT), and Open VSX (EPL-2.0).
        </p>
      </div>
    </section>
  );
}
