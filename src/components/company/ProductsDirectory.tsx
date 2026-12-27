"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { products } from "@/data/products";
import {
  INTERACTIVE_LABS,
  PRODUCT_FILTER_CATEGORIES,
  getProductFilterCategories,
  type ProductFilterCategory,
} from "@/data/company";
import { ProductCard } from "@/components/company/ProductCard";
import { CliToolsPill } from "@/components/cli-tools-pill";
import { ArrowUpRight } from "@/components/ui/icons";

export function ProductsDirectory() {
  const [selectedCategory, setSelectedCategory] = useState<ProductFilterCategory>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" ||
        getProductFilterCategories(product.id).includes(selectedCategory);

      if (!matchesCategory) return false;
      if (!q) return true;

      return (
        product.name.toLowerCase().includes(q) ||
        product.tagline.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, query]);

  return (
    <div className="space-y-20">
      {/* Filter toolbar */}
      <div className="space-y-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap gap-2"
          >
            {PRODUCT_FILTER_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? "border-blue-400/50 bg-blue-500/15 text-white"
                      : "border-white/10 bg-[#0b0d12] text-white/60 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full rounded-lg border border-white/12 bg-[#0b0d12] px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none transition-colors focus:border-blue-400/60 sm:w-56"
            />
            <CliToolsPill />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs font-mono text-white/45">
          <span>
            Showing <span className="text-white tabular-nums">{filtered.length}</span> of{" "}
            <span className="tabular-nums">{products.length}</span> products
          </span>
          {selectedCategory !== "All" || query.trim() ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setQuery("");
              }}
              className="text-blue-400 transition-colors hover:text-blue-300"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0d12] px-6 py-16 text-center">
          <p className="font-display text-lg font-medium text-white">
            No matching products found
          </p>
          <p className="mt-2 text-sm text-white/55">
            Try clearing your search query or switching to a different category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setQuery("");
            }}
            className="mt-5 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:border-white/35"
          >
            Show all products
          </button>
        </div>
      )}

      {/* Interactive Labs & Experiences */}
      <section className="border-t border-white/[0.08] pt-16">
        <div className="max-w-2xl">
          <p className="eyebrow text-blue-400">Interactive Labs</p>
          <h2 className="display-lg mt-3 text-3xl text-white sm:text-4xl">
            Experiments &amp; Experiences
          </h2>
          <p className="mt-3 text-base leading-relaxed text-white/62">
            Alongside our core AI and software applications, HS AI Solutions publishes
            interactive terminal, web, and 3D explorations.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {INTERACTIVE_LABS.map((lab) => (
            <Link
              key={lab.href}
              href={lab.href}
              className="group flex h-full flex-col rounded-xl border border-white/[0.08] bg-[#0b0d12] p-5 transition-colors hover:border-white/25"
            >
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
                {lab.category}
              </span>
              <h3 className="mt-2.5 font-display text-lg font-semibold tracking-tight text-white group-hover:text-blue-300">
                {lab.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-white/60">
                {lab.description}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-white/85 group-hover:text-white">
                {lab.cta}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
