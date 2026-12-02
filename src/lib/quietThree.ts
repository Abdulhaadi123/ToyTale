/**
 * React Three Fiber 9 still constructs THREE.Clock internally, which three r18x
 * flags as deprecated on every canvas. It's library-internal noise we can't act
 * on, so drop that single message (and only that one) to keep the console useful.
 */
let patched = false;

export function quietThreeDeprecations(): void {
  if (patched || typeof window === "undefined") return;
  patched = true;
  const original = console.warn.bind(console);
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === "string" && first.startsWith("THREE.Clock: This module has been deprecated")) {
      return;
    }
    original(...args);
  };
}
