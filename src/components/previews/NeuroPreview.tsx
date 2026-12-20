"use client";

import Image from "next/image";
import { PreviewFrame } from "@/components/previews/PreviewFrame";

const accent = "#38bdf8";

export function NeuroPreview({ className = "" }: { className?: string }) {
  return (
    <PreviewFrame
      label="NEURO v2.0.0 · Desktop Environment"
      accent={accent}
      className={className}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#07090d]">
        <Image
          src="/assets/aistudio/image_1560fb34.png"
          alt="NEURO Desktop Environment featuring the floating black notch, desktop icons, quick task prompts, and bottom navigation bar"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover object-center"
          priority
        />
        <div
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/5"
          aria-hidden="true"
        />
      </div>
    </PreviewFrame>
  );
}
