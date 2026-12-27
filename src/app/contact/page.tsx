import type { Metadata } from "next";
import { COMPANY_INFO, CONTACT_ENQUIRY_TYPES } from "@/data/company";
import { InquiryForm } from "@/components/company/InquiryForm";
import { ArrowUpRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact HS AI Solutions for general enquiries, project discussions, collaboration requests, or technical partnership conversations.",
};

export default function ContactPage() {
  return (
    <div className="bg-[#050608] pt-28 pb-24 text-[#f4f5f7] sm:pt-32 lg:pb-32">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-white/[0.07] pb-20">
        <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/3 top-0 h-[340px] w-[520px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[130px]"
          aria-hidden="true"
        />

        <div className="container-x relative max-w-4xl">
          <p className="eyebrow text-blue-400">Contact</p>
          <h1 className="display-xl mt-5 text-[clamp(2.4rem,5vw,4rem)] text-white">
            Every Solution Starts With a Conversation.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/65">
            Whether you have a question about one of our applications, a real-world
            problem worth exploring, or an idea for collaboration, reach out directly.
          </p>
        </div>
      </section>

      {/* Enquiry types */}
      <section className="border-b border-white/[0.07] bg-[#07090d] py-16 lg:py-20">
        <div className="container-x grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_ENQUIRY_TYPES.map((item) => (
            <div
              key={item.number}
              className="rounded-xl border border-white/[0.08] bg-[#0b0d12] p-6"
            >
              <span className="font-mono text-xs text-blue-400 tabular-nums">
                {item.number}
              </span>
              <h2 className="mt-3 font-display text-lg font-semibold tracking-tight text-white">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact form & verified channels */}
      <section className="pt-20 lg:pt-24">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-5">
            <div>
              <p className="eyebrow text-white/45">Direct Channels</p>
              <h2 className="display-lg mt-3 text-3xl text-white">
                Reach {COMPANY_INFO.name}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/62">
                Use the form to compose a structured message, or contact us directly
                through any verified channel below.
              </p>
            </div>

            <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#0b0d12]">
              <div className="p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                  Email
                </p>
                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="mt-1.5 block break-all text-sm font-medium text-white transition-colors hover:text-blue-300"
                >
                  {COMPANY_INFO.email}
                </a>
              </div>

              <div className="p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                  LinkedIn
                </p>
                <a
                  href={COMPANY_INFO.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white transition-colors hover:text-blue-300"
                >
                  <span>LinkedIn Profile</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                  GitHub
                </p>
                <a
                  href={COMPANY_INFO.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white transition-colors hover:text-blue-300"
                >
                  <span>github.com/25it038-beep</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-white/40">
                  Portfolio
                </p>
                <a
                  href={COMPANY_INFO.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white transition-colors hover:text-blue-300"
                >
                  <span>View Portfolio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <InquiryForm variant="contact" />
          </div>
        </div>
      </section>
    </div>
  );
}
