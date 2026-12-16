import { GraphicsQuality, GraphicsSettings } from "./gameConfig";

export interface GpuProfile {
  quality: GraphicsQuality;
  rendererName: string;
  isWebGL2: boolean;
  isSoftwareRenderer: boolean;
  isIntegrated: boolean;
}

/**
 * Probes GPU capabilities safely using an ephemeral offscreen canvas,
 * immediately releasing the probe context so it never competes with SceneManager.
 */
export function detectGpuProfile(): GpuProfile {
  if (typeof window === "undefined") {
    return {
      quality: "medium",
      rendererName: "ssr",
      isWebGL2: true,
      isSoftwareRenderer: false,
      isIntegrated: false,
    };
  }

  let canvas: HTMLCanvasElement | null = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;

  try {
    const gl2 = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    const gl =
      gl2 ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (!gl) {
      return {
        quality: "low",
        rendererName: "unavailable",
        isWebGL2: false,
        isSoftwareRenderer: true,
        isIntegrated: true,
      };
    }

    const isWebGL2 = Boolean(gl2);
    let rendererName = String(gl.getParameter(gl.RENDERER) || "unknown");

    const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugExt) {
      const unmasked = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
      if (typeof unmasked === "string" && unmasked.trim()) {
        rendererName = unmasked;
      }
    }

    const lower = rendererName.toLowerCase();
    const isSoftwareRenderer =
      lower.includes("swiftshader") ||
      lower.includes("llvmpipe") ||
      lower.includes("software") ||
      lower.includes("microsoft basic render");

    const isDedicatedHigh =
      !isSoftwareRenderer &&
      (lower.includes("rtx") ||
        lower.includes("radeon rx 6") ||
        lower.includes("radeon rx 7") ||
        lower.includes("radeon rx 8") ||
        lower.includes("geforce gtx 16") ||
        lower.includes("geforce gtx 108") ||
        lower.includes("quadro") ||
        lower.includes("arc a7"));

    const isIntegrated =
      isSoftwareRenderer ||
      lower.includes("intel") ||
      lower.includes("uhd") ||
      lower.includes("iris") ||
      lower.includes("hd graphics") ||
      lower.includes("vega") ||
      lower.includes("mali") ||
      lower.includes("adreno") ||
      lower.includes("angle (google");

    const cores = navigator.hardwareConcurrency || 4;
    const memGb =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;

    let quality: GraphicsQuality = "medium";
    if (isSoftwareRenderer || !isWebGL2 || cores <= 2 || memGb <= 4) {
      quality = "low";
    } else if (isDedicatedHigh && cores >= 6 && memGb >= 8) {
      quality = "high";
    } else if (isIntegrated) {
      quality = "low";
    } else {
      quality = "medium";
    }

    // Immediately release temporary WebGL probe context
    const loseExt = gl.getExtension("WEBGL_lose_context");
    if (loseExt) {
      loseExt.loseContext();
    }

    return {
      quality,
      rendererName,
      isWebGL2,
      isSoftwareRenderer,
      isIntegrated,
    };
  } catch {
    return {
      quality: "low",
      rendererName: "fallback",
      isWebGL2: false,
      isSoftwareRenderer: true,
      isIntegrated: true,
    };
  } finally {
    canvas = null;
  }
}

export function buildGraphicsPreset(
  quality: GraphicsQuality,
  existing?: Partial<GraphicsSettings>
): GraphicsSettings {
  return {
    quality,
    bloomEnabled: quality === "high",
    mouseSensitivity: existing?.mouseSensitivity ?? 1.0,
    fov: existing?.fov ?? 75,
  };
}
