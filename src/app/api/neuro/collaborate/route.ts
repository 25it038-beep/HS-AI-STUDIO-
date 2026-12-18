import { NextRequest, NextResponse } from "next/server";
import {
  NEURO_COLLAB_AREAS,
  isSafeHttpsUrl,
} from "@/lib/neuro-config";
import {
  getNeuroCollaborations,
  saveNeuroCollaboration,
  type CollaborationType,
  type NeuroCollaborationRequest,
} from "@/lib/neuro-store";
import {
  checkRateLimit,
  sanitizeInput,
  verifyAdminKey,
} from "@/lib/security";

function getClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip");
  const forwarded = req.headers.get("x-forwarded-for");
  return (realIp || (forwarded ? forwarded.split(",")[0].trim() : "unknown")).replace(
    /[^a-zA-Z0-9.:_-]/g,
    ""
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`neuro-collab:${clientIp}`, 5, 15 * 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many collaboration submissions. Please wait a few minutes before trying again.",
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // Honeypot anti-spam trap (hidden field must stay empty)
    if (typeof body.companyWebsite === "string" && body.companyWebsite.trim().length > 0) {
      return NextResponse.json(
        { success: false, error: "Submission rejected by anti-spam protection." },
        { status: 400 }
      );
    }

    const rawType = typeof body.type === "string" ? body.type.trim() : "collaborator";
    const type: CollaborationType =
      rawType === "feature" || rawType === "bug" ? rawType : "collaborator";

    const fullName = sanitizeInput(body.fullName, 120);
    const email = sanitizeInput(body.email, 160).toLowerCase();
    const rawGithubUrl = typeof body.githubUrl === "string" ? body.githubUrl.trim() : "";
    const skills = sanitizeInput(body.skills, 300);
    const areaOfInterest = sanitizeInput(body.areaOfInterest, 100);
    const contributionIdea = sanitizeInput(body.contributionIdea, 1500);
    const introduction = sanitizeInput(body.introduction, 1000);
    const consentGiven = body.consentGiven === true;

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    let cleanGithubUrl: string | undefined;
    if (rawGithubUrl) {
      if (!isSafeHttpsUrl(rawGithubUrl)) {
        return NextResponse.json(
          {
            success: false,
            error: "GitHub profile URL must be a valid https:// URL.",
          },
          { status: 400 }
        );
      }
      cleanGithubUrl = rawGithubUrl.slice(0, 240);
    }

    if (!skills || skills.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please list your technical skills or background." },
        { status: 400 }
      );
    }

    if (
      !areaOfInterest ||
      !NEURO_COLLAB_AREAS.includes(areaOfInterest as (typeof NEURO_COLLAB_AREAS)[number])
    ) {
      return NextResponse.json(
        { success: false, error: "Please select a valid area of interest." },
        { status: 400 }
      );
    }

    if (!contributionIdea || contributionIdea.length < 10) {
      return NextResponse.json(
        {
          success: false,
          error: "Please describe your contribution idea, feature suggestion, or bug report (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    if (!introduction || introduction.length < 10) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide a short introduction (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    if (!consentGiven) {
      return NextResponse.json(
        {
          success: false,
          error: "Please confirm your consent to be contacted regarding your NEURO collaboration request.",
        },
        { status: 400 }
      );
    }

    const record: NeuroCollaborationRequest = {
      id: `neuro_collab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      fullName,
      email,
      githubUrl: cleanGithubUrl,
      skills,
      areaOfInterest,
      contributionIdea,
      introduction,
      consentGiven: true,
      status: "pending_review",
      submittedAt: new Date().toISOString(),
    };

    saveNeuroCollaboration(record);

    // Optional HTTPS webhook notification if configured in environment
    const webhookUrl = process.env.NEURO_COLLAB_WEBHOOK_URL?.trim();
    if (webhookUrl && isSafeHttpsUrl(webhookUrl)) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "neuro.collaboration.submitted",
            request: record,
          }),
          signal: AbortSignal.timeout(4000),
        });
      } catch {
        // Non-blocking webhook failure does not drop the saved request
      }
    }

    return NextResponse.json(
      {
        success: true,
        requestId: record.id,
        status: "pending_review",
        message:
          "Thank you! Your NEURO collaboration request has been received and queued for review by the HS AI Solutions team.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "An unexpected error occurred while processing your collaboration request.",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/neuro/collaborate
 * Strictly authenticated admin endpoint so private user submissions are never exposed publicly.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const adminKey = authHeader
    ? authHeader.replace("Bearer ", "").trim()
    : req.headers.get("x-admin-key");

  if (!verifyAdminKey(adminKey)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized. Admin authentication required." },
      { status: 401 }
    );
  }

  const requests = getNeuroCollaborations();
  return NextResponse.json({
    success: true,
    total: requests.length,
    requests,
  });
}
