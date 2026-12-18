"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { NeuroCollaborationForm } from "@/components/neuro/NeuroCollaborationForm";
import { ArrowUpRight } from "@/components/ui/icons";
import {
  NEURO_DEFAULT_GITHUB_REPO_URL,
  type CollaborationType,
} from "@/lib/neuro-constants";

interface NeuroCollaborationModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeType: CollaborationType;
  onTypeChange: (type: CollaborationType) => void;
  githubRepoUrl?: string | null;
  triggeredByDownload?: boolean;
}

export function NeuroCollaborationModal({
  isOpen,
  onClose,
  activeType,
  onTypeChange,
  githubRepoUrl,
  triggeredByDownload = false,
}: NeuroCollaborationModalProps) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const repoHref = githubRepoUrl || NEURO_DEFAULT_GITHUB_REPO_URL;

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="neuro-collab-backdrop"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="neuro-collab-modal-title"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0b0d12] p-5 text-white shadow-2xl sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                  {triggeredByDownload
                    ? "Download Started · Join NEURO Engineering"
                    : "NEURO Open Engineering Community"}
                </p>
                <h3
                  id="neuro-collab-modal-title"
                  className="mt-1.5 font-display text-xl font-semibold text-white sm:text-2xl"
                >
                  {triggeredByDownload
                    ? "Downloaded NEURO? Let\u2019s create more together."
                    : "LET\u2019S BUILD THE FUTURE TOGETHER."}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Become a collaborator, suggest a feature, or report a bug directly to the HS AI Solutions team.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={repoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[11px] font-medium text-white/80 transition-colors hover:border-white/35 hover:text-white whitespace-nowrap"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close collaboration popup"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-sm text-white/70 transition-colors hover:border-white/35 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Form body */}
            <div className="mt-5">
              <NeuroCollaborationForm
                activeType={activeType}
                onTypeChange={onTypeChange}
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
