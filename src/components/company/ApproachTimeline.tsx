"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { APPROACH_STAGES } from "@/data/company";

export function ApproachTimeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const reduce = useReducedMotion();

  return (
    <div className="space-y-8">
      {/* Desktop horizontal interactive track */}
      <div className="hidden lg:block">
        <div className="relative mb-6">
          <div className="h-px w-full bg-white/10" aria-hidden="true" />
          <motion.div
            className="absolute left-0 top-0 h-px bg-gradient-to-r from-blue-500 to-violet-500"
            animate={{
              width: `${((activeIndex + 1) / APPROACH_STAGES.length) * 100}%`,
            }}
            transition={reduce ? { duration: 0 } : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          />
        </div>

        <div className="grid grid-cols-5 gap-4">
          {APPROACH_STAGES.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isPassed = idx <= activeIndex;

            return (
              <motion.button
                key={item.stage}
                type="button"
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className={`group flex h-full flex-col rounded-xl border p-5 text-left transition-colors ${
                  isActive
                    ? "border-blue-400/40 bg-[#0d111b]"
                    : "border-white/[0.08] bg-[#0a0c11] hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isPassed ? "text-blue-400" : "text-white/40"
                    }`}
                  >
                    {item.number}
                  </span>
                  {idx < APPROACH_STAGES.length - 1 ? (
                    <span className="font-mono text-xs text-white/25" aria-hidden="true">
                      →
                    </span>
                  ) : null}
                </div>

                <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-white">
                  {item.stage}
                </h3>
                <p className="mt-1.5 text-xs font-medium text-blue-300/90">
                  {item.headline}
                </p>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/60">
                  {item.description}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Tablet & mobile vertical timeline */}
      <div className="space-y-4 lg:hidden">
        {APPROACH_STAGES.map((item, idx) => (
          <motion.div
            key={item.stage}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: idx * 0.04 }}
            className="flex gap-4 rounded-xl border border-white/[0.08] bg-[#0b0d12] p-5"
          >
            <div className="flex flex-col items-center">
              <span className="font-mono text-xs text-blue-400 tabular-nums">
                {item.number}
              </span>
              {idx < APPROACH_STAGES.length - 1 ? (
                <span className="mt-2 h-full w-px bg-white/10" aria-hidden="true" />
              ) : null}
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold tracking-tight text-white">
                {item.stage}
              </h3>
              <p className="mt-1 text-xs font-medium text-blue-300/90">
                {item.headline}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                {item.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
