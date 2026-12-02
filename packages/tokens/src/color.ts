/**
 * Colour maths for the theme builder and the contrast test: sRGB hex, OKLab
 * and OKLCH, WCAG 2.2 relative luminance and contrast ratio.
 *
 * OKLab is the space the builder works in and the space every gradient is
 * written in (`in oklab`), so what is computed here is what a browser draws.
 */

export type Rgb = [number, number, number];
export type Lab = [number, number, number];
export type Lch = { l: number; c: number; h: number };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** "#rgb", "#rrggbb" or "#rrggbbaa" (alpha ignored) to sRGB channels 0..1. */
export function hexToRgb(hex: string): Rgb {
  let h = hex.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) throw new Error(`not a hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
}

export function isHex(value: string): boolean {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

/** sRGB channels to "#rrggbb", clipping each channel into range. */
export function rgbToHex(rgb: Rgb): string {
  return `#${rgb.map((c) => Math.round(clamp01(c) * 255).toString(16).padStart(2, "0")).join("")}`;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);

/** Linear-light sRGB to OKLab, with the matrices CSS Color 4 gives. */
function linearToOklab([r, g, b]: Rgb): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab to linear-light sRGB, which may fall outside 0..1. */
export function oklabToLinear([L, a, b]: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function hexToOklab(hex: string): Lab {
  return linearToOklab(hexToRgb(hex).map(toLinear) as Rgb);
}

/** OKLab to hex, clipping channels the way browsers draw an out-of-range colour. */
export function oklabToHex(lab: Lab): string {
  return rgbToHex(oklabToLinear(lab).map(fromLinear) as Rgb);
}

export function oklabToLch([l, a, b]: Lab): Lch {
  const c = Math.hypot(a, b);
  const h = c < 1e-6 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l, c, h };
}

export function lchToOklab({ l, c, h }: Lch): Lab {
  const r = (h * Math.PI) / 180;
  return [l, c * Math.cos(r), c * Math.sin(r)];
}

export function hexToLch(hex: string): Lch {
  return oklabToLch(hexToOklab(hex));
}

function inGamut(lab: Lab): boolean {
  return oklabToLinear(lab).every((c) => c >= -1e-4 && c <= 1 + 1e-4);
}

/**
 * OKLCH to hex. A colour outside sRGB keeps its lightness and hue and loses
 * chroma until it fits, which keeps it closer to what was asked for than
 * clipping each channel.
 */
export function lchToHex(lch: Lch): string {
  const l = clamp01(lch.l);
  const c = Math.max(0, lch.c);
  if (inGamut(lchToOklab({ l, c, h: lch.h }))) return oklabToHex(lchToOklab({ l, c, h: lch.h }));
  let lo = 0;
  let hi = c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(lchToOklab({ l, c: mid, h: lch.h }))) lo = mid;
    else hi = mid;
  }
  return oklabToHex(lchToOklab({ l, c: lo, h: lch.h }));
}

/** A point between two colours, mixed in OKLab like color-mix(in oklab, a, b t). */
export function mixOklab(a: Lab, b: Lab, t: number): Lab {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function mixHex(a: string, b: string, t: number): string {
  return oklabToHex(mixOklab(hexToOklab(a), hexToOklab(b), t));
}

/** WCAG 2.2 relative luminance of sRGB channels 0..1. */
export function luminanceOfRgb(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => toLinear(clamp01(c)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function luminance(hex: string): number {
  return luminanceOfRgb(hexToRgb(hex));
}

/** WCAG 2.2 contrast ratio between two luminances. */
export function ratioOfLuminance(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export function ratio(a: string, b: string): number {
  return ratioOfLuminance(luminance(a), luminance(b));
}

/** Smallest angle between two hues, in degrees. */
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
