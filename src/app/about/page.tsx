import type { Metadata } from "next";
import Link from "next/link";
import {
  ABOUT_VALUES,
  COMPANY_INFO,
  ENGINEERING_PROCESS_DETAIL,
} from "@/data/company";
import { ArrowUpRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about HS AI Solutions — our story, mission, vision, philosophy, values, and engineering approach to solving real-world problems through practical technology.",
};

export default function AboutPage() {
  return (
    <div className="bg-[#050608] pt-28 pb-24 text-[#f4f5f7] sm:pt-32 lg:pb-32">
      {/* Page Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pb-20">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/3 top-0 h-[360px] w-[540px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[130px]"
          aria-hidden="true"
        />

        <div className="container-x relative max-w-4xl">
          <p className="eyebrow text-blue-400">About {COMPANY_INFO.name}</p>
          <h1 className="display-xl mt-5 text-[clamp(2.4rem,5vw,4rem)] text-white">
            Engineering Practical Answers to Real-World Challenges.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/65">
            {COMPANY_INFO.name} is an independent AI and technology company focused on
            understanding meaningful problems and building dependable software, intelligent
            systems, and developer tools that make complicated work simpler.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-20 lg:py-24">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-white/45">Our Story</p>
            <h2 className="display-lg mt-3 text-3xl text-white">
              Started from curiosity and frustration with unnecessary complexity.
            </h2>
          </div>

          <div className="space-y-5 text-base leading-relaxed text-white/66 lg:col-span-8">
            <p>
              HS AI Solutions grew from a straightforward observation: too much modern
              software optimizes for spectacle instead of solving the problems people
              actually face. Running capable AI tools often meant wrestling with complex
              setup scripts, paying ongoing cloud costs, or sending private documents to
              external servers.
            </p>
            <p>
              We set out to take a different path—building self-contained desktop
              applications, fast command-line utilities, privacy-aware automation tools, and
              focused web platforms that respect users&apos; hardware, time, and data.
            </p>
            <p>
              Rather than limiting ourselves to a single category or chatbot interface, we
              approach technology broadly across artificial intelligence, software
              engineering, developer tooling, intelligent automation, and research. Every
              product in our ecosystem begins with one question: what concrete problem does
              this make easier to solve?
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Philosophy */}
      <section className="border-b border-white/[0.07] bg-[#050608] py-20 lg:py-24">
        <div className="container-x grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-blue-400">
              Our Mission
            </p>
            <p className="mt-5 font-display text-xl font-medium leading-snug text-white">
              To identify meaningful challenges and engineer accessible, intelligent and
              practical technology solutions.
            </p>
          </div>

          <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-violet-400">
              Our Vision
            </p>
            <p className="mt-5 font-display text-xl font-medium leading-snug text-white">
              To become a technology organisation that creates meaningful impact through
              intelligent products, research and engineering.
            </p>
          </div>

          <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/55">
              Our Philosophy
            </p>
            <p className="mt-5 font-display text-xl font-medium leading-snug text-white">
              Technology should not exist simply to demonstrate what is possible. It should
              exist to solve what matters.
            </p>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-20 lg:py-24">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow text-white/45">Our Values</p>
            <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
              Principles That Guide Every Build.
            </h2>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
            {ABOUT_VALUES.map((val) => (
              <div key={val.number} className="bg-[#0b0d12] p-7">
                <span className="font-mono text-xs text-blue-400 tabular-nums">
                  {val.number}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">
                  {val.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/62">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Approach */}
      <section className="border-b border-white/[0.07] bg-[#050608] py-20 lg:py-24">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow text-blue-400">Our Engineering Approach</p>
            <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
              How We Take a Problem From Concept to Software.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/62">
              Each release follows an iterative engineering workflow grounded in clear
              constraints, real testing, and honest trade-offs.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {ENGINEERING_PROCESS_DETAIL.map((phase) => (
              <div
                key={phase.step}
                className="flex flex-col rounded-xl border border-white/[0.08] bg-[#0b0d12] p-6"
              >
                <span className="font-mono text-xs text-white/40 tabular-nums">
                  Stage {phase.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-white">
                  {phase.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/62">
                  {phase.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="pt-20">
        <div className="container-x flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/[0.09] bg-[#0b0d12] p-8 sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="display-lg text-2xl text-white sm:text-3xl">
              Interested in what we are building?
            </h2>
            <p className="mt-2 text-sm text-white/62 sm:text-base">
              Explore our shipped applications or reach out to collaborate on the next problem.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
            >
              <span>View Products</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/collaborate"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35"
            >
              <span>Collaborate</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
