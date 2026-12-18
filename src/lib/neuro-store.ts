import fs from "fs";
import path from "path";
import type { CollaborationType } from "@/lib/neuro-constants";

export type { CollaborationType };

export interface NeuroCollaborationRequest {
  id: string;
  type: CollaborationType;
  fullName: string;
  email: string;
  githubUrl?: string;
  skills: string;
  areaOfInterest: string;
  contributionIdea: string;
  introduction: string;
  consentGiven: boolean;
  status: "pending_review" | "reviewed";
  submittedAt: string;
}

export interface NeuroTelemetryStats {
  downloadButtonClicks: number;
  lastClickAt: string | null;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const COLLAB_FILE = path.join(DATA_DIR, "neuro_collaborators.json");
const TELEMETRY_FILE = path.join(DATA_DIR, "neuro_telemetry.json");

// In-memory fallback when running on read-only serverless filesystems
let memoryCollabs: NeuroCollaborationRequest[] = [];
let memoryTelemetry: NeuroTelemetryStats = {
  downloadButtonClicks: 0,
  lastClickAt: null,
};

function ensureDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Gracefully handle read-only environments
  }
}

export function getNeuroCollaborations(): NeuroCollaborationRequest[] {
  try {
    ensureDir();
    if (fs.existsSync(COLLAB_FILE)) {
      const raw = fs.readFileSync(COLLAB_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryCollabs = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to memory store
  }
  return memoryCollabs;
}

export function saveNeuroCollaboration(
  entry: NeuroCollaborationRequest
): { savedToDisk: boolean } {
  const existing = getNeuroCollaborations();
  const updated = [entry, ...existing].slice(0, 500);
  memoryCollabs = updated;

  try {
    ensureDir();
    fs.writeFileSync(COLLAB_FILE, JSON.stringify(updated, null, 2), "utf-8");
    return { savedToDisk: true };
  } catch {
    return { savedToDisk: false };
  }
}

export function getNeuroDownloadTelemetry(): NeuroTelemetryStats {
  try {
    ensureDir();
    if (fs.existsSync(TELEMETRY_FILE)) {
      const raw = fs.readFileSync(TELEMETRY_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.downloadButtonClicks === "number") {
        memoryTelemetry = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to memory store
  }
  return memoryTelemetry;
}

export function recordNeuroDownloadClick(): NeuroTelemetryStats {
  const current = getNeuroDownloadTelemetry();
  const updated: NeuroTelemetryStats = {
    downloadButtonClicks: current.downloadButtonClicks + 1,
    lastClickAt: new Date().toISOString(),
  };
  memoryTelemetry = updated;

  try {
    ensureDir();
    fs.writeFileSync(TELEMETRY_FILE, JSON.stringify(updated, null, 2), "utf-8");
  } catch {
    // Ignore on read-only FS
  }
  return updated;
}
