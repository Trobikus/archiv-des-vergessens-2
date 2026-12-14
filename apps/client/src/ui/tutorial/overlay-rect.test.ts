import { describe, expect, it } from "vitest";

import { toOverlayRect } from "./overlay-rect";

describe("toOverlayRect", () => {
  it("is the identity at scale 1 with the overlay at the origin", () => {
    const rect = toOverlayRect(
      { top: 100, left: 50, width: 200, height: 40 },
      { top: 0, left: 0, width: 1920, height: 1080 },
      1920,
      1080,
    );
    expect(rect).toEqual({ top: 100, left: 50, width: 200, height: 40 });
  });

  it("maps viewport coordinates into the scaled, letterboxed frame", () => {
    // 1280x800 window: frame 1920x1080 scaled by 2/3, letterboxed 40px from top.
    const scale = 2 / 3;
    const rect = toOverlayRect(
      { top: 40 + 300 * scale, left: 30 * scale, width: 280 * scale, height: 46 * scale },
      { top: 40, left: 0, width: 1280, height: 720 },
      1920,
      1080,
    );
    expect(rect.top).toBeCloseTo(300);
    expect(rect.left).toBeCloseTo(30);
    expect(rect.width).toBeCloseTo(280);
    expect(rect.height).toBeCloseTo(46);
  });

  it("falls back to scale 1 when the overlay has no layout size", () => {
    const rect = toOverlayRect(
      { top: 10, left: 10, width: 5, height: 5 },
      { top: 0, left: 0, width: 0, height: 0 },
      0,
      0,
    );
    expect(rect).toEqual({ top: 10, left: 10, width: 5, height: 5 });
  });
});
