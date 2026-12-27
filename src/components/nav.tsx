"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll } from "framer-motion";
import { HsLogo } from "@/components/ui/HsLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/solutions", label: "Solutions" },
  { href: "/products", label: "Products" },
  { href: "/collaborate", label: "Collaborate" },
  { href: "/contact", label: "Contact" },
] as const;

export function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();

  useEffect(() => {
    const unsub = scrollY.on("change", (v) => setScrolled(v > 16));
    return () => unsub();
  }, [scrollY]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || (pathname?.startsWith(`${href}/`) ?? false);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? "border-b border-white/10 bg-[#050608]/88 backdrop-blur-xl"
            : "border-b border-white/[0.04] bg-[#050608]/55 backdrop-blur-md"
        }`}
      >
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap"
            onClick={() => setOpen(false)}
          >
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-[#c8a96a]/30 transition-transform duration-300 group-hover:scale-105">
              <HsLogo className="h-full w-full" />
            </span>
            <span className="font-display text-[15px] font-semibold tracking-tight text-white">
              HS AI Solutions
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition-colors ${
                    active
                      ? "text-white"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {link.label}
                  {active ? (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute inset-x-3.5 bottom-1 h-px bg-gradient-to-r from-blue-400 to-violet-400"
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/contact"
              className="hidden shrink-0 whitespace-nowrap items-center justify-center rounded-lg bg-white px-4 py-2 text-[13px] font-semibold text-[#050608] transition-colors hover:bg-blue-100 lg:inline-flex"
            >
              Let&apos;s Talk
            </Link>

            <button
              type="button"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              className="flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-[5px] rounded-lg border border-white/15 text-white transition-colors hover:border-white/35 lg:hidden"
              onClick={() => setOpen((v) => !v)}
            >
              <span
                className={`h-px w-4 bg-white transition-transform duration-200 ${
                  open ? "translate-y-[3px] rotate-45" : ""
                }`}
              />
              <span
                className={`h-px w-4 bg-white transition-transform duration-200 ${
                  open ? "-translate-y-[3px] -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-40 flex flex-col bg-[#050608] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40" />
            <nav
              aria-label="Mobile navigation"
              className="container-x relative mt-24 flex flex-1 flex-col overflow-y-auto pb-8"
            >
              {NAV_LINKS.map((link, i) => {
                const active = isActive(link.href);
                return (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 + i * 0.04, duration: 0.28 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-baseline justify-between border-b border-white/[0.08] py-5 transition-colors ${
                        active ? "text-white" : "text-white/65 hover:text-white"
                      }`}
                    >
                      <span className="font-display text-2xl font-medium tracking-tight">
                        {link.label}
                      </span>
                      <span className="font-mono text-xs text-white/35">
                        0{i + 1}
                      </span>
                    </Link>
                  </motion.div>
                );
              })}

              <div className="mt-8">
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-white px-5 py-3.5 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
                >
                  Let&apos;s Talk
                </Link>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
