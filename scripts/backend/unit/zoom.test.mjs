import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Looking closer at a product picture: zoom in and out, move around, and never show an empty strip at an edge.
 * These are the plain maths behind the zoom buttons, the mouse wheel, the pinch and the drag.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const Z = await import(src("lib", "zoom.ts"));
const W = 400;
const H = 400;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

describe("keeping the picture inside its frame", () => {
  test("the whole picture (100%) is never moved", () => {
    assert.deepEqual(Z.clampView({ s: 1, x: -50, y: 30 }, W, H), { s: 1, x: 0, y: 0 });
  });

  test("a zoomed picture cannot be pulled past its edges", () => {
    // at 2x the picture is 800 wide in a 400 frame, so it can move 400 to the left and not at all to the right
    assert.deepEqual(Z.clampView({ s: 2, x: 120, y: 80 }, W, H), { s: 2, x: 0, y: 0 });
    assert.deepEqual(Z.clampView({ s: 2, x: -900, y: -900 }, W, H), { s: 2, x: -400, y: -400 });
    assert.deepEqual(Z.clampView({ s: 2, x: -150, y: -20 }, W, H), { s: 2, x: -150, y: -20 });
  });

  test("the zoom is held between 100% and 400%", () => {
    assert.equal(Z.clampScale(0.2), 1);
    assert.equal(Z.clampScale(9), 4);
    assert.equal(Z.clampScale(Number.NaN), 1);
    assert.equal(Z.clampView({ s: 12, x: 0, y: 0 }, W, H).s, 4);
  });

  test("a frame that is not square works the same way", () => {
    assert.deepEqual(Z.clampView({ s: 3, x: -5000, y: -5000 }, 300, 200), { s: 3, x: -600, y: -400 });
  });
});

describe("zooming around a point", () => {
  test("the spot under the cursor stays under the cursor", () => {
    const start = { s: 1, x: 0, y: 0 };
    const out = Z.zoomAbout(start, 2, 100, 300, W, H);
    // the picture point that was at (100, 300) is still at (100, 300)
    near(out.x + out.s * 100, 100);
    near(out.y + out.s * 300, 300);
    assert.equal(out.s, 2);
  });

  test("zooming in on the centre keeps the centre", () => {
    const out = Z.zoomAbout({ s: 1, x: 0, y: 0 }, 2, 200, 200, W, H);
    near(out.x, -200);
    near(out.y, -200);
  });

  test("zooming in on a corner never pulls the empty edge into view", () => {
    const out = Z.zoomAbout({ s: 1, x: 0, y: 0 }, 3, 0, 0, W, H);
    assert.deepEqual(out, { s: 3, x: 0, y: 0 });
    const far = Z.zoomAbout({ s: 1, x: 0, y: 0 }, 3, W, H, W, H);
    assert.deepEqual(far, { s: 3, x: -800, y: -800 });
  });

  test("zooming back out to 100% puts the picture back in place", () => {
    const zoomed = Z.zoomAbout({ s: 1, x: 0, y: 0 }, 3, 320, 120, W, H);
    assert.deepEqual(Z.zoomAbout(zoomed, 1, 320, 120, W, H), { s: 1, x: 0, y: 0 });
  });

  test("a zoom past the limit stops at the limit", () => {
    const out = Z.zoomAbout({ s: 3, x: -100, y: -100 }, 99, 200, 200, W, H);
    assert.equal(out.s, 4);
  });
});

describe("moving around a zoomed picture", () => {
  test("a drag moves it, then stops at the edge", () => {
    const view = { s: 2, x: -200, y: -200 };
    assert.deepEqual(Z.panBy(view, 50, -30, W, H), { s: 2, x: -150, y: -230 });
    assert.deepEqual(Z.panBy(view, 5000, 5000, W, H), { s: 2, x: 0, y: 0 });
    assert.deepEqual(Z.panBy(view, -5000, -5000, W, H), { s: 2, x: -400, y: -400 });
  });

  test("a picture that is not zoomed cannot be moved", () => {
    assert.deepEqual(Z.panBy({ s: 1, x: 0, y: 0 }, 80, 80, W, H), { s: 1, x: 0, y: 0 });
  });
});

describe("the + and - buttons", () => {
  test("each press goes to the next stop", () => {
    assert.equal(Z.stepUp(1), 1.5);
    assert.equal(Z.stepUp(1.5), 2);
    assert.equal(Z.stepUp(2), 3);
    assert.equal(Z.stepUp(3), 4);
    assert.equal(Z.stepUp(4), 4);
    assert.equal(Z.stepDown(4), 3);
    assert.equal(Z.stepDown(2), 1.5);
    assert.equal(Z.stepDown(1.5), 1);
    assert.equal(Z.stepDown(1), 1);
  });

  test("from a stop between two (after a pinch) it goes to the next one in that direction", () => {
    assert.equal(Z.stepUp(2.4), 3);
    assert.equal(Z.stepDown(2.4), 2);
    assert.equal(Z.stepUp(1.004), 1.5);
  });
});

describe("two fingers", () => {
  test("moving apart zooms in and the spot between the fingers stays between them", () => {
    const start = { s: 1, x: 0, y: 0 };
    const out = Z.pinch(start, { x: 200, y: 200 }, 100, { x: 200, y: 200 }, 250, W, H);
    near(out.s, 2.5);
    near(out.x + out.s * 200, 200);
    near(out.y + out.s * 200, 200);
  });

  test("moving together zooms out", () => {
    const start = { s: 3, x: -300, y: -300 };
    const out = Z.pinch(start, { x: 200, y: 200 }, 300, { x: 200, y: 200 }, 100, W, H);
    near(out.s, 1);
    assert.deepEqual({ x: out.x, y: out.y }, { x: 0, y: 0 });
  });

  test("moving both fingers together drags the picture along", () => {
    const start = { s: 2, x: -200, y: -200 };
    const out = Z.pinch(start, { x: 200, y: 200 }, 100, { x: 240, y: 170 }, 100, W, H);
    near(out.s, 2);
    near(out.x, -160);
    near(out.y, -230);
  });

  test("two fingers on the same spot do not blow up", () => {
    const out = Z.pinch({ s: 1.5, x: -20, y: -20 }, { x: 10, y: 10 }, 0, { x: 10, y: 10 }, 40, W, H);
    assert.equal(out.s, 1.5);
  });
});

describe("the mouse wheel and the trackpad", () => {
  test("a notch of a mouse wheel is a clear step, in either direction", () => {
    assert.equal(Z.wheelFactor(-100), 1.25);
    assert.equal(Z.wheelFactor(100), 0.8);
  });

  test("a trackpad pinch sends small events that zoom smoothly", () => {
    const f = Z.wheelFactor(-4);
    assert.ok(f > 1 && f < 1.1);
    assert.ok(Z.wheelFactor(4) < 1);
    assert.equal(Z.wheelFactor(0), 1);
  });

  test("a wheel that counts in lines is treated like pixels", () => {
    assert.equal(Z.wheelFactor(-3, 1), 1.25);
  });
});

describe("what the buttons show", () => {
  test("the zoom reads as a round percentage", () => {
    assert.equal(Z.zoomLabel(1), "100%");
    assert.equal(Z.zoomLabel(1.5), "150%");
    assert.equal(Z.zoomLabel(2.5), "250%");
    assert.equal(Z.zoomLabel(1.2349), "125%");
  });

  test("a picture that is not zoomed gets no transform at all", () => {
    assert.equal(Z.viewTransform({ s: 1, x: 0, y: 0 }), "");
    assert.match(Z.viewTransform({ s: 2, x: -10, y: -20 }), /translate3d\(-10\.00px, -20\.00px, 0\) scale\(2\.0000\)/);
  });
});
