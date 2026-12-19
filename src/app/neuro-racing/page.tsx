import type { Metadata } from "next";
import { NeuroRacingApp } from "@/features/neuro-racing";

export const metadata: Metadata = {
  title: "NEURO RACING — 3D Browser Racing by HS AI Solutions",
  description:
    "Race SPECTER X, VANTA GT, PULSE RS, SABLE S, and CIRCUIT 4 across five 3D circuits in NEURO RACING by HS AI Solutions.",
};

export default function NeuroRacingPage() {
  return <NeuroRacingApp />;
}
