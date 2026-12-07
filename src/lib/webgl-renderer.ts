/**
 * Names that a browser gives to a WebGL driver which draws on the processor instead of a graphics card: Chrome's
 * SwiftShader (also what automated page tests and remote desktops use), Mesa's llvmpipe and softpipe, and Windows'
 * "Microsoft Basic Render Driver". Every 3D frame on such a driver takes the processor for tens of milliseconds, so the
 * page stalls for seconds while the 3D scenes run; the flat pictures are far better there.
 */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;

/** `name` is the unmasked renderer string of a WebGL context (for example "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics ...)"). */
export function isSoftwareRenderer(name: string): boolean {
  return SOFTWARE_RENDERER.test(name);
}
