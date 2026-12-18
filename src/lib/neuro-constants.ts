export const NEURO_VERSION = "2.0.0";
export const NEURO_RELEASE_TAG = "Neuro";
export const NEURO_FILE_NAME = "NEURO-Setup.exe";
export const NEURO_FILE_SIZE_BYTES = 349940688;
export const NEURO_FILE_SIZE_DISPLAY = "333.7 MB (349.9 MB · 349,940,688 bytes)";
export const NEURO_PLATFORM = "Windows 10 / Windows 11";
export const NEURO_ARCHITECTURE = "x64 (64-bit)";
export const NEURO_DEFAULT_RELEASE_DATE = "2026-12-18";
export const NEURO_DEFAULT_INSTALLER_URL =
  "https://github.com/25it038-beep/exet/releases/download/Neuro/NEURO-Setup.exe";
export const NEURO_DEFAULT_SHA256 =
  "b2e0d9dad2f8bf628637fbd9ce113cae75968d33127cbff4a18569f708db90e4";
export const NEURO_DEFAULT_GITHUB_REPO_URL = "https://github.com/25it038-beep/exet";
export const NEURO_DEFAULT_RELEASE_PAGE_URL =
  "https://github.com/25it038-beep/exet/releases/tag/Neuro";

export const NEURO_REQUIREMENTS = [
  "Windows 10 or Windows 11 (64-bit / x64)",
  "~350 MB free disk space for installer (~1 GB+ recommended for runtime & local models)",
  "Free NVIDIA NIM API key from build.nvidia.com (or local GGUF model + llama-server.exe)",
  "Microsoft Edge or Google Chrome (for Playwright browser automation)",
];

export const NEURO_RELEASE_NOTES = [
  "Floating Notch Interface with hover-expand, drag-to-reposition, auto-hide, and global shortcuts (Ctrl+Alt+N, Ctrl+Alt+V, Ctrl+Alt+X).",
  "NVIDIA NIM integration (default model qwen/qwen4-35b-a3b) with OpenAI, OpenRouter, DeepSeek, custom OpenAI-compatible fallback, and optional local GGUF mode via llama-server.exe.",
  "On-device background voice workers: local Whisper speech-to-text, Kokoro text-to-speech, wake-word detection ('neuro'), VAD, and barge-in support.",
  "Built-in CUA desktop automation driver and Playwright browser automation with risk-classified tool approvals (Ask, Confirm, Continuous).",
  "Live system widgets (CPU, memory, battery, network), weather, .ics calendar events, Windows notifications mirror, media controls, and specialized Office/PPTX/Kaggle/Dev/Quiz agents.",
  "Encrypted local credential vault using Windows DPAPI (Electron safeStorage) and SHA-256 verified background updater with automatic rollback.",
];

export const NEURO_COLLAB_AREAS = [
  "AI and machine learning",
  "Browser automation",
  "Desktop automation",
  "Backend development",
  "Frontend development",
  "UI/UX design",
  "Testing and quality assurance",
  "Documentation",
  "Community development",
] as const;

export type CollaborationType = "collaborator" | "feature" | "bug";

export type NeuroCollabArea = (typeof NEURO_COLLAB_AREAS)[number];

/**
 * Validates that an external URL is strictly HTTPS and does not point to
 * loopback, private, or link-local metadata networks.
 */
export function isSafeHttpsUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;

    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "0.0.0.0" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
