"use client";

import { useSyncExternalStore } from "react";
import { isSoftwareRenderer } from "@/lib/webgl-renderer";

let cached: boolean | null = null;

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

function detect(): boolean {
  if (cached !== null) return cached;
  if (constrained()) return (cached = false);
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    cached = !!gl && !drawsOnProcessor(gl);
    // free the throw-away context straight away (browsers cap live contexts)
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/** Whether the 3D scenes should run: the browser can create a WebGL context on a real graphics chip and the device/connection can afford it. False on the server. */
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(noop, detect, () => false);
}
