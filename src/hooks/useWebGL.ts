"use client";

import { useSyncExternalStore } from "react";
import { isSoftwareRenderer } from "@/lib/webgl-renderer";

/** A driver that draws on the processor (SwiftShader, llvmpipe, Microsoft's Basic Render Driver) makes the 3D scenes stall the whole page: the flat pictures are better there. */
function drawsOnProcessor(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return isSoftwareRenderer(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  } catch {
    return false;
  }
}

/** Data-saver, 2G, or a very small device: the 3D scenes (about 270 KB of code plus a GPU context) are not worth it there, so the flat pictures are used instead. */
function constrained(): boolean {
  const n = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  if (n.connection?.saveData) return true;
  if (/(^|-)2g$/.test(n.connection?.effectiveType ?? "")) return true;
  if ((n.deviceMemory ?? 8) <= 1) return true;
  if ((n.hardwareConcurrency ?? 8) <= 2) return true;
  return false;
}

type Verdict = "yes" | "no" | "later";
let cached: boolean | null = null;
let retries = 0;
const listeners = new Set<() => void>();

/**
 * "no" for reasons that will not change (a slow connection, a small device, a processor-drawn renderer), "later" when the
 * browser simply refused a graphics context this time (too many contexts open in other tabs, a busy graphics chip): that
 * is worth asking again a moment later instead of showing the flat tiles until the next hard refresh.
 */
function probe(): Verdict {
  if (constrained()) return "no";
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return "later";
    const software = drawsOnProcessor(gl);
    // free the throw-away context straight away (browsers cap live contexts)
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return software ? "no" : "yes";
  } catch {
    return "later";
  }
}

function detect(): boolean {
  if (cached !== null) return cached;
  const verdict = probe();
  cached = verdict === "yes";
  if (verdict === "later") scheduleRetry();
  return cached;
}

function scheduleRetry() {
  if (retries >= 3) return;
  const wait = [1500, 4000, 9000][retries++];
  window.setTimeout(() => {
    const verdict = probe();
    if (verdict === "yes") {
      cached = true;
      listeners.forEach((l) => l());
    } else if (verdict === "later") scheduleRetry();
  }, wait);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Whether the 3D scenes should run: the browser can create a WebGL context on a real graphics chip and the device/connection can afford it. False on the server. A context the browser refused once is asked for again a few times. */
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(subscribe, detect, () => false);
}
