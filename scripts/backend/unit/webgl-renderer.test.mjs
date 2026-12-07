import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The 3D scenes only run on a real graphics card. A browser that draws WebGL on the processor (SwiftShader in Chrome's
 * automated tests and on remote desktops, Mesa's llvmpipe, Windows' Basic Render Driver) gets the flat pictures instead.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { isSoftwareRenderer } = await import(src("lib", "webgl-renderer.ts"));

describe("software WebGL drivers are told apart from graphics cards", () => {
  test("software drivers", () => {
    for (const name of [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
      "Google SwiftShader",
      "llvmpipe (LLVM 15.0.7, 256 bits)",
      "softpipe",
      "Microsoft Basic Render Driver",
      "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)",
      "Apple Software Renderer",
      "Mesa OffScreen",
    ]) {
      assert.equal(isSoftwareRenderer(name), true, name);
    }
  });

  test("real graphics cards, phone and laptop chips", () => {
    for (const name of [
      "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "Apple M2",
      "Apple GPU",
      "Adreno (TM) 650",
      "Mali-G78",
      "PowerVR Rogue GE8320",
      "ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)",
    ]) {
      assert.equal(isSoftwareRenderer(name), false, name);
    }
  });

  test("an empty or unknown name is not treated as software (the other checks still apply)", () => {
    assert.equal(isSoftwareRenderer(""), false);
    assert.equal(isSoftwareRenderer("WebKit WebGL"), false);
  });
});
