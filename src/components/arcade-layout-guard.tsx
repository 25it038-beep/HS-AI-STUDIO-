"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { IntroVideo } from "@/components/intro-video";
import { FullscreenExploreVideo } from "@/components/fullscreen-explore-video";
import { ContributorFloatingBadge } from "@/components/contributor-floating-badge";
import { CliToolsPill } from "@/components/cli-tools-pill";
import { WebsiteAssistantWidget } from "@/components/website-assistant-widget";
import { MultiverseProvider } from "@/components/multiverse/MultiverseContext";
import { MultiverseExperience } from "@/components/multiverse/MultiverseExperience";
import { FloatingBlackHoleWidget } from "@/components/multiverse/FloatingBlackHoleWidget";

export function ArcadeLayoutGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullscreenExperience =
    (pathname?.startsWith("/neuro-arcade") ?? false) ||
    (pathname?.startsWith("/battle-chess") ?? false) ||
    (pathname?.startsWith("/neuro-racing") ?? false);

  if (isFullscreenExperience) {
    return <main>{children}</main>;
  }

  return (
    <MultiverseProvider>
      <div
        id="website-root"
        className="min-h-screen w-full transition-transform will-change-transform"
      >
        <Nav />
        <main>{children}</main>
        <Footer />
      </div>
      <IntroVideo />
      <FullscreenExploreVideo />
      <ContributorFloatingBadge />
      <CliToolsPill />
      <WebsiteAssistantWidget />
      <MultiverseExperience />
      <FloatingBlackHoleWidget />
    </MultiverseProvider>
  );
}
