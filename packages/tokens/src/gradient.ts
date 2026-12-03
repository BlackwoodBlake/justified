/**
 * Gradient tokens: how they are written, read and measured.
 *
 * A gradient token is a CSS linear or radial gradient with two or three
 * opaque hex stops, always interpolated `in oklab`. Because the stops are
 * opaque and the interpolation space is named, the colours along the
 * gradient are known without drawing it: every point is an OKLab mix of two
 * neighbouring stops. Text and rings on a gradient are measured against its
 * worst point, which can lie between two stops.
 */
import { hexToOklab, hexToRgb, isHex, type Lab, luminanceOfRgb, mixOklab, oklabToHex, oklabToLinear, ratioOfLuminance, type Rgb } from "./color.ts";

export type GradientKind = "linear" | "radial";

export type Gradient = {
  kind: GradientKind;
  /** Degrees for a linear gradient, as in CSS (0 = to top, 90 = to right). */
  angle: number;
  /** Two or three opaque hex colours, first to last. */
  stops: string[];
};

/** The CSS value of a gradient token. */
export function gradientCss(g: Gradient): string {
  if (g.stops.length < 2 || g.stops.length > 3) throw new Error("a gradient has two or three stops");
  const shape = g.kind === "linear" ? `${Math.round(g.angle)}deg in oklab` : "circle at 0% 0% in oklab";
  return `${g.kind}-gradient(${shape}, ${g.stops.join(", ")})`;
}

/** Whether a token's value is a gradient. */
export function isGradient(value: string): boolean {
  return /^(?:linear|radial)-gradient\(/i.test(value.trim());
}

/** Splits a function's arguments at top-level commas. */
function args(inner: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of inner) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/**
 * Reads a gradient token. Throws when it is not one Justified can measure:
 * not linear or radial, not `in oklab`, or a stop that is not an opaque hex
 * colour (with an optional percentage position).
 */
export function parseGradient(value: string): Gradient {
  const m = value.trim().match(/^(linear|radial)-gradient\((.*)\)$/is);
  if (!m) throw new Error(`not a gradient: ${value}`);
  const [head, ...rest] = args(m[2]);
  if (!/\bin\s+oklab\b/i.test(head)) throw new Error(`a gradient token must say "in oklab" before its stops: ${value}`);
  if (rest.length < 2 || rest.length > 3) throw new Error(`a gradient token has two or three stops: ${value}`);
  const stops = rest.map((s) => {
    const [colour, ...pos] = s.split(/\s+/);
    if (!isHex(colour) || pos.some((p) => !/^\d+(?:\.\d+)?%$/.test(p))) {
      throw new Error(`each gradient stop must be an opaque hex colour, optionally with a position: ${s}`);
    }
    return colour;
  });
  const angle = Number(head.match(/(-?\d+(?:\.\d+)?)deg/)?.[1] ?? 180);
  return { kind: m[1].toLowerCase() as GradientKind, angle, stops };
}

/** Samples per segment between two stops. Luminance along an OKLab segment is a smooth cubic, so this finds its extremes to well within 0.01 of the ratio. */
const STEPS = 512;

function luminanceAt(lab: Lab): number {
  // Browsers draw an out-of-range mix by clipping each channel; measure what is drawn.
  const lin = oklabToLinear(lab).map((c) => Math.min(1, Math.max(0, c))) as Rgb;
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export type Worst = { ratio: number; hex: string; at: number };

/**
 * The lowest contrast between a solid colour and any point of a gradient,
 * the point's colour and where it lies (0 = first stop, 1 = last).
 */
export function worstPoint(fgHex: string, g: Gradient | string): Worst {
  const grad = typeof g === "string" ? parseGradient(g) : g;
  const fgL = luminanceOfRgb(hexToRgb(fgHex));
  const labs = grad.stops.map(hexToOklab);
  const segments = labs.length - 1;
  let worst: Worst = { ratio: Infinity, hex: grad.stops[0], at: 0 };
  for (let s = 0; s < segments; s++) {
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const lab = mixOklab(labs[s], labs[s + 1], t);
      const r = ratioOfLuminance(fgL, luminanceAt(lab));
      if (r < worst.ratio) worst = { ratio: r, hex: oklabToHex(lab), at: (s + t) / segments };
    }
  }
  return worst;
}

