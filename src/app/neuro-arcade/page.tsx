import type { Metadata } from "next";
import { GameShell } from "@/features/neuro-cyber-maze";

export const metadata: Metadata = {
  title: "NEURO: CYBER MAZE — NEURO ARCADE",
  description:
    "Interactive 3D cyberpunk maze experience powered by Three.js inside HS AI Solutions — Intelligence That Powers Possibility.",
};

export default function NeuroArcadePage() {
  return <GameShell />;
}
