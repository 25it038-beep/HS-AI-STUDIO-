import type { Metadata } from "next";
import { Inter, Space_Grotesk, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ArcadeLayoutGuard } from "@/components/arcade-layout-guard";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HS AI Solutions — Have a Problem? We Find the Solution.",
    template: "%s — HS AI Solutions",
  },
  creator: "HS AI Solutions",
  publisher: "HS AI Solutions",
  description:
    "HS AI Solutions is an independent AI and technology company identifying real-world challenges and engineering practical software, intelligent AI systems, developer tools, and innovative digital products.",
  keywords: [
    "HS AI Solutions",
    "Intelligence That Powers Possibility",
    "Have a Problem We Find the Solution",
    "AI technology company",
    "NEURO",
    "July LLM",
    "Gravity LLM",
    "Domcode LLM",
    "Galaxy Vision",
    "Electron AI",
    "Pendulum",
    "Lumina",
    "HSBot",
    "Ledger",
    "Phishing Defence",
    "HS CODE",
    "Academia AI",
    "developer tools",
    "local AI",
    "intelligent automation",
  ],
  openGraph: {
    title: "HS AI Solutions — Have a Problem? We Find the Solution.",
    description:
      "Intelligence That Powers Possibility. Independent AI and technology company building practical software, intelligent AI systems, and developer tools.",
    siteName: "HS AI Solutions",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HS AI Solutions — Have a Problem? We Find the Solution.",
    description:
      "Intelligence That Powers Possibility. Practical software, intelligent AI systems, and developer technologies built to solve real problems.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} ${geistMono.variable} min-h-screen bg-ink text-paper antialiased selection:bg-lumina selection:text-ink font-sans`}
      >
        <ArcadeLayoutGuard>{children}</ArcadeLayoutGuard>
      </body>
    </html>
  );
}
