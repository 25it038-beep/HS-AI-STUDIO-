import type { Metadata } from "next";
import Link from "next/link";
import {
  SOLUTION_CATEGORIES,
  getProductDisplayStatus,
  getProductsByIds,
} from "@/data/company";
import { ArrowUpRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Solutions",
  description:
    "Explore how HS AI Solutions addresses real-world technical challenges across AI & Machine Intelligence, Software Development, Developer Tools, Intelligent Automation, and Research.",
};

export default function SolutionsPage() {
  return (
    <div className="bg-[#050608] pt-28 pb-24 text-[#f4f5f7] sm:pt-32 lg:pb-32">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pb-20">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black,transparent)]" />
        <div
          className="pointer-events-none absolute right-1/4 top-0 h-[360px] w-[520px] rounded-full bg-violet-600/10 blur-[130px]"
          aria-hidden="true"
        />

        <div className="container-x relative max-w-4xl">
          <p className="eyebrow text-blue-400">Solutions</p>
          <h1 className="display-xl mt-5 text-[clamp(2.4rem,5vw,4rem)] text-white">
            Capabilities Organized Around Real Problems.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/65">
            Every area below connects specific challenges with the technical architectures
            we explore and the working products we have built.
          </p>

          <nav
            aria-label="Solution categories"
            className="mt-10 flex flex-wrap gap-2.5"
          >
            {SOLUTION_CATEGORIES.map((category) => (
              <a
                key={category.id}
                href={`#${category.id}`}
                className="rounded-lg border border-white/10 bg-[#0b0d12] px-3.5 py-2 text-xs font-medium text-white/70 transition-colors hover:border-blue-400/45 hover:text-white"
              >
                <span className="mr-2 font-mono text-white/35">{category.number}</span>
                {category.title}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Capability Sections */}
      <div className="divide-y divide-white/[0.07]">
        {SOLUTION_CATEGORIES.map((category) => {
          const relatedProducts = getProductsByIds(category.productIds);

          return (
            <section
              key={category.id}
              id={category.id}
              className="py-20 lg:py-24"
            >
              <div className="container-x">
                <div className="grid gap-12 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <span className="font-mono text-xs text-blue-400 tabular-nums">
                      Area {category.number}
                    </span>
                    <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
                      {category.title}
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-white/65">
                      {category.summary}
                    </p>

                    <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#0b0d12] p-5">
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45">
                        Technical Approach
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                        {category.technicalApproach}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-8 lg:col-span-7">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <div className="rounded-xl border border-white/[0.08] bg-[#0b0d12] p-6">
                        <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45">
                          Problems Addressed
                        </h3>
                        <ul className="mt-4 space-y-3">
                          {category.problemsAddressed.map((problem) => (
                            <li
                              key={problem}
                              className="flex gap-2.5 text-sm leading-relaxed text-white/70"
                            >
                              <span
                                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-400"
                                aria-hidden="true"
                              />
                              <span>{problem}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl border border-white/[0.08] bg-[#0b0d12] p-6">
                        <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45">
                          Possible Applications
                        </h3>
                        <ul className="mt-4 space-y-3">
                          {category.applications.map((app) => (
                            <li
                              key={app}
                              className="flex gap-2.5 text-sm leading-relaxed text-white/70"
                            >
                              <span
                                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-400"
                                aria-hidden="true"
                              />
                              <span>{app}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {relatedProducts.length > 0 ? (
                      <div>
                        <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/45">
                          Relevant Existing Products
                        </h3>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {relatedProducts.map((product) => (
                            <Link
                              key={product.id}
                              href={`/products/${product.id}`}
                              className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#080a0f] px-4 py-3.5 transition-colors hover:border-blue-400/40 hover:bg-[#0d111a]"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-display text-sm font-semibold text-white group-hover:text-blue-300">
                                  {product.name}
                                </p>
                                <p className="truncate text-xs text-white/45">
                                  {getProductDisplayStatus(product)}
                                </p>
                              </div>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/40 transition-colors group-hover:text-blue-300" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <section className="border-t border-white/[0.07] pt-20">
        <div className="container-x flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/[0.09] bg-[#0b0d12] p-8 sm:p-12 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="display-lg text-2xl text-white sm:text-3xl">
              Have a technical challenge to discuss?
            </h2>
            <p className="mt-2 text-sm text-white/62 sm:text-base">
              Share your problem or idea with us to explore whether one of our tools or a
              collaborative experiment makes sense.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
            >
              <span>Start a Conversation</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35"
            >
              <span>Browse All Products</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
