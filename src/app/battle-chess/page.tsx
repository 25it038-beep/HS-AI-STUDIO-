import type { Metadata } from "next";
import { BattleChessShell } from "@/features/battle-chess";

export const metadata: Metadata = {
  title: "HS AI Battle Chess — 3D Medieval Chess vs Sree",
  description:
    "Command articulated 3D medieval warriors across a carved marble battlefield arena against Sree AI in HS AI Battle Chess by HS AI Solutions.",
};

export default function BattleChessPage() {
  return <BattleChessShell />;
}
