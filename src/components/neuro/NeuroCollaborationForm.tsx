"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { NEURO_COLLAB_AREAS, type CollaborationType } from "@/lib/neuro-constants";

interface NeuroCollaborationFormProps {
  activeType: CollaborationType;
  onTypeChange: (type: CollaborationType) => void;
}

const TYPE_LABELS: Record<CollaborationType, { label: string; promptLabel: string; placeholder: string }> = {
  collaborator: {
    label: "Become a Collaborator",
    promptLabel: "Contribution Idea",
    placeholder:
      "Describe what you would like to build or improve in NEURO (e.g., new Playwright workflow agent, voice worker optimization, UI refinements)...",
  },
  feature: {
    label: "Suggest a Feature",
    promptLabel: "Feature Suggestion",
    placeholder:
      "Describe the capability or workflow you want NEURO to support, including how it fits into the floating notch experience...",
  },
  bug: {
    label: "Report a Bug",
    promptLabel: "Bug Details & Reproduction Steps",
    placeholder:
      "Share your Windows version, what happened, steps to reproduce, and any error details observed...",
  },
};

export function NeuroCollaborationForm({
  activeType,
  onTypeChange,
}: NeuroCollaborationFormProps) {
  const reduce = useReducedMotion();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [skills, setSkills] = useState("");
  const [areaOfInterest, setAreaOfInterest] = useState<string>(NEURO_COLLAB_AREAS[0]);
  const [contributionIdea, setContributionIdea] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [companyWebsite, setCompanyWebsite] = useState(""); // Anti-spam honeypot

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    requestId: string;
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (githubUrl.trim() && !githubUrl.trim().startsWith("https://")) {
      setErrorMsg("GitHub profile URL must begin with https://.");
      return;
    }
    if (skills.trim().length < 2) {
      setErrorMsg("Please list your technical skills.");
      return;
    }
    if (contributionIdea.trim().length < 10) {
      setErrorMsg("Please share at least 10 characters describing your contribution idea or report.");
      return;
    }
    if (introduction.trim().length < 10) {
      setErrorMsg("Please write a short introduction (at least 10 characters).");
      return;
    }
    if (!consentGiven) {
      setErrorMsg("Please confirm consent so HS AI Solutions can contact you about your request.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/neuro/collaborate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeType,
          fullName: fullName.trim(),
          email: email.trim(),
          githubUrl: githubUrl.trim() || undefined,
          skills: skills.trim(),
          areaOfInterest,
          contributionIdea: contributionIdea.trim(),
          introduction: introduction.trim(),
          consentGiven,
          companyWebsite,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not submit your request. Please check your details and try again.");
      }

      setSuccessData({
        requestId: data.requestId,
        message: data.message,
      });
      setFullName("");
      setEmail("");
      setGithubUrl("");
      setSkills("");
      setContributionIdea("");
      setIntroduction("");
      setConsentGiven(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed. Please try again.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successData) {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-6 sm:p-8"
      >
        <p className="font-mono text-xs uppercase tracking-wider text-emerald-300">
          Request Received · Pending Team Review
        </p>
        <h4 className="mt-2 font-display text-2xl font-semibold text-white">
          Thank you for contributing to NEURO.
        </h4>
        <p className="mt-3 text-sm leading-relaxed text-white/80">
          {successData.message}
        </p>
        <p className="mt-3 font-mono text-xs text-white/50 tabular-nums">
          Reference ID: {successData.requestId}
        </p>
        <p className="mt-2 text-xs text-white/55">
          All collaboration requests are reviewed manually by the HS AI Solutions team before onboarding or repository access is granted.
        </p>
        <button
          type="button"
          onClick={() => setSuccessData(null)}
          className="mt-6 inline-flex items-center justify-center rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/45 hover:bg-white/5 whitespace-nowrap"
        >
          Submit Another Request
        </button>
      </motion.div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-white/10 bg-[#111319]/90 p-6 backdrop-blur-xl sm:p-8"
    >
      {/* Mode selector tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1.5">
        {(["collaborator", "feature", "bug"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setErrorMsg(null);
              onTypeChange(t);
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeType === t
                ? "bg-white text-black font-semibold"
                : "text-white/65 hover:text-white"
            }`}
          >
            {TYPE_LABELS[t].label}
          </button>
        ))}
      </div>

      {/* Anti-spam honeypot (hidden from human visitors) */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="neuro-company-website">Website</label>
        <input
          id="neuro-company-website"
          name="companyWebsite"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={companyWebsite}
          onChange={(e) => setCompanyWebsite(e.target.value)}
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="neuro-full-name"
            className="block text-xs font-medium text-white/75"
          >
            Full Name <span className="text-sky-400">*</span>
          </label>
          <input
            id="neuro-full-name"
            type="text"
            required
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
          />
        </div>

        <div>
          <label
            htmlFor="neuro-email"
            className="block text-xs font-medium text-white/75"
          >
            Email Address <span className="text-sky-400">*</span>
          </label>
          <input
            id="neuro-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="neuro-github-url"
            className="block text-xs font-medium text-white/75"
          >
            GitHub Profile URL <span className="text-white/40">(Optional)</span>
          </label>
          <input
            id="neuro-github-url"
            type="url"
            maxLength={240}
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/username"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
          />
        </div>

        <div>
          <label
            htmlFor="neuro-area"
            className="block text-xs font-medium text-white/75"
          >
            Area of Interest <span className="text-sky-400">*</span>
          </label>
          <select
            id="neuro-area"
            value={areaOfInterest}
            onChange={(e) => setAreaOfInterest(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0c0e13] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-sky-400"
          >
            {NEURO_COLLAB_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor="neuro-skills"
          className="block text-xs font-medium text-white/75"
        >
          Technical Skills <span className="text-sky-400">*</span>
        </label>
        <input
          id="neuro-skills"
          type="text"
          required
          maxLength={300}
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="TypeScript, Electron, Playwright, Python, NVIDIA NIM, UI/UX..."
          className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
        />
      </div>

      <div className="mt-4">
        <label
          htmlFor="neuro-idea"
          className="block text-xs font-medium text-white/75"
        >
          {TYPE_LABELS[activeType].promptLabel} <span className="text-sky-400">*</span>
        </label>
        <textarea
          id="neuro-idea"
          rows={3}
          required
          maxLength={1500}
          value={contributionIdea}
          onChange={(e) => setContributionIdea(e.target.value)}
          placeholder={TYPE_LABELS[activeType].placeholder}
          className="mt-1.5 w-full resize-y rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
        />
      </div>

      <div className="mt-4">
        <label
          htmlFor="neuro-intro"
          className="block text-xs font-medium text-white/75"
        >
          Short Introduction <span className="text-sky-400">*</span>
        </label>
        <textarea
          id="neuro-intro"
          rows={2}
          required
          maxLength={1000}
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
          placeholder="Briefly share your background and what excites you about desktop AI and automation..."
          className="mt-1.5 w-full resize-y rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-sky-400"
        />
      </div>

      <div className="mt-4">
        <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-white/70">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 bg-black/60 accent-sky-400"
          />
          <span>
            I consent to be contacted by HS AI Solutions regarding my NEURO collaboration request. My contact details will not be published publicly.
          </span>
        </label>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-white/45">
          Submissions are validated server-side and reviewed by the HS AI Solutions team.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
        >
          {isSubmitting ? "Submitting Request..." : "Submit Collaboration Request"}
        </button>
      </div>
    </form>
  );
}
