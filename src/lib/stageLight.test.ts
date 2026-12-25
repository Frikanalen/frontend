import { describe, expect, it } from "vitest";
import { lightAtElevation, stageLightAt, sunElevation } from "@/lib/stageLight";

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("sunElevation", () => {
  it("puts the sun where the almanac does over Oslo", () => {
    // Noon at the solstices: 90° - latitude ± 23.44°.
    expect(sunElevation(Date.parse("2026-06-21T11:18:00Z"))).toBeCloseTo(53.5, 0);
    expect(sunElevation(Date.parse("2026-12-21T11:15:00Z"))).toBeCloseTo(6.7, 0);
    expect(sunElevation(Date.parse("2026-12-21T23:15:00Z"))).toBeLessThan(-50);
  });
});

describe("stageLightAt", () => {
  it("is the night's blue after dark and the day's green under a high sun", () => {
    expect(stageLightAt(Date.parse("2026-12-22T19:10:00Z")).stops[0]).toBe("#1d2d45");
    expect(stageLightAt(Date.parse("2026-06-21T10:15:00Z")).stops[0]).toBe("#197061");
  });

  it("keeps the stage's quietest text readable at every height of the sun", () => {
    for (let elevation = -10; elevation <= 14; elevation += 0.25) {
      for (const stop of lightAtElevation(elevation).stops) {
        const behind = channels(stop);
        // --stage-muted on a lit stage: white at 82 %.
        const text = behind.map((v) => 0.82 + 0.18 * v);
        const contrast = (luminance(text) + 0.05) / (luminance(behind) + 0.05);
        expect(contrast, `${stop} at ${elevation}°`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
