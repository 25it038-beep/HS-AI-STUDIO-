import type { Metadata } from "next";
import { NeuroRacingShell } from "@/features/neuro-racing";

export const metadata: Metadata = {
  title: "NEURO RACING — Beyond The Limit | HS AI Solutions",
  description:
    "Playable 3D racing game engineered by HS AI Solutions featuring realistic 4-wheel vehicle physics, 5 racing environments, dynamic weather, AI drivers, Drift Challenge, Time Attack ghosts, and interactive 3D Garage.",
};

export default function NeuroRacingPage() {
  return <NeuroRacingShell />;
}
