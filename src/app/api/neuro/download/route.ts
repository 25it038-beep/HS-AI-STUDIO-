import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import {
  getNeuroReleaseConfig,
  isSafeHttpsUrl,
  resolveLocalNeuroInstallerPath,
  NEURO_FILE_NAME,
} from "@/lib/neuro-config";
import {
  getNeuroDownloadTelemetry,
  recordNeuroDownloadClick,
} from "@/lib/neuro-store";
import { checkRateLimit } from "@/lib/security";

function getClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip");
  const forwarded = req.headers.get("x-forwarded-for");
  return (realIp || (forwarded ? forwarded.split(",")[0].trim() : "unknown")).replace(
    /[^a-zA-Z0-9.:_-]/g,
    ""
  );
}

/**
 * GET /api/neuro/download
 * - ?meta=1 returns public release metadata, checksum, requirements, and whether an HTTPS installer is configured.
 * - Otherwise, serves the local binary (with Range support) or redirects to the validated HTTPS release URL.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const config = getNeuroReleaseConfig();

  if (searchParams.get("meta") === "1") {
    const telemetry = getNeuroDownloadTelemetry();
    return NextResponse.json({
      success: true,
      release: {
        product: config.product,
        version: config.version,
        releaseTag: config.releaseTag,
        platform: config.platform,
        architecture: config.architecture,
        fileName: config.fileName,
        fileSize: config.fileSize,
        releaseDate: config.releaseDate,
        requirements: config.requirements,
        releaseNotes: config.releaseNotes,
        installerConfigured: config.installerConfigured,
        installerSource: config.installerSource,
        installerUrl: config.installerUrl,
        sha256: config.sha256,
        githubRepoUrl: config.githubRepoUrl,
        releasePageUrl: config.releasePageUrl,
        githubProfileUrl: config.githubProfileUrl,
        downloadButtonClicks: telemetry.downloadButtonClicks,
      },
    });
  }

  // 1. Check local file in public/downloads (if present and real binary)
  const localFilePath = resolveLocalNeuroInstallerPath(config.fileName);
  if (localFilePath) {
    const stat = fs.statSync(/*turbopackIgnore: true*/ localFilePath);
    const fileSize = stat.size;
    const range = req.headers.get("range");

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start >= fileSize || end >= fileSize || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${fileSize}` },
        });
      }

      const chunkSize = end - start + 1;
      const stream = fs.createReadStream(/*turbopackIgnore: true*/ localFilePath, { start, end });
      const readable = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk));
          stream.on("end", () => controller.close());
          stream.on("error", (err) => controller.error(err));
        },
        cancel() {
          stream.destroy();
        },
      });

      return new NextResponse(readable, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunkSize.toString(),
          "Content-Type": "application/vnd.microsoft.portable-executable",
          "Content-Disposition": `attachment; filename="${config.fileName || NEURO_FILE_NAME}"`,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const nodeStream = fs.createReadStream(/*turbopackIgnore: true*/ localFilePath);
    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on("data", (chunk) => controller.enqueue(chunk));
        nodeStream.on("end", () => controller.close());
        nodeStream.on("error", (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.microsoft.portable-executable",
        "Content-Length": fileSize.toString(),
        "Accept-Ranges": "bytes",
        "Content-Disposition": `attachment; filename="${config.fileName || NEURO_FILE_NAME}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // 2. Check configured HTTPS external installer URL (GitHub Releases / Object Storage / CDN)
  if (config.installerUrl && isSafeHttpsUrl(config.installerUrl)) {
    return NextResponse.redirect(config.installerUrl, 302);
  }

  // 3. Honest failure when no real installer has been supplied yet (no fake binary!)
  return NextResponse.json(
    {
      success: false,
      installerConfigured: false,
      error:
        "The NEURO Windows installer URL (NEURO_INSTALLER_URL) has not yet been published to this deployment. Please configure a valid HTTPS GitHub Releases or CDN URL.",
    },
    { status: 503 }
  );
}

/**
 * POST /api/neuro/download
 * Records download-button click telemetry accurately without claiming installation completion.
 */
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rate = checkRateLimit(`neuro-dl:${clientIp}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many download requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const config = getNeuroReleaseConfig();
  const telemetry = recordNeuroDownloadClick();

  if (!config.installerConfigured || !config.installerUrl) {
    return NextResponse.json(
      {
        success: false,
        installerConfigured: false,
        downloadButtonClicks: telemetry.downloadButtonClicks,
        error:
          "The official NEURO-Setup.exe HTTPS download URL is not yet configured on the server. Set NEURO_INSTALLER_URL in your deployment environment.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    success: true,
    installerConfigured: true,
    downloadUrl: config.installerSource === "local" ? "/api/neuro/download" : config.installerUrl,
    directHttpsUrl: config.installerUrl,
    installerSource: config.installerSource,
    fileName: config.fileName,
    fileSize: config.fileSize,
    version: config.version,
    releaseTag: config.releaseTag,
    releasePageUrl: config.releasePageUrl,
    sha256: config.sha256,
    downloadButtonClicks: telemetry.downloadButtonClicks,
  });
}
