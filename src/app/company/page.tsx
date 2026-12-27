import Link from "next/link";
import {
  COMPANY_INFO,
  INTRO_PRINCIPLES,
  TECHNOLOGY_FOCUS,
  getFeaturedProducts,
} from "@/data/company";
import { SystemsVisual } from "@/components/company/SystemsVisual";
import { ApproachTimeline } from "@/components/company/ApproachTimeline";
import { ProductCard } from "@/components/company/ProductCard";
import { CliToolsPill } from "@/components/cli-tools-pill";
import { ArrowUpRight } from "@/components/ui/icons";

export default function CompanyPage() {
  const featuredProducts = getFeaturedProducts();

  return (
    <div className="bg-[#050608] text-[#f4f5f7]">
      {/* 1. HERO */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/4 top-0 h-[420px] w-[640px] -translate-x-1/2 rounded-full bg-blue-600/12 blur-[140px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-1/3 h-[380px] w-[520px] rounded-full bg-violet-600/10 blur-[140px]"
          aria-hidden="true"
        />

        <div className="container-x relative">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <p className="eyebrow text-blue-400">HS AI Solutions</p>

              <h1 className="display-xl mt-5 text-[clamp(2.5rem,5vw,4.25rem)] text-white">
                {COMPANY_INFO.tagline}
              </h1>

              <p className="mt-5 font-display text-lg font-medium tracking-tight text-white/85 sm:text-xl">
                {COMPANY_INFO.slogan}
              </p>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/62 sm:text-[17px]">
                {COMPANY_INFO.heroDescription}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/solutions"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100 sm:h-[52px]"
                >
                  <span>Explore Our Solutions</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/collaborate"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-white/15 bg-white/[0.02] px-6 text-sm font-medium text-white transition-colors hover:border-white/35 hover:bg-white/[0.05] sm:h-[52px]"
                >
                  Collaborate With Us
                </Link>

                <CliToolsPill />
              </div>

              <p className="mt-7 text-xs font-mono tracking-wide text-white/40">
                Independent AI &amp; Technology Company · Software · Developer Tools · Automation
              </p>
            </div>

            <div className="lg:col-span-6">
              <SystemsVisual />
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTRODUCTION */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-24 lg:py-28">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="eyebrow text-white/45">Philosophy</p>
              <h2 className="display-lg mt-4 text-3xl text-white sm:text-4xl lg:text-5xl">
                Technology Begins With a Problem.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-base leading-relaxed text-white/64">
                At HS AI Solutions, we believe meaningful innovation begins by understanding the
                problems that matter. Our approach combines engineering, research and intelligent
                technologies to create practical solutions.
              </p>
            </div>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {INTRO_PRINCIPLES.map((principle) => (
              <div
                key={principle.number}
                className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-7"
              >
                <span className="font-mono text-xs text-blue-400 tabular-nums">
                  {principle.number}
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-white">
                  {principle.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/62">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. OUR APPROACH */}
      <section className="border-b border-white/[0.07] bg-[#050608] py-24 lg:py-28">
        <div className="container-x">
          <div className="mb-14 max-w-2xl">
            <p className="eyebrow text-blue-400">Our Approach</p>
            <h2 className="display-lg mt-4 text-3xl text-white sm:text-4xl lg:text-5xl">
              From Real Challenge to Working Impact.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/62">
              Every system we build moves through a disciplined cycle: understanding the
              problem deeply, evaluating technical trade-offs, engineering cleanly, and
              refining based on real use.
            </p>
          </div>

          <ApproachTimeline />
        </div>
      </section>

      {/* 4. FEATURED SOLUTIONS */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-24 lg:py-28">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow text-white/45">Featured Solutions</p>
              <h2 className="display-lg mt-4 text-3xl text-white sm:text-4xl lg:text-5xl">
                Built to Solve Specific Problems.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/62">
                Selected desktop applications, developer tools, multimodal systems, and web
                platforms built by HS AI Solutions.
              </p>
            </div>

            <Link
              href="/products"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-white/15 bg-white/[0.02] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-blue-400/50 hover:text-blue-200 sm:self-auto"
            >
              <span>Explore All Products</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        </div>
      </section>

      {/* 5. TECHNOLOGY FOCUS */}
      <section className="border-b border-white/[0.07] bg-[#050608] py-24 lg:py-28">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow text-violet-400">Technology Focus</p>
            <h2 className="display-lg mt-4 text-3xl text-white sm:text-4xl lg:text-5xl">
              Scope Beyond a Single Category.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/62">
              Our work spans AI systems, software engineering, developer infrastructure,
              automation, research, and practical digital products.
            </p>
          </div>

          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
            {TECHNOLOGY_FOCUS.map((area) => (
              <div
                key={area.number}
                className="flex flex-col bg-[#080a0f] p-7 transition-colors hover:bg-[#0c0f16]"
              >
                <span className="font-mono text-xs text-white/35 tabular-nums">
                  {area.number}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">
                  {area.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/60">
                  {area.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. COLLABORATION */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-24 lg:py-28">
        <div className="container-x">
          <div className="rounded-2xl border border-white/[0.09] bg-[#0b0d12] p-8 sm:p-12 lg:p-16">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <p className="eyebrow text-blue-400">Collaborate</p>
                <h2 className="display-lg mt-4 text-3xl text-white sm:text-4xl lg:text-5xl">
                  Great Solutions Are Built Together.
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/64">
                  We believe ambitious ideas become stronger when talented people work together.
                  We welcome founders, developers, researchers, designers and technology
                  enthusiasts who want to build meaningful solutions.
                </p>
              </div>

              <div className="flex lg:col-span-4 lg:justify-end">
                <Link
                  href="/collaborate"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
                >
                  <span>Become a Collaborator</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CLOSING CTA */}
      <section className="relative overflow-hidden bg-[#050608] py-28 lg:py-36">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[120px]"
          aria-hidden="true"
        />

        <div className="container-x relative flex flex-col items-center text-center">
          <p className="eyebrow text-white/45">{COMPANY_INFO.name}</p>
          <h2 className="display-xl mt-5 max-w-3xl text-4xl text-white sm:text-5xl lg:text-6xl">
            Have a Problem Worth Solving?
          </h2>
          <p className="mt-5 max-w-xl text-lg text-white/65">
            Let&apos;s turn your challenge into an opportunity.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-7 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
            >
              <span>Start a Conversation</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/about"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-white/15 px-7 text-sm font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
            >
              Learn About Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
