"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { products, type ProductDetail } from "@/data/products";
import { PreviewRenderer } from "@/components/previews/PreviewRenderer";
import { DemoVideo, DEMO_VIDEOS } from "@/components/previews/DemoVideo";
import { DownloadIcon, ArrowUpRight, TerminalIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CollaboratorModal } from "@/components/CollaboratorModal";
import { DownloadCompanionModal } from "@/components/DownloadCompanionModal";
import { NeuroCollaborationModal } from "@/components/neuro/NeuroCollaborationModal";
import { type CollaborationType } from "@/lib/neuro-constants";

export function ProductDetailView({ product }: { product: ProductDetail }) {
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [neuroCollabOpen, setNeuroCollabOpen] = useState(false);
  const [neuroCollabType, setNeuroCollabType] = useState<CollaborationType>("collaborator");
  const [downloadCompanionOpen, setDownloadCompanionOpen] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [selectedOS, setSelectedOS] = useState<"windows" | "linux">("windows");
  const others = products.filter((p) => p.id !== product.id);

  const activeCmd =
    selectedOS === "linux" && product.linuxCommand
      ? product.linuxCommand
      : product.command || "";

  return (
    <div className="bg-ink">
      {/* hero */}
      <section className="relative overflow-hidden pb-20 pt-36 md:pb-24 md:pt-44">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[480px] opacity-70"
          style={{
            background: `radial-gradient(60% 90% at 50% -10%, ${product.accent}1e, transparent 70%)`,
          }}
        />
        <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_20%,black,transparent)]" />

        <div className="container-x relative">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            <Link
              href="/#projects"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-white/50 transition-colors hover:text-white"
            >
              ← All applications
            </Link>
          </motion.div>

          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
            <div>
              <motion.div
                className="flex items-center gap-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                <span className="font-mono text-xs text-white/40">{product.number}</span>
                <span
                  className="h-1 w-1 rounded-full"
                  style={{ background: product.accent }}
                />
                <span className="eyebrow" style={{ color: product.accent }}>
                  {product.category}
                </span>
              </motion.div>

              <motion.h1
                className="display-xl mt-4 text-[clamp(2.5rem,6vw,5.5rem)]"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.7 }}
              >
                {product.name}
              </motion.h1>

              <motion.p
                className="mt-4 font-display text-2xl font-medium text-white/85"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.7 }}
              >
                {product.tagline}
              </motion.p>

              <motion.p
                className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted-dark"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.7 }}
              >
                {product.description}
              </motion.p>

              <motion.div
                className="mt-9 flex flex-wrap items-center gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.7 }}
              >
                {product.command ? (
                  <div className="flex flex-col gap-4 w-full max-w-xl">
                    <div className="rounded-2xl border border-cyan-500/35 bg-black/90 p-3.5 shadow-xl backdrop-blur-md">
                      {product.linuxCommand && (
                        <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5 text-[11px] font-mono">
                          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1">
                            <button
                              type="button"
                              onClick={() => setSelectedOS("windows")}
                              className={`rounded px-2.5 py-1 transition-all ${
                                selectedOS === "windows"
                                  ? "bg-cyan-500/25 text-cyan-300 font-semibold border border-cyan-400/40"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              🪟 Windows (PowerShell)
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedOS("linux")}
                              className={`rounded px-2.5 py-1 transition-all ${
                                selectedOS === "linux"
                                  ? "bg-cyan-500/25 text-cyan-300 font-semibold border border-cyan-400/40"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              🐧 Linux &amp; Tails OS (Bash)
                            </button>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-semibold">
                            ✓ No Collaborator ID Needed
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 font-mono text-xs text-white">
                        <span className="truncate select-all text-cyan-200">
                          {activeCmd}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== "undefined" && navigator.clipboard) {
                              navigator.clipboard.writeText(activeCmd);
                              setCopiedCmd(true);
                              setTimeout(() => setCopiedCmd(false), 2500);
                            }
                          }}
                          className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-black transition-all hover:bg-cyan-400 active:scale-95"
                        >
                          {copiedCmd ? "Copied! ✓" : "Copy Command"}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            navigator.clipboard.writeText(activeCmd);
                            setCopiedCmd(true);
                            setTimeout(() => setCopiedCmd(false), 2500);
                          }
                        }}
                        className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                        style={{
                          background: product.accent,
                          color: "#000",
                          boxShadow: `0 0 25px -4px ${product.accent}80`,
                        }}
                      >
                        <span>
                          {copiedCmd
                            ? "Command Copied to Clipboard!"
                            : `Copy ${selectedOS === "linux" ? "Linux" : "PowerShell"} Command`}
                        </span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>

                      <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-950/40 px-4 py-2.5 text-[12.5px] font-medium text-cyan-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        Windows &amp; Linux (Tails OS Ready) · Zero ZIP File
                      </span>
                    </div>
                  </div>
                ) : product.id === "neuro" ? (
                  <>
                    <Link
                      href="/#neuro-download"
                      className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-black transition-all duration-300 hover:bg-zinc-200 active:scale-[0.98]"
                    >
                      <span>Download NEURO for Windows</span>
                      <DownloadIcon className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setNeuroCollabType("collaborator");
                        setNeuroCollabOpen(true);
                      }}
                      className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-medium text-white transition-colors hover:border-white/45 hover:bg-white/5"
                    >
                      <span>Collaborate on NEURO</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </>
                ) : product.downloadUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setCollabModalOpen(true)}
                      className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                      style={{
                        background: product.accent,
                        color: "#000",
                        boxShadow: `0 0 25px -4px ${product.accent}80`,
                      }}
                    >
                      <span>
                        {product.collaboratorOnly
                          ? "Download Collaborator Suite"
                          : "Download Standalone ZIP"}
                      </span>
                      <DownloadIcon className="h-4 w-4" />
                    </button>
                    {product.collaboratorOnly ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-950/40 px-4 py-2.5 text-[12.5px] font-medium text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Collaborator Access · GGUF 5.24GB · 44 Tools
                      </span>
                    ) : product.status === "development" ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 px-4 py-2.5 text-[12.5px] font-medium text-amber-300/90">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        In development · v0.1.0
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-[12.5px] font-medium text-white/80">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {product.id === "electron"
                          ? "Offline AI · 4GB RAM Ready · Live Search"
                          : product.id === "galaxy-vision"
                          ? "Multimodal Vision AI · Portable · Q4_K_M"
                          : "Windows Native (x64) · v0.1.0"}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <MagneticButton href={product.url} external lg accent={product.accent}>
                      Launch {product.name}
                      <ArrowUpRight className="h-4 w-4" />
                    </MagneticButton>
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-[12.5px] font-medium text-white/70">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Live · deployed
                    </span>
                  </>
                )}
              </motion.div>

              {/* Special Product Operational & Hardware Notices */}
              {product.notices && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-8 space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs sm:p-5"
                >
                  {product.notices.extractionNote && (
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 font-bold text-emerald-400">⚡ Setup Instruction:</span>
                      <span className="leading-relaxed text-zinc-300">{product.notices.extractionNote}</span>
                    </div>
                  )}
                  {product.notices.latencyNotice && (
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 font-bold text-amber-400">⏱️ Latency Notice:</span>
                      <span className="leading-relaxed text-zinc-300">{product.notices.latencyNotice}</span>
                    </div>
                  )}
                  {product.notices.hardwareAdvisory && (
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 font-bold text-sky-400">🖥️ Hardware Advisory:</span>
                      <span className="leading-relaxed text-zinc-300">{product.notices.hardwareAdvisory}</span>
                    </div>
                  )}
                  {product.notices.securityNote && (
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 font-bold text-purple-400">🔒 Collaborator Access:</span>
                      <span className="leading-relaxed text-zinc-300">{product.notices.securityNote}</span>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            <motion.div
              className="hidden lg:block"
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.9 }}
            >
              <PreviewRenderer preview={product.preview} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* explanation */}
      <section className="border-t border-white/[0.07] bg-ink py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow text-white/45">Why it exists</p>
            <h2 className="display-lg mt-5 text-[clamp(1.8rem,3.6vw,3rem)]">
              {product.name} in one breath
            </h2>
          </Reveal>
          <Reveal y={26} delay={0.1}>
            <p className="text-[17px] leading-relaxed text-muted-dark">{product.long}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {product.technologies.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-white/12 px-3 py-1.5 font-mono text-[11px] text-white/60"
                >
                  {t}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* key features */}
      <section className="bg-paper py-24 text-ink">
        <div className="container-x">
          <SectionHeading
            eyebrow="Key features"
            theme="light"
            title="What it actually does"
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
            {product.features.map((f, i) => (
              <motion.div
                key={f}
                className="group bg-paper p-6"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04, duration: 0.5 }}
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[12px] font-semibold text-white"
                  style={{ background: `linear-gradient(135deg, ${product.accent}, ${product.accent}99)` }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-4 text-[15px] font-semibold text-ink">{f}</p>
                <div
                  className="mt-3 h-px w-8 transition-all duration-500 group-hover:w-full"
                  style={{ background: product.accent }}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* product in action — big preview */}
      <section className="relative overflow-hidden bg-ink py-24 md:py-32">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-64 opacity-50"
          style={{ background: `radial-gradient(50% 100% at 50% 0%, ${product.accent}1a, transparent)` }}
        />
        <div className="container-x relative">
          <SectionHeading
            eyebrow="Product in action"
            title="A look inside"
          />
          <Reveal y={40} delay={0.1} className="mt-12 lg:mt-16 lg:ml-[12%]">
            <div className="lg:w-[88%]">
              <PreviewRenderer preview={product.preview} />
            </div>
          </Reveal>
        </div>

        {product.preview === "phishing" ||
        product.preview === "ledger" ||
        product.preview === "hsbot" ||
        product.preview === "academia" ||
        product.preview === "pendulum" ? (
          <section className="border-t border-white/[0.07] bg-ink py-24">
            <div className="container-x">
              <SectionHeading eyebrow="Demo" title="Watch it in action" />
              <Reveal y={30} delay={0.1} className="mt-12">
                <div className="mx-auto max-w-3xl">
                  <DemoVideo
                    src={DEMO_VIDEOS[product.preview].src}
                    label={DEMO_VIDEOS[product.preview].label}
                    accent={product.accent}
                    externalLink={DEMO_VIDEOS[product.preview].externalLink}
                    externalLabel={DEMO_VIDEOS[product.preview].externalLabel}
                    caption={DEMO_VIDEOS[product.preview].caption}
                  />
                </div>
              </Reveal>
            </div>
          </section>
        ) : null}
      </section>

      {/* architecture */}
      <section className="bg-paper py-24 text-ink">
        <div className="container-x">
          <SectionHeading eyebrow="Architecture" theme="light" title="How it works, end to end" />
          <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {product.flow.map((f, i) => (
              <motion.div
                key={f.step}
                className="relative rounded-2xl border border-ink/10 bg-white/70 p-6"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5 }}
              >
                <span className="font-mono text-[11px]" style={{ color: product.accent }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-2 text-[16px] font-semibold text-ink">{f.step}</p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink/55">{f.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* portable bat launchers */}
      {product.batLaunchers ? (
        <section className="border-t border-white/[0.07] bg-[#0c0c11] py-24 text-white">
          <div className="container-x">
            <SectionHeading
              eyebrow="One-Click BAT Launchers"
              title="Run any interface instantly"
            />
            <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted-dark">
              Extract the portable ZIP archive and launch your preferred workflow directly with Windows batch scripts. Zero installation, zero admin rights, fully offline-ready.
            </p>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {product.batLaunchers.map((b, i) => (
                <motion.div
                  key={b.file}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-all duration-300 hover:border-white/30 hover:bg-white/[0.04]"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05, duration: 0.5 }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[12px] font-semibold text-emerald-300">
                        <TerminalIcon className="h-3.5 w-3.5" />
                        {b.file}
                      </span>
                      <span className="font-mono text-[11px] text-white/35">0{i + 1}</span>
                    </div>
                    <p className="mt-4 text-[16px] font-semibold text-white">{b.title}</p>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted-dark">{b.desc}</p>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
                    <span className="font-mono text-[11px] text-white/40">Double-click to run</span>
                    <span className="text-xs font-semibold" style={{ color: product.accent }}>→</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* technical specs table */}
      {product.technicalSpecs ? (
        <section className="border-t border-white/[0.07] bg-ink py-24 text-white">
          <div className="container-x">
            <SectionHeading
              eyebrow="Hardware & Model Specs"
              title="Technical Specifications"
            />
            <div className="mt-12 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] shadow-2xl">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.04]">
                    <th className="py-4 px-6 font-mono text-[11px] uppercase tracking-wider text-white/45">Property</th>
                    <th className="py-4 px-6 font-mono text-[11px] uppercase tracking-wider text-white/45">Specification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {product.technicalSpecs.map((spec, i) => (
                    <motion.tr
                      key={spec.property}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.04 }}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-4 px-6 font-medium text-white/70">{spec.property}</td>
                      <td className="py-4 px-6 font-mono text-[13px] font-semibold text-white">
                        <span className="inline-block rounded-md border border-white/10 bg-white/5 px-2.5 py-1">
                          {spec.value}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      {/* NEURO Cloud models */}
      {product.cloudModels ? (
        <section className="border-t border-white/[0.07] bg-paper py-24 text-ink">
          <div className="container-x">
            <SectionHeading
              eyebrow="NEURO Cloud Models"
              theme="light"
              title="Verified models built for engineering"
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {product.cloudModels.map((m, i) => (
                <motion.div
                  key={m.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05, duration: 0.45 }}
                  className="flex flex-col justify-between rounded-2xl border border-ink/10 bg-white/80 p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                        style={{ borderColor: `${product.accent}66`, color: product.accent }}
                      >
                        {m.tier} Tier
                      </span>
                      {m.isDefault ? (
                        <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-4 text-[17px] font-semibold text-ink">{m.name}</p>
                    <p className="mt-2 font-mono text-[12px] text-ink/60">{m.spec}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* pricing & token plans */}
      {product.pricingPlans ? (
        <section className="border-t border-white/[0.07] bg-ink py-24 text-white">
          <div className="container-x">
            <SectionHeading
              eyebrow="Pricing & Token Plans"
              title="Flexible cloud plans & non-expiring packs"
            />
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {product.pricingPlans.map((plan, i) => (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.5 }}
                  className={`flex flex-col rounded-2xl border p-7 ${
                    plan.highlighted
                      ? "bg-white/[0.05] shadow-2xl"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                  style={plan.highlighted ? { borderColor: `${product.accent}88` } : undefined}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-2xl font-semibold text-white">{plan.name}</p>
                    {plan.highlighted ? (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink"
                        style={{ background: product.accent }}
                      >
                        Popular
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-4 font-display text-3xl font-bold text-white">{plan.price}</p>
                  <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white/50">Monthly Tokens</span>
                      <span className="font-mono text-white/90">{plan.tokens}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white/50">Rate Limit</span>
                      <span className="font-mono text-white/90">{plan.rateLimit}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {product.tokenPacks ? (
              <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <p className="eyebrow text-white/45">Non-Expiring Token Packs</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {product.tokenPacks.map((pack) => (
                    <div
                      key={pack.name}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{pack.name}</p>
                        <p className="font-mono text-xs text-white/50">{pack.tokens} tokens</p>
                      </div>
                      <span className="font-display text-xl font-bold" style={{ color: product.accent }}>
                        {pack.price}
                      </span>
                    </div>
                  ))}
                </div>
                {product.billingNote ? (
                  <p className="mt-5 text-xs leading-relaxed text-white/45">{product.billingNote}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* keyboard shortcuts & security architecture */}
      {product.shortcuts || product.securityHighlights ? (
        <section className="border-t border-white/[0.07] bg-paper py-24 text-ink">
          <div className="container-x grid gap-12 lg:grid-cols-2">
            {product.shortcuts ? (
              <div>
                <SectionHeading eyebrow="Workflow Speed" theme="light" title="Keyboard shortcuts" />
                <div className="mt-8 overflow-hidden rounded-2xl border border-ink/10 bg-white/80">
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-ink/10">
                      {product.shortcuts.map((s) => (
                        <tr key={s.key}>
                          <td className="py-3.5 px-5">
                            <kbd className="rounded-md border border-ink/15 bg-ink/5 px-2.5 py-1 font-mono text-xs font-semibold text-ink">
                              {s.key}
                            </kbd>
                          </td>
                          <td className="py-3.5 px-5 text-[14px] text-ink/75">{s.action}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {product.securityHighlights ? (
              <div>
                <SectionHeading eyebrow="Security Architecture" theme="light" title="Built for trust" />
                <ul className="mt-8 space-y-3">
                  {product.securityHighlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-xl border border-ink/10 bg-white/80 p-4 text-[14px] leading-relaxed text-ink/75"
                    >
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ background: product.accent }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* roadmap & attribution */}
      {product.roadmap || product.attribution ? (
        <section className="border-t border-white/[0.07] bg-ink py-20 text-white">
          <div className="container-x grid gap-10 lg:grid-cols-2">
            {product.roadmap ? (
              <div>
                <p className="eyebrow text-white/45">Current Roadmap</p>
                <ul className="mt-5 space-y-3">
                  {product.roadmap.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-[14px] leading-relaxed text-white/75"
                    >
                      <span className="font-mono text-xs" style={{ color: product.accent }}>
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {product.attribution ? (
              <div>
                <p className="eyebrow text-white/45">Attribution &amp; Licensing</p>
                <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-6 text-[14px] leading-relaxed text-white/70">
                  {product.attribution}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* AI capabilities + technology */}
      <section className="border-t border-white/[0.07] bg-ink py-24">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <Reveal>
              <p className="eyebrow text-white/45">AI capabilities</p>
              <h2 className="display-lg mt-5 text-[clamp(1.8rem,3.6vw,3rem)]">
                The intelligence inside
              </h2>
            </Reveal>
            <div className="mt-8 space-y-3">
              {product.capabilities.map((c, i) => (
                <motion.div
                  key={c}
                  className="flex items-center gap-4"
                  initial={{ opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: product.accent, boxShadow: `0 0 12px ${product.accent}88` }}
                  />
                  <span className="text-[15px] text-white/80">{c}</span>
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <Reveal>
              <p className="eyebrow text-white/45">Technology</p>
              <h2 className="display-lg mt-5 text-[clamp(1.8rem,3.6vw,3rem)]">Stack</h2>
            </Reveal>
            <div className="mt-8 flex flex-wrap gap-2.5">
              {product.technologies.map((t, i) => (
                <motion.span
                  key={t}
                  className="rounded-full border border-white/12 bg-white/[0.03] px-4 py-2 text-[13px] font-medium text-white/75"
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                >
                  {t}
                </motion.span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* use cases */}
      <section className="bg-ink pb-24 pt-4">
        <div className="container-x">
          <SectionHeading eyebrow="Use cases" title="Where it earns its place" />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {product.useCases.map((u, i) => (
              <Reveal key={u.title} y={24} delay={i * 0.06}>
                <div className="group flex items-start justify-between gap-6 rounded-xl border border-white/10 bg-white/[0.02] p-6 transition-colors duration-500 hover:border-white/25">
                  <div>
                    <p className="text-[16px] font-semibold text-white">{u.title}</p>
                    <p className="mt-2 text-[14px] leading-relaxed text-muted-dark">
                      {u.description}
                    </p>
                  </div>
                  <span
                    className="mt-0.5 h-2 w-2 shrink-0 rounded-full transition-transform duration-500 group-hover:scale-125"
                    style={{ background: product.accent }}
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* other products */}
      <section className="border-t border-white/[0.07] bg-ink pb-28">
        <div className="container-x">
          <Reveal>
            <p className="flex items-center justify-between">
              <span className="eyebrow text-white/45">Continue exploring</span>
              <Link href="/#projects" className="font-mono text-[11px] text-white/40 hover:text-white">
                all →
              </Link>
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {others.map((o) => (
              <motion.div key={o.id} whileHover={{ y: -4 }}>
                <Link
                  href={`/products/${o.id}`}
                  className="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-5 transition-colors duration-300 hover:border-white/25"
                >
                  <span className="font-mono text-[10px] text-white/35">{o.number}</span>
                  <span className="mt-2 text-lg font-semibold text-white">{o.name}</span>
                  <span className="text-[12.5px] text-white/50">{o.tagline}</span>
                  <span
                    className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium"
                    style={{ color: o.accent }}
                  >
                    Open <ArrowUpRight className="h-3 w-3" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Collaborator Access Modal */}
      <CollaboratorModal
        isOpen={collabModalOpen}
        onClose={() => setCollabModalOpen(false)}
        productId={product.id}
        productName={product.name}
        accent={product.accent}
        downloadApiPath={product.downloadUrl || "/api/download/gravity"}
        downloadUrl={
          product.downloadUrl ||
          (product.id === "domcode-llm"
            ? "https://1drv.ms/u/c/A4DE4F83095B15B0/IQBE8mmADSXtS6polDPwwbUmAXJTbzfIjNdAWDn2Z0to1VM?e=korcxj"
            : product.id === "galaxy-vision"
            ? "https://1drv.ms/u/c/A4DE4F83095B15B0/IQBxmNpxxijbRrZxRbr2j7i6AddHgte4YOJ7o-aURM3-nFk?e=v6QdYB"
            : product.id === "electron"
            ? "https://1drv.ms/u/c/A4DE4F83095B15B0/IQDY8K9iXhZkQayEL_CMStd_AU2Kq61gd1RgfIles4t9BrE?e=76ltt3"
            : product.id === "july-llm"
            ? "https://raw.githubusercontent.com/25it038-beep/julyllm/main/july_distribution/installer/start.ps1"
            : "https://1drv.ms/u/c/A4DE4F83095B15B0/IQDBJNvSemwQRIDCxrLUYtxqAURTChIN5YXmYrolDeUgh1U?e=SKWsrl")
        }
        fileName={
          product.id === "domcode-llm"
            ? "DomcodeLLM-Setup.exe"
            : product.id === "galaxy-vision"
            ? "Galaxy-Vision-v1.0.0-Standalone.zip"
            : product.id === "electron"
            ? "Electron-AI-Standalone-NoOllama.zip"
            : product.id === "july-llm"
            ? "start.ps1"
            : "Gravity_LLM_HS_AI_Solutions_Portable.zip"
        }
      />

      {/* Download Companion & OS Alert Modal */}
      <DownloadCompanionModal
        isOpen={downloadCompanionOpen}
        onClose={() => setDownloadCompanionOpen(false)}
        productName={product.name}
        downloadUrl={product.downloadUrl || ""}
        localBackupUrl={
          product.id === "galaxy-vision"
            ? "/downloads/Galaxy-Vision-v1.0.0-Standalone.zip"
            : undefined
        }
        accent={product.accent}
        fileName={
          product.id === "galaxy-vision"
            ? "Galaxy-Vision-v1.0.0-Standalone.zip"
            : `${product.id}-standalone.zip`
        }
        onOpenCollaboratorModal={() => setCollabModalOpen(true)}
      />

      <NeuroCollaborationModal
        isOpen={neuroCollabOpen}
        onClose={() => setNeuroCollabOpen(false)}
        activeType={neuroCollabType}
        onTypeChange={setNeuroCollabType}
      />
    </div>
  );
}
