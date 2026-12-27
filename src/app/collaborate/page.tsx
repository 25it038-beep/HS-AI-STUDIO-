import type { Metadata } from "next";
import Link from "next/link";
import { COLLABORATION_CATEGORIES, COMPANY_INFO } from "@/data/company";
import { InquiryForm } from "@/components/company/InquiryForm";
import { ArrowUpRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Collaborate With Us",
  description:
    "Connect with HS AI Solutions as a student founder, developer, AI researcher, designer, or startup partner to build meaningful technology solutions together.",
};

export default function CollaboratePage() {
  return (
    <div className="bg-[#050608] pt-28 pb-24 text-[#f4f5f7] sm:pt-32 lg:pb-32">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pb-20">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black,transparent)]" />
        <div
          className="pointer-events-none absolute right-1/4 top-0 h-[360px] w-[520px] rounded-full bg-blue-600/12 blur-[130px]"
          aria-hidden="true"
        />

        <div className="container-x relative max-w-4xl">
          <p className="eyebrow text-blue-400">Collaborate With Us</p>
          <h1 className="display-xl mt-5 text-[clamp(2.4rem,5vw,4rem)] text-white">
            Great Solutions Are Built Together.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/65">
            HS AI Solutions welcomes curious builders, researchers, designers, student
            founders, and organizations interested in exploring real problems and building
            thoughtful software together.
          </p>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/50">
            Collaboration here starts with shared curiosity, open technical exchange, and
            practical experimentation. Reaching out begins a conversation—it does not imply
            an offer of employment, equity, funding, or co-founder positions.
          </p>
        </div>
      </section>

      {/* Collaboration Categories */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-20 lg:py-24">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow text-white/45">Ways to Collaborate</p>
            <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
              Who We Enjoy Building With.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {COLLABORATION_CATEGORIES.map((category) => (
              <div
                key={category.number}
                className="flex h-full flex-col rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-7"
              >
                <span className="font-mono text-xs text-blue-400 tabular-nums">
                  {category.number}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">
                  {category.title}
                </h3>
                <p className="mt-2 text-sm font-medium text-white/80">
                  {category.audience}
                </p>

                <div className="mt-5 space-y-4 border-t border-white/[0.07] pt-5 text-sm leading-relaxed">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.15em] text-white/40">
                      Shared Interests
                    </p>
                    <p className="mt-1.5 text-white/62">{category.sharedInterests}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.15em] text-white/40">
                      Opportunities
                    </p>
                    <p className="mt-1.5 text-white/62">{category.opportunities}</p>
                  </div>
                </div>
              </div>
            ))}

            {/* Dedicated card for NEURO specific collaboration */}
            <div className="flex h-full flex-col justify-between rounded-2xl border border-blue-400/25 bg-[#0b101a] p-7">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-blue-400">
                  Open Product Track
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">
                  Contributing Directly to NEURO
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                  Looking to suggest features, report bugs, or contribute directly to our
                  Windows floating desktop assistant? Visit the NEURO product page for its
                  dedicated release notes and technical overview.
                </p>
              </div>
              <Link
                href="/products/neuro"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-blue-300 transition-colors hover:text-white"
              >
                <span>Open NEURO Page</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section className="pt-20 lg:pt-24">
        <div className="container-x">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow text-blue-400">Start Collaborating</p>
              <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
                Let&apos;s Build Something Meaningful.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/64">
                Share a bit about your background, what problems motivate you, and the
                kind of collaboration you have in mind.
              </p>

              <div className="mt-8 space-y-4 border-t border-white/[0.08] pt-6 text-sm text-white/62">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                    Direct Email
                  </p>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="mt-1 inline-block text-white hover:text-blue-300"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                    LinkedIn
                  </p>
                  <a
                    href={COMPANY_INFO.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-white hover:text-blue-300"
                  >
                    <span>Connect on LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <InquiryForm variant="collaborate" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
