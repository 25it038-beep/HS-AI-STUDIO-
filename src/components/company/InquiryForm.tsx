"use client";

import { useState, type FormEvent } from "react";
import { COMPANY_INFO } from "@/data/company";

type FormVariant = "contact" | "collaborate";

interface InquiryFormProps {
  variant: FormVariant;
  defaultInterest?: string;
}

interface FormState {
  fullName: string;
  email: string;
  portfolio: string;
  organisation: string;
  expertise: string;
  interest: string;
  subject: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const COLLAB_INTEREST_OPTIONS = [
  "Student Founders",
  "Developers & Engineers",
  "AI Researchers",
  "Designers & Product Builders",
  "Startup & Industry Partnerships",
];

const CONTACT_TOPIC_OPTIONS = [
  "General Enquiry",
  "Project Discussion",
  "Collaboration Enquiry",
  "Partnership Opportunity",
];

function isValidOptionalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function InquiryForm({ variant, defaultInterest }: InquiryFormProps) {
  const isCollab = variant === "collaborate";

  const [form, setForm] = useState<FormState>({
    fullName: "",
    email: "",
    portfolio: "",
    organisation: "",
    expertise: "",
    interest:
      defaultInterest ??
      (isCollab ? COLLAB_INTEREST_OPTIONS[1] : CONTACT_TOPIC_OPTIONS[0]),
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [preparedBody, setPreparedBody] = useState<string | null>(null);
  const [preparedSubject, setPreparedSubject] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const update = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};

    if (form.fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (isCollab && !isValidOptionalUrl(form.portfolio)) {
      next.portfolio = "Please enter a valid link (e.g. https://linkedin.com/...).";
    }
    if (isCollab && form.expertise.trim().length < 2) {
      next.expertise = "Please share your primary area of expertise.";
    }
    if (form.message.trim().length < 15) {
      next.message = "Please include at least 15 characters describing your message.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const subjectLine = isCollab
      ? `[HS AI Solutions Collaboration] ${form.interest} — ${form.fullName.trim()}`
      : `[HS AI Solutions] ${form.interest}${form.subject.trim() ? ` — ${form.subject.trim()}` : ""}`;

    const lines = [
      isCollab
        ? "Collaboration Enquiry — HS AI Solutions"
        : "Website Enquiry — HS AI Solutions",
      "",
      `Full name: ${form.fullName.trim()}`,
      `Email: ${form.email.trim()}`,
    ];

    if (isCollab) {
      if (form.portfolio.trim()) lines.push(`LinkedIn / Portfolio: ${form.portfolio.trim()}`);
      if (form.organisation.trim()) lines.push(`Organisation / Startup: ${form.organisation.trim()}`);
      lines.push(`Area of expertise: ${form.expertise.trim()}`);
      lines.push(`Collaboration interest: ${form.interest}`);
    } else {
      lines.push(`Enquiry type: ${form.interest}`);
      if (form.subject.trim()) lines.push(`Subject: ${form.subject.trim()}`);
    }

    lines.push("", "Message:", form.message.trim());

    setPreparedSubject(subjectLine);
    setPreparedBody(lines.join("\n"));
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!preparedBody) return;
    const text = `To: ${COMPANY_INFO.email}\nSubject: ${preparedSubject}\n\n${preparedBody}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const mailtoHref = preparedBody
    ? `mailto:${COMPANY_INFO.email}?subject=${encodeURIComponent(
        preparedSubject
      )}&body=${encodeURIComponent(preparedBody)}`
    : `mailto:${COMPANY_INFO.email}`;

  if (preparedBody) {
    return (
      <div className="rounded-2xl border border-blue-400/25 bg-[#0b0e16] p-6 sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-400">
          Ready to Send
        </p>
        <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
          Your message is prepared
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          This site does not send messages automatically through an external mail relay.
          To complete delivery, open your email client below or copy the formatted message
          and send it directly to{" "}
          <a
            href={`mailto:${COMPANY_INFO.email}`}
            className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:text-blue-300"
          >
            {COMPANY_INFO.email}
          </a>
          .
        </p>

        <pre className="mt-6 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#050608] p-4 font-mono text-xs leading-relaxed text-white/80">
          {`Subject: ${preparedSubject}\n\n${preparedBody}`}
        </pre>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={mailtoHref}
            className="inline-flex items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
          >
            Open in Email App
          </a>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/30 hover:bg-white/[0.06]"
          >
            {copied ? "Copied to Clipboard" : "Copy Message"}
          </button>
          <button
            type="button"
            onClick={() => setPreparedBody(null)}
            className="inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white/55 transition-colors hover:text-white"
          >
            Edit Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${variant}-fullName`}
            className="block text-xs font-medium text-white/75"
          >
            Full name <span className="text-blue-400">*</span>
          </label>
          <input
            id={`${variant}-fullName`}
            type="text"
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
          />
          {errors.fullName ? (
            <p className="mt-1.5 text-xs text-rose-400">{errors.fullName}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${variant}-email`}
            className="block text-xs font-medium text-white/75"
          >
            Email <span className="text-blue-400">*</span>
          </label>
          <input
            id={`${variant}-email`}
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
          />
          {errors.email ? (
            <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>
          ) : null}
        </div>
      </div>

      {isCollab ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="collab-portfolio"
                className="block text-xs font-medium text-white/75"
              >
                LinkedIn or portfolio
              </label>
              <input
                id="collab-portfolio"
                type="url"
                value={form.portfolio}
                onChange={(e) => update("portfolio", e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
              />
              {errors.portfolio ? (
                <p className="mt-1.5 text-xs text-rose-400">{errors.portfolio}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="collab-organisation"
                className="block text-xs font-medium text-white/75"
              >
                Organisation or startup
              </label>
              <input
                id="collab-organisation"
                type="text"
                value={form.organisation}
                onChange={(e) => update("organisation", e.target.value)}
                placeholder="Optional"
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="collab-expertise"
                className="block text-xs font-medium text-white/75"
              >
                Area of expertise <span className="text-blue-400">*</span>
              </label>
              <input
                id="collab-expertise"
                type="text"
                value={form.expertise}
                onChange={(e) => update("expertise", e.target.value)}
                placeholder="e.g. ML, Full-stack, Product Design"
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
              />
              {errors.expertise ? (
                <p className="mt-1.5 text-xs text-rose-400">{errors.expertise}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="collab-interest"
                className="block text-xs font-medium text-white/75"
              >
                Collaboration interest
              </label>
              <select
                id="collab-interest"
                value={form.interest}
                onChange={(e) => update("interest", e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-blue-400/70"
              >
                {COLLAB_INTEREST_OPTIONS.map((option) => (
                  <option key={option} value={option} className="bg-[#0b0d12]">
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-interest"
              className="block text-xs font-medium text-white/75"
            >
              Enquiry type
            </label>
            <select
              id="contact-interest"
              value={form.interest}
              onChange={(e) => update("interest", e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-blue-400/70"
            >
              {CONTACT_TOPIC_OPTIONS.map((option) => (
                <option key={option} value={option} className="bg-[#0b0d12]">
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-medium text-white/75"
            >
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              value={form.subject}
              onChange={(e) => update("subject", e.target.value)}
              placeholder="Brief summary (optional)"
              className="mt-2 w-full rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
            />
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor={`${variant}-message`}
          className="block text-xs font-medium text-white/75"
        >
          Message <span className="text-blue-400">*</span>
        </label>
        <textarea
          id={`${variant}-message`}
          rows={5}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          placeholder={
            isCollab
              ? "Tell us about the problems you care about, what you enjoy building, and how you would like to collaborate."
              : "Describe your challenge, question, or idea in as much detail as helpful."
          }
          className="mt-2 w-full resize-y rounded-lg border border-white/12 bg-[#050608] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-blue-400/70"
        />
        {errors.message ? (
          <p className="mt-1.5 text-xs text-rose-400">{errors.message}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#050608] transition-colors hover:bg-blue-100"
        >
          {isCollab ? "Let's Build Something Meaningful" : "Prepare Message"}
        </button>

        <p className="text-xs leading-relaxed text-white/45 sm:max-w-[260px] sm:text-right">
          Formats your message locally for direct email to {COMPANY_INFO.email}.
        </p>
      </div>
    </form>
  );
}
