import type { Metadata } from "next";
import Link from "next/link";
import { ProductsDirectory } from "@/components/company/ProductsDirectory";
import { ArrowUpRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore the complete catalog of AI applications, desktop assistants, developer CLI tools, privacy utilities, and experimental projects built by HS AI Solutions.",
};

export default function ProductsPage() {
  return (
    <div className="bg-[#050608] pt-28 pb-24 text-[#f4f5f7] sm:pt-32 lg:pb-32">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pb-16">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/4 top-0 h-[340px] w-[520px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[130px]"
          aria-hidden="true"
        />

        <div className="container-x relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="eyebrow text-blue-400">Products</p>
            <h1 className="display-xl mt-5 text-[clamp(2.4rem,5vw,4rem)] text-white">
              Software Built to Solve Real Problems.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/64">
              Every desktop application, CLI tool, web platform, and research build in the
              HS AI Solutions ecosystem—organized by domain with accurate development
              statuses and preserved downloads, demos, and documentation.
            </p>
          </div>

          <Link
            href="/solutions"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-white/15 bg-white/[0.02] px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-blue-400/50 hover:text-white lg:self-auto"
          >
            <span>How We Organize Solutions</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Filterable Catalog */}
      <section className="pt-14">
        <div className="container-x">
          <ProductsDirectory />
        </div>
      </section>
    </div>
  );
}
