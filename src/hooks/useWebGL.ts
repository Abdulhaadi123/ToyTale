"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | null = null;

function detect(): boolean {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    cached = !!gl;
    // free the throw-away context straight away (browsers cap live contexts)
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/** Whether the browser can create a WebGL context. False on the server. */
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(noop, detect, () => false);
}
