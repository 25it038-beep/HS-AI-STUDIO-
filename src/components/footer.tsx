"use client";

import Link from "next/link";
import { ArrowUpRight } from "@/components/ui/icons";
import { HsLogo } from "@/components/ui/HsLogo";
import { PuzzleCubeTurns } from "@/components/puzzle-cube-turns";
import { COMPANY_INFO } from "@/data/company";

const COMPANY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/solutions", label: "Solutions" },
  { href: "/products", label: "Products" },
  { href: "/collaborate", label: "Collaborate" },
  { href: "/contact", label: "Contact" },
] as const;

const SOLUTION_LINKS = [
  { href: "/solutions#ai-machine-intelligence", label: "AI & Machine Intelligence" },
  { href: "/solutions#software-application-development", label: "Software & Applications" },
  { href: "/solutions#developer-tools-platforms", label: "Developer Tools & Platforms" },
  { href: "/solutions#intelligent-automation", label: "Intelligent Automation" },
  { href: "/solutions#research-experimental", label: "Research & Experiments" },
] as const;

const PRODUCT_LINKS = [
  { href: "/products/neuro", label: "NEURO" },
  { href: "/products/july-llm", label: "July LLM" },
  { href: "/products/gravity-llm", label: "Gravity LLM" },
  { href: "/products/galaxy-vision", label: "Galaxy Vision" },
  { href: "/products/phishing-defence", label: "Phishing Defence" },
  { href: "/products/lumina", label: "Lumina" },
  { href: "/journey", label: "Endless Journey v2" },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050608]">
      <div className="container-x py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-[#c8a96a]/30">
                <HsLogo className="h-full w-full" />
              </span>
              <span className="font-display text-[15px] font-semibold tracking-tight text-white">
                {COMPANY_INFO.name}
              </span>
            </Link>

            <p className="mt-4 max-w-xs text-sm font-medium text-white/90">
              {COMPANY_INFO.tagline}
            </p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/55">
              {COMPANY_INFO.philosophy}
            </p>

            <div className="mt-6">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-4 py-2 text-xs font-medium text-white/85 transition-colors hover:border-blue-400/50 hover:text-white"
              >
                Start a Conversation
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">
                Company
              </h3>
              <ul className="mt-4 space-y-2.5">
                {COMPANY_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">
                Solutions
              </h3>
              <ul className="mt-4 space-y-2.5">
                {SOLUTION_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">
                Products
              </h3>
              <ul className="mt-4 space-y-2.5">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-400 transition-colors hover:text-blue-300"
                  >
                    All Products
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">
                Connect
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/65">
                <li>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </li>
                <li>
                  <a
                    href={COMPANY_INFO.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-white"
                  >
                    LinkedIn
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <a
                    href={COMPANY_INFO.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-white"
                  >
                    GitHub
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <a
                    href={COMPANY_INFO.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-white"
                  >
                    Portfolio
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <PuzzleCubeTurns />

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.08] pt-6 text-xs text-white/40 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {COMPANY_INFO.name}. {COMPANY_INFO.positioning}.
          </p>
          <p className="text-white/35">{COMPANY_INFO.slogan}</p>
        </div>
      </div>
    </footer>
  );
}
