import fs from "fs";
import path from "path";
import {
  NEURO_VERSION,
  NEURO_RELEASE_TAG,
  NEURO_FILE_NAME,
  NEURO_FILE_SIZE_DISPLAY,
  NEURO_PLATFORM,
  NEURO_ARCHITECTURE,
  NEURO_DEFAULT_RELEASE_DATE,
  NEURO_DEFAULT_INSTALLER_URL,
  NEURO_DEFAULT_SHA256,
  NEURO_DEFAULT_GITHUB_REPO_URL,
  NEURO_DEFAULT_RELEASE_PAGE_URL,
  NEURO_REQUIREMENTS,
  NEURO_RELEASE_NOTES,
  NEURO_COLLAB_AREAS,
  isSafeHttpsUrl,
  type NeuroCollabArea,
} from "@/lib/neuro-constants";

export {
  NEURO_VERSION,
  NEURO_RELEASE_TAG,
  NEURO_FILE_NAME,
  NEURO_FILE_SIZE_DISPLAY,
  NEURO_PLATFORM,
  NEURO_ARCHITECTURE,
  NEURO_DEFAULT_RELEASE_DATE,
  NEURO_DEFAULT_INSTALLER_URL,
  NEURO_DEFAULT_SHA256,
  NEURO_DEFAULT_GITHUB_REPO_URL,
  NEURO_DEFAULT_RELEASE_PAGE_URL,
  NEURO_REQUIREMENTS,
  NEURO_RELEASE_NOTES,
  NEURO_COLLAB_AREAS,
  isSafeHttpsUrl,
  type NeuroCollabArea,
};

export function resolveLocalNeuroInstallerPath(fileName = NEURO_FILE_NAME): string | null {
  const candidates = [
    path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "downloads", fileName),
    path.join(/*turbopackIgnore: true*/ process.cwd(), fileName),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
        const stat = fs.statSync(/*turbopackIgnore: true*/ candidate);
        // Ensure it is a real binary, not a tiny 100-byte Git LFS pointer
        if (stat.size > 1024 * 1024) {
          return candidate;
        }
      }
    } catch {
      // Ignore read-only/serverless FS exceptions
    }
  }
  return null;
}

export function getNeuroReleaseConfig() {
  const version = process.env.NEURO_VERSION?.trim() || NEURO_VERSION;
  const releaseTag = process.env.NEURO_RELEASE_TAG?.trim() || NEURO_RELEASE_TAG;
  const fileName = process.env.NEURO_FILE_NAME?.trim() || NEURO_FILE_NAME;
  const fileSize = process.env.NEURO_FILE_SIZE?.trim() || NEURO_FILE_SIZE_DISPLAY;
  const releaseDate = process.env.NEURO_RELEASE_DATE?.trim() || NEURO_DEFAULT_RELEASE_DATE;

  const envInstallerUrl = process.env.NEURO_INSTALLER_URL?.trim() || "";
  const isHtmlViewerUrl = /^https:\/\/drive\.google\.com\/file\/.*\/view/i.test(envInstallerUrl);
  const hasExplicitValidOverride = isSafeHttpsUrl(envInstallerUrl) && !isHtmlViewerUrl;
  const resolvedRemoteUrl = hasExplicitValidOverride
    ? envInstallerUrl
    : NEURO_DEFAULT_INSTALLER_URL;
  const localPath = resolveLocalNeuroInstallerPath(fileName);

  const sha256Raw = process.env.NEURO_INSTALLER_SHA256?.trim() || "";
  const validSha256 = /^[a-fA-F0-9]{64}$/.test(sha256Raw)
    ? sha256Raw.toLowerCase()
    : NEURO_DEFAULT_SHA256;

  const githubRepoRaw =
    process.env.NEURO_GITHUB_REPO_URL?.trim() ||
    process.env.NEXT_PUBLIC_NEURO_GITHUB_URL?.trim() ||
    "";
  const githubRepoUrl = isSafeHttpsUrl(githubRepoRaw)
    ? githubRepoRaw
    : NEURO_DEFAULT_GITHUB_REPO_URL;

  const releasePageUrl = hasExplicitValidOverride
    ? githubRepoUrl
    : NEURO_DEFAULT_RELEASE_PAGE_URL;

  return {
    product: "NEURO",
    version,
    releaseTag,
    platform: NEURO_PLATFORM,
    architecture: NEURO_ARCHITECTURE,
    fileName,
    fileSize,
    releaseDate,
    requirements: NEURO_REQUIREMENTS,
    releaseNotes: NEURO_RELEASE_NOTES,
    installerConfigured: Boolean(resolvedRemoteUrl || localPath),
    installerSource: localPath ? "local" : "github-release",
    installerUrl: localPath ? `/downloads/${fileName}` : resolvedRemoteUrl,
    sha256: validSha256,
    githubRepoUrl,
    releasePageUrl,
    githubProfileUrl: "https://github.com/25it038-beep",
  };
}
