/**
 * The light on the front page's stage: the same time-of-day palette as the
 * channel's on-air graphics, so the site and the channel look like one thing.
 * Night is blue, sunrise and sunset plum and red, a high sun green. It follows
 * the sun over Oslo rather than the clock, so a December noon is a low sun.
 *
 * Ported from on-air-graphics (src/graphics/sun.ts and color.ts). Change the
 * palette there first.
 */

export interface StageLight {
  /** From the glow outwards to the edge. */
  stops: [string, string, string];
  /** Where the glow sits, in percent of the stage. */
  x: number;
  y: number;
}

const OSLO = { latitude: 59.9139, longitude: 10.7522 };

/** Each light with the solar elevation, in degrees, at which it is pure. */
const LIGHTS: (StageLight & { elevation: number })[] = [
  { elevation: -8, stops: ["#1d2d45", "#131f30", "#0a111b"], x: 22, y: 18 },
  { elevation: -3.5, stops: ["#5a3368", "#33204a", "#150f24"], x: 6, y: 62 },
  { elevation: 3, stops: ["#8e4338", "#5e2740", "#28122a"], x: 8, y: 48 },
  { elevation: 12, stops: ["#197061", "#0f5046", "#082c2c"], x: 50, y: 2 },
];

const rad = Math.PI / 180;

/**
 * How high the sun stands over Oslo, in degrees, without refraction. NOAA's
 * solar position formulas: https://gml.noaa.gov/grad/solcalc/main.js
 */
export const sunElevation = (timestamp: number): number => {
  const t = (timestamp / 86_400_000 + 2440587.5 - 2451545) / 36525;
  const lon = (280.46646 + t * (36000.76983 + 0.0003032 * t)) * rad;
  const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * rad;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const center =
    Math.sin(anomaly) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * anomaly) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * rad;
  const apparent = lon + (center - 0.00569 - 0.00478 * Math.sin(omega)) * rad;
  const seconds = 21.448 - t * (46.815 + t * (0.00059 - 0.001813 * t));
  const obliquity = (23 + (26 + seconds / 60) / 60 + 0.00256 * Math.cos(omega)) * rad;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparent));
  const y = Math.tan(obliquity / 2) ** 2;
  const equationOfTime =
    (4 / rad) *
    (y * Math.sin(2 * lon) -
      2 * e * Math.sin(anomaly) +
      4 * e * y * Math.sin(anomaly) * Math.cos(2 * lon) -
      0.5 * y * y * Math.sin(4 * lon) -
      1.25 * e * e * Math.sin(2 * anomaly));
  const utcMinutes = (timestamp % 86_400_000) / 60_000;
  const hourAngle = ((utcMinutes + equationOfTime + 4 * OSLO.longitude) / 4 - 180) * rad;
  const latitude = OSLO.latitude * rad;
  return (
    Math.asin(
      Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    ) / rad
  );
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

const toOKLab = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(color.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const toHex = (channels: number[]) =>
  "#" +
  channels
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

/** Mixed in OKLab, so that red into green passes through no muddy grey. */
const mixColor = (from: string, to: string, t: number) => {
  const target = toOKLab(to);
  const [L, A, B] = toOKLab(from).map((v, i) => lerp(v, target[i], t));
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return toHex([
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]);
};

export const lightAtElevation = (elevation: number): StageLight => {
  const above = LIGHTS.findIndex((light) => elevation <= light.elevation);
  if (above === 0) return LIGHTS[0];
  if (above === -1) return LIGHTS[LIGHTS.length - 1];
  const from = LIGHTS[above - 1];
  const to = LIGHTS[above];
  const t = (elevation - from.elevation) / (to.elevation - from.elevation);
  return {
    stops: [0, 1, 2].map((i) => mixColor(from.stops[i], to.stops[i], t)) as StageLight["stops"],
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
  };
};

export const stageLightAt = (timestamp: number) => lightAtElevation(sunElevation(timestamp));
