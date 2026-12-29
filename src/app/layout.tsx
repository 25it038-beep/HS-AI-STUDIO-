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
    default: "HS AI Solutions — Building AI That Does More",
    template: "%s — HS AI Solutions",
  },
  authors: [
    {
      name: "HS AI Solutions",
      url: "https://www.linkedin.com/in/harshan-seliyan-b-s-5339b4282",
    },
  ],
  creator: "HS AI Solutions",
  publisher: "HS AI Solutions",
  description:
    "A growing collection of intelligent applications built by HS AI Solutions to create, communicate, protect, and unlock human potential. NEURO Code · NEURO · Gravity LLM · Galaxy Vision · Electron AI · Pendulum · Lumina · HSBot · Ledger · Phishing Defence · HS CODE · Academia AI.",
  keywords: [
    "NEURO Code",
    "NEURO",
    "NEURO by HS AI Solutions",
    "NEURO Desktop AI Assistant",
    "Floating AI Notch Windows",
    "NVIDIA NIM Desktop Assistant",
    "HS AI Solutions",
    "Gravity LLM",
    "Autonomous Local AI Suite",
    "GGUF Runtime",
    "Local AI Tools",
    "Electron AI",
    "Galaxy Vision",
    "Multimodal AI",
    "Vision Language Model",
    "Offline AI",
    "Standalone AI Model",
    "Real-Time Web Search",
    "Pendulum",
    "AI products",
    "AI applications",
    "Lumina",
    "HSBot",
    "Ledger",
    "Phishing Defence",
    "HS CODE",
    "Academia AI",
    "AI portfolio",
    "AI solutions",
  ],
  openGraph: {
    title: "HS AI Solutions — Building AI That Does More",
    description:
      "A growing collection of intelligent applications built by HS AI Solutions to create, communicate, protect, and unlock human potential.",
    url: "https://hs-ai-studio-4i7i-git-main-harshanseliyan28-1638s-projects.vercel.app/",
    siteName: "HS AI Solutions",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HS AI Solutions — Building AI That Does More",
    description:
      "A growing collection of intelligent applications built by HS AI Solutions to create, communicate, protect, and unlock human potential.",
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
