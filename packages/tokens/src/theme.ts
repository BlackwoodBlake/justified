/**
 * The theme generator behind the theme builder and the theme gallery.
 *
 * One base colour drives --primary, --ring and links, with a light and a dark
 * variant. A colour harmony around the base gives five colours, which become
 * --chart-1..5. Optional gradients cover the page background, a hero, cards
 * and the primary button (rest, hover and pressed). The neutrals and the
 * status colours stay Justified's own; the neutrals can take a faint tint of
 * the base. A shadow style gives four elevation levels (controls, cards,
 * popovers, dialogs) in a colour taken from the base.
 *
 * Every colour the generator picks is moved, if it must be, to the nearest
 * lightness that meets its pairs in src/contrast.ts. When someone keeps a
 * colour that does not, the generator uses it anyway and the check counts
 * the pairs below the bar; nothing is hidden.
 */
import { hexToLch, hexToOklab, hueDistance, isHex, lchToHex, type Lch, mixHex, ratio } from "./color.ts";
import { GRADIENTS, measure, measurePair, NON_TEXT, PAIRS, type Pair, type Result, TEXT } from "./contrast.ts";
import { type GradientKind, gradientCss } from "./gradient.ts";

export type Theme = "light" | "dark";
export type Vars = Record<string, string>;

// ------------------------------------------------------------ the fixed part

/** Justified's neutrals, as in tokens.css (a test keeps the two equal). */
export const NEUTRALS: Record<Theme, Vars> = {
  light: {
    background: "#ffffff",
    foreground: "#17171a",
    card: "#ffffff",
    "card-foreground": "#17171a",
    popover: "#ffffff",
    "popover-foreground": "#17171a",
    muted: "#f1f1f4",
    "muted-foreground": "#565661",
    accent: "#e9e9ee",
    "accent-foreground": "#17171a",
    border: "#d9d9df",
    secondary: "#f1f1f4",
    "secondary-foreground": "#17171a",
    input: "#84848f",
  },
  dark: {
    background: "#121214",
    foreground: "#f4f4f6",
    card: "#18181b",
    "card-foreground": "#f4f4f6",
    popover: "#18181b",
    "popover-foreground": "#f4f4f6",
    muted: "#26262b",
    "muted-foreground": "#a9a9b4",
    accent: "#2c2c32",
    "accent-foreground": "#f4f4f6",
    border: "#33333a",
    secondary: "#26262b",
    "secondary-foreground": "#f4f4f6",
    input: "#7a7a85",
  },
};

/** The status colours, as in tokens.css. A theme never changes them: they carry meaning, not brand. */
export const STATUS: Record<Theme, Vars> = {
  light: {
    destructive: "#b42318",
    "destructive-foreground": "#ffffff",
    success: "#17703a",
    "success-foreground": "#ffffff",
    warning: "#8a5300",
    "warning-foreground": "#ffffff",
    info: "#0a6283",
    "info-foreground": "#ffffff",
    overlay: "#00000080",
  },
  dark: {
    destructive: "#ff8a7a",
    "destructive-foreground": "#2b0804",
    success: "#5fd08e",
    "success-foreground": "#04210f",
    warning: "#f2b84b",
    "warning-foreground": "#2a1b00",
    info: "#6cc3ec",
    "info-foreground": "#03202e",
    overlay: "#00000080",
  },
};

// ------------------------------------------------------------- the input

export const HARMONIES = [
  { id: "analogous", label: "Analogous" },
  { id: "monochromatic", label: "Monochromatic" },
  { id: "triad", label: "Triad" },
  { id: "complementary", label: "Complementary" },
  { id: "split-complementary", label: "Split complementary" },
  { id: "square", label: "Square" },
  { id: "compound", label: "Compound" },
  { id: "shades", label: "Shades" },
] as const;

export type Harmony = (typeof HARMONIES)[number]["id"];

export const SURFACES = [
  { id: "background", token: "background-gradient", label: "Page background" },
  { id: "hero", token: "hero-gradient", label: "Hero" },
  { id: "card", token: "card-gradient", label: "Cards" },
  { id: "primary", token: "primary-gradient", label: "Primary button" },
] as const;

export type Surface = (typeof SURFACES)[number]["id"];

/**
 * Shadow styles. Soft is the default: cards, popovers and dialogs lift a
 * little, controls stay flat. Raised lifts more and gives controls a faint
 * shadow too. Crisp draws hard, offset shadows without blur, on controls as
 * well. None leaves every surface flat.
 *
 * A shadow is decoration and is never measured. It is never what shows that
 * something is a control: a field keeps its --input edge at 3:1 and a button
 * its label, whatever the style (WCAG 1.4.11).
 */
export const SHADOWS = [
  { id: "none", label: "None", hint: "No shadows. Surfaces stay flat and their borders set them apart." },
  { id: "soft", label: "Soft", hint: "Soft shadows on cards, popovers and dialogs. Buttons and fields stay flat." },
  { id: "raised", label: "Raised", hint: "Deeper shadows on cards, popovers and dialogs, and a faint one on buttons and fields." },
  { id: "crisp", label: "Crisp", hint: "Hard, offset shadows without blur, on buttons and fields too." },
] as const;

export type ShadowStyle = (typeof SHADOWS)[number]["id"];

/**
 * The elevation levels, as --elevation-<level>, which theme.css maps to
 * Tailwind's shadow-xs, shadow-sm, shadow-md and shadow-lg: controls, cards,
 * popovers and dialogs, the same levels shadcn's components use.
 */
export const ELEVATIONS = ["xs", "sm", "md", "lg"] as const;

export type GradientSpec = {
  kind: GradientKind;
  /** Degrees, for a linear gradient. */
  angle: number;
  /** Two or three indexes into the palette (0 = the base colour). */
  stops: number[];
};

export type ThemeInput = {
  /** The base colour, as hex. */
  base: string;
  harmony: Harmony;
  /** Corner radius in rem. */
  radius: number;
  /** Give the neutrals a faint tint of the base colour. */
  tint: boolean;
  gradients: Partial<Record<Surface, GradientSpec>>;
  /** The shadow style. Soft when left out, so themes made before shadows keep working. */
  shadow?: ShadowStyle;
  /**
   * Colours kept as chosen although they miss a pair ("Use anyway"), as
   * "<role>:<theme>", for example "primary:light" or "chart-3:dark".
   */
  exact: string[];
};

export const DEFAULT_INPUT: ThemeInput = {
  base: "#2346b0",
  harmony: "square",
  radius: 0.5,
  tint: false,
  gradients: {},
  shadow: "soft",
  exact: [],
};

export const RADIUS = { min: 0, max: 1.5, step: 0.125 } as const;

// ------------------------------------------------------------ the palette

const clampL = (l: number) => Math.min(0.92, Math.max(0.3, l));

/** Five colours around the base, by harmony. The first is always the base itself. */
export function palette(base: string, harmony: Harmony): string[] {
  const b = hexToLch(base);
  const at = (dh: number, dl = 0, cs = 1): string => lchToHex({ l: clampL(b.l + dl), c: b.c * cs, h: (b.h + dh + 360) % 360 });
  const rest: Record<Harmony, string[]> = {
    analogous: [at(-30), at(30), at(-60), at(60)],
    monochromatic: [at(0, 0.15, 0.6), at(0, -0.15), at(0, 0.28, 0.35), at(0, -0.25, 0.8)],
    triad: [at(120), at(240), at(0, 0.18, 0.6), at(120, -0.15)],
    complementary: [at(180), at(0, 0.2, 0.6), at(180, -0.15), at(0, -0.18)],
    "split-complementary": [at(150), at(210), at(0, 0.2, 0.6), at(150, -0.15)],
    square: [at(90), at(180), at(270), at(0, 0.2, 0.6)],
    compound: [at(30), at(180), at(210), at(0, -0.18)],
    shades: [at(0, -0.1), at(0, -0.2), at(0, 0.1), at(0, 0.2)],
  };
  return [lchToHex(b), ...rest[harmony]];
}

// ------------------------------------------------------------- fitting

/**
 * Moves a colour's lightness, keeping its hue and as much chroma as fits,
 * until `ok` holds. Goes darker when `dir` is -1 and lighter when +1.
 * Returns the colour itself when it already passes, and the extreme when
 * nothing does.
 */
function fitLightness(hex: string, dir: -1 | 1, ok: (h: string) => boolean): string {
  if (ok(hex)) return hex;
  const lch = hexToLch(hex);
  for (let l = lch.l; l >= 0 && l <= 1; l += dir * 0.004) {
    const candidate = lchToHex({ ...lch, l });
    if (ok(candidate)) return candidate;
  }
  return dir === -1 ? lchToHex({ ...lch, l: 0.05 }) : lchToHex({ ...lch, l: 0.98 });
}

/** Whether every pair in `pairs` passes for `vars`. */
function passes(vars: Vars, pairs: Pair[], theme: Theme): boolean {
  return pairs.every((p) => measurePair(vars, p, theme)?.pass ?? true);
}

const pairsWith = (token: string) => PAIRS.filter((p) => p.fg === token || p.bg === token);

/** Distance between two colours in OKLab. */
function distance(a: string, b: string): number {
  const [x, y] = [hexToOklab(a), hexToOklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** The darkest or lightest tint of a hue, for text on a fill. */
function inkFor(fill: string, hue: number, chroma: number): string {
  const dark = lchToHex({ l: 0.2, c: Math.min(chroma, 0.07), h: hue });
  return ratio("#ffffff", fill) >= ratio(dark, fill) ? "#ffffff" : dark;
}

// ---------------------------------------------------------- the output

export type Adjustment = {
  /** "<role>:<theme>", the key "Use anyway" puts in `exact`. */
  key: string;
  role: string;
  theme: Theme;
  /** The colour as chosen, or the gradient as chosen. */
  chosen: string;
  /** The nearest colour, or gradient, that meets the pairs. */
  fitted: string;
  /** Whether the theme uses the chosen value anyway. */
  kept: boolean;
};

export type Notice = { id: string; text: string };

export type GeneratedTheme = {
  input: ThemeInput;
  palette: string[];
  light: Vars;
  dark: Vars;
  /** Colours moved to meet their pairs, or kept as chosen with "Use anyway". */
  adjustments: Adjustment[];
  /** Advice that is not about contrast. */
  notices: Notice[];
};

/** Tokens a theme sets, in the order they are written out. */
export const THEME_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "border",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "input",
  "ring",
  "destructive",
  "destructive-foreground",
  "success",
  "success-foreground",
  "warning",
  "warning-foreground",
  "info",
  "info-foreground",
  "overlay",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "background-gradient",
  "hero-gradient",
  "card-gradient",
  "primary-gradient",
  "primary-gradient-hover",
  "primary-gradient-active",
  "elevation-xs",
  "elevation-sm",
  "elevation-md",
  "elevation-lg",
  "radius",
] as const;

/** Lightness and chroma of each surface's tints, per theme. */
const TINT: Record<Exclude<Surface, "primary">, Record<Theme, { l: number; c: number }>> = {
  background: { light: { l: 0.972, c: 0.03 }, dark: { l: 0.2, c: 0.03 } },
  hero: { light: { l: 0.93, c: 0.065 }, dark: { l: 0.26, c: 0.055 } },
  card: { light: { l: 0.985, c: 0.022 }, dark: { l: 0.225, c: 0.028 } },
};

function tintNeutrals(vars: Vars, theme: Theme, hue: number): Vars {
  const out = { ...vars };
  for (const token of Object.keys(NEUTRALS[theme])) {
    const lch = hexToLch(vars[token]);
    const text = token.endsWith("foreground") || token === "input";
    out[token] = lchToHex({ l: lch.l, c: text ? 0.018 : theme === "light" ? 0.008 : 0.014, h: hue });
  }
  return out;
}

// ------------------------------------------------------------ the shadows

/** No shadow. Written as a transparent shadow, not none, so it still works in a list with the focus ring. */
const FLAT = "0 0 #0000";

const alpha = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

/**
 * The four elevation levels of a style, in one theme. Soft and raised shadows take
 * a dark, faint tint of the base hue; in dark they are near black and stronger, so
 * they still show on a dark page. Crisp uses an opaque ink: dark in light, and in
 * dark a mid tone of the base, since a black offset would not show there.
 */
export function elevations(style: ShadowStyle, base: string, theme: Theme): Record<(typeof ELEVATIONS)[number], string> {
  const { c, h } = hexToLch(base);
  const dark = theme === "dark";
  const tone = dark ? lchToHex({ l: 0.08, c: Math.min(c, 0.02), h }) : lchToHex({ l: 0.25, c: Math.min(c, 0.05), h });
  const k = dark ? 3.5 : 1;
  const s = (a: number) => alpha(tone, Math.min(1, a * k));
  const ink = dark ? lchToHex({ l: 0.48, c: Math.min(c, 0.1), h }) : lchToHex({ l: 0.22, c: Math.min(c, 0.06), h });
  switch (style) {
    case "none":
      return { xs: FLAT, sm: FLAT, md: FLAT, lg: FLAT };
    case "soft":
      return {
        xs: FLAT,
        sm: `0 1px 2px 0 ${s(0.06)}, 0 1px 3px 0 ${s(0.08)}`,
        md: `0 2px 4px -1px ${s(0.08)}, 0 4px 8px -2px ${s(0.1)}`,
        lg: `0 8px 16px -4px ${s(0.12)}, 0 16px 32px -8px ${s(0.16)}`,
      };
    case "raised":
      return {
        xs: `0 1px 2px 0 ${s(0.1)}`,
        sm: `0 2px 4px -1px ${s(0.1)}, 0 6px 12px -2px ${s(0.12)}`,
        md: `0 6px 12px -3px ${s(0.14)}, 0 12px 24px -6px ${s(0.16)}`,
        lg: `0 16px 32px -8px ${s(0.2)}, 0 32px 64px -16px ${s(0.24)}`,
      };
    case "crisp":
      return { xs: `2px 2px 0 0 ${ink}`, sm: `4px 4px 0 0 ${ink}`, md: `4px 4px 0 0 ${ink}`, lg: `6px 6px 0 0 ${ink}` };
  }
}

function validate(input: ThemeInput): void {
  if (!isHex(input.base)) throw new Error(`base must be a hex colour: ${input.base}`);
  if (!HARMONIES.some((h) => h.id === input.harmony)) throw new Error(`unknown harmony: ${input.harmony}`);
  if (input.shadow !== undefined && !SHADOWS.some((s) => s.id === input.shadow)) throw new Error(`unknown shadow style: ${input.shadow}`);
  if (!(input.radius >= RADIUS.min && input.radius <= RADIUS.max)) throw new Error(`radius must be ${RADIUS.min} to ${RADIUS.max} rem`);
  for (const [surface, g] of Object.entries(input.gradients)) {
    if (!g) continue;
    if (g.stops.length < 2 || g.stops.length > 3 || g.stops.some((i) => !Number.isInteger(i) || i < 0 || i > 4)) {
      throw new Error(`${surface}: a gradient takes two or three palette colours (0 to 4)`);
    }
  }
}

/** Builds a theme: every colour token in both themes, the gradients, the shadows and the radius. */
export function generateTheme(input: ThemeInput): GeneratedTheme {
  validate(input);
  const pal = palette(input.base, input.harmony);
  const baseLch = hexToLch(pal[0]);
  const adjustments: Adjustment[] = [];
  const notices: Notice[] = [];
  const exact = new Set(input.exact);
  const out = {} as Record<Theme, Vars>;

  for (const theme of ["light", "dark"] as const) {
    const dir = theme === "light" ? -1 : 1;
    let vars: Vars = { ...NEUTRALS[theme], ...STATUS[theme] };
    if (input.tint) vars = tintNeutrals(vars, theme, baseLch.h);
    for (const s of SURFACES) {
      vars[s.token] = "none";
      if (s.id === "primary") vars["primary-gradient-hover"] = vars["primary-gradient-active"] = "none";
    }

    // A colour as chosen, or the nearest that meets its pairs.
    const choose = (role: string, chosen: string, fitted: string, chosenOk: boolean): string => {
      if (chosenOk) return chosen;
      const key = `${role}:${theme}`;
      const kept = exact.has(key);
      adjustments.push({ key, role, theme, chosen, fitted, kept });
      return kept ? chosen : fitted;
    };

    // Surface gradients start as faint tints of the chosen palette colours.
    const tints = (surface: Exclude<Surface, "primary">, step: number): string => {
      const spec = input.gradients[surface]!;
      const band = TINT[surface][theme];
      const l = band.l + (theme === "light" ? 1 : -1) * step * 0.004;
      const c = band.c * Math.max(0, 1 - step / 40);
      return gradientCss({ kind: spec.kind, angle: spec.angle, stops: spec.stops.map((i) => lchToHex({ l, c, h: hexToLch(pal[i]).h })) });
    };
    const surfaces = SURFACES.filter((s) => s.id !== "primary" && input.gradients[s.id]) as { id: Exclude<Surface, "primary">; token: string }[];
    for (const s of surfaces) vars[s.token] = tints(s.id, 0);

    // The base colour: primary, ring and links, with a label colour that reads on it, on the page and on any surface gradient.
    const primaryPairs = [...pairsWith("primary"), ...pairsWith("ring"), ...pairsWith("primary-foreground")].filter((p) => !p.bg.startsWith("primary-gradient"));
    const withPrimary = (hex: string): Vars => {
      const v: Vars = { ...vars, primary: hex, ring: hex };
      v["primary-foreground"] = inkFor(hex, baseLch.h, baseLch.c);
      return v;
    };
    const primaryOk = (hex: string) => passes(withPrimary(hex), primaryPairs, theme);
    // In dark, a colour moved only to the bare minimum looks dim next to light text; aim for 6:1 when moving it there.
    const comfortable = (hex: string) => primaryOk(hex) && (theme === "light" || ratio(hex, vars.background) >= 6);
    const fittedPrimary = fitLightness(pal[0], dir, comfortable);
    const primary = choose("primary", pal[0], primaryOk(fittedPrimary) ? fittedPrimary : fitLightness(pal[0], dir, primaryOk), primaryOk(pal[0]));
    vars = withPrimary(primary);

    // Chart colours: the palette, each meeting 3:1 against the page and cards. A moved colour
    // that lands next to another is moved further, so the series stay apart.
    const charts: string[] = [];
    pal.forEach((colour, i) => {
      const token = `chart-${i + 1}`;
      const ok = (hex: string) => passes({ ...vars, [token]: hex }, pairsWith(token), theme);
      // As with the primary, a colour moved in dark aims a little higher than the minimum, so the series do not look dim.
      let fitted = fitLightness(colour, dir, (hex) => ok(hex) && (theme === "light" || ratio(hex, vars.background) >= 4.5));
      if (fitted !== colour) {
        for (let n = 0; n < 30 && charts.some((c) => distance(c, fitted) < 0.07); n++) {
          const lch = hexToLch(fitted);
          const l = lch.l + dir * 0.02;
          if (l < 0.15 || l > 0.97) break;
          fitted = lchToHex({ ...lch, l });
        }
      }
      vars[token] = choose(token, colour, fitted, ok(colour));
      charts.push(vars[token]);
    });

    // Surface gradients made fainter until the pairs on them pass. A pair that fails on the plain
    // surface too (a colour kept with "Use anyway") does not count: fading cannot fix it.
    for (const s of surfaces) {
      const fallback = GRADIENTS[s.token];
      const fixable = pairsWith(s.token).filter((p) => passes(vars, [{ ...p, bg: fallback }], theme));
      for (let step = 0; step <= 60; step++) {
        vars[s.token] = tints(s.id, step);
        if (passes(vars, fixable, theme)) break;
      }
    }

    // The primary button's gradient, in three states. Hover moves it towards the page, a press towards the text, as the solid button does.
    const spec = input.gradients.primary;
    if (spec) {
      const states = (stops: string[]): [string, string, string] => [
        gradientCss({ kind: spec.kind, angle: spec.angle, stops }),
        gradientCss({ kind: spec.kind, angle: spec.angle, stops: stops.map((c) => mixHex(c, vars.background, 0.1)) }),
        gradientCss({ kind: spec.kind, angle: spec.angle, stops: stops.map((c) => mixHex(c, vars.foreground, 0.2)) }),
      ];
      const buttonPairs = PAIRS.filter((p) => p.bg.startsWith("primary-gradient"));
      const ok = (stops: string[]) => {
        const [rest, hover, active] = states(stops);
        return passes({ ...vars, "primary-gradient": rest, "primary-gradient-hover": hover, "primary-gradient-active": active }, buttonPairs, theme);
      };
      const chosen = spec.stops.map((i) => pal[i]);
      // Away from the label: darker under a light label, lighter under a dark one.
      const away: -1 | 1 = ratio(vars["primary-foreground"], "#000000") > ratio(vars["primary-foreground"], "#ffffff") ? -1 : 1;
      const pl = hexToLch(vars.primary).l;
      let fitted = chosen.map((c) => lchToHex({ ...hexToLch(c), l: pl }));
      for (let step = 0; step < 200 && !ok(fitted); step++) {
        fitted = fitted.map((c) => {
          const lch: Lch = hexToLch(c);
          return lchToHex({ ...lch, l: Math.min(1, Math.max(0, lch.l + away * 0.004)) });
        });
      }
      const cssChosen = gradientCss({ kind: spec.kind, angle: spec.angle, stops: chosen });
      const cssFitted = gradientCss({ kind: spec.kind, angle: spec.angle, stops: fitted });
      const used = choose("primary-gradient", cssChosen, cssFitted, ok(chosen)) === cssChosen ? chosen : fitted;
      [vars["primary-gradient"], vars["primary-gradient-hover"], vars["primary-gradient-active"]] = states(used);
    }

    const levels = elevations(input.shadow ?? "soft", pal[0], theme);
    for (const level of ELEVATIONS) vars[`elevation-${level}`] = levels[level];
    vars.radius = `${input.radius}rem`;
    out[theme] = vars;
  }

  // A primary close to the error colour makes a primary button read as a destructive one.
  const red = hexToLch(STATUS.light.destructive);
  if (baseLch.c > 0.08 && hueDistance(baseLch.h, red.h) < 20) {
    notices.push({
      id: "destructive",
      text: "Your base colour is close to the error colour. People may read a primary button as a destructive one, so keep the destructive button's wording and icon clear.",
    });
  }

  return { input, palette: pal, light: out.light, dark: out.dark, adjustments, notices };
}

/** Measures every pair of a generated theme in both themes. */
export function checkTheme(theme: GeneratedTheme): Result[] {
  return measure({ light: theme.light, dark: theme.dark });
}

/** Pairs below their minimum. */
export function failures(results: Result[]): Result[] {
  return results.filter((r) => !r.pass);
}

/** "All 72 pairs meet WCAG contrast" or "3 pairs below WCAG contrast". */
export function contrastSummary(results: Result[]): string {
  const n = failures(results).length;
  if (n === 0) return `All ${results.length} pairs meet WCAG contrast`;
  return `${n} ${n === 1 ? "pair" : "pairs"} below WCAG contrast`;
}

/** The WCAG success criterion a pair is measured against. */
export function criterion(pair: Pair): string {
  return pair.min >= TEXT ? "1.4.3 Contrast (Minimum)" : pair.min >= NON_TEXT ? "1.4.11 Non-text Contrast" : "";
}

// ---------------------------------------------------------- the exports

const ORDER = THEME_TOKENS as readonly string[];

function block(selector: string, vars: Vars, colorScheme: Theme): string {
  const lines = ORDER.filter((t) => t in vars && (selector === ":root" || t !== "radius")).map((t) => `  --${t}: ${vars[t]};`);
  return `${selector} {\n  color-scheme: ${colorScheme};\n${lines.join("\n")}\n}`;
}

const USAGE = `/*
 * Gradients sit over the solid colours, which stay as the fallback.
 * Justified's Button reads --primary-gradient and its hover and pressed states.
 * For the others, add the gradient where the surface is:
 *   page: body { background-image: var(--background-gradient); }
 *   hero: class="bg-background bg-(image:--hero-gradient)"
 *   card: class="bg-card bg-(image:--card-gradient)"
 * A gradient set to none is not in use.
 */`;

/** Tailwind's shadow sizes read the elevation tokens; Justified's theme.css already does this. */
const SHADOW_THEME = `/* Shadows: shadow-xs (controls), shadow-sm (cards), shadow-md (popovers) and shadow-lg (dialogs)
   read the theme. Leave this out if you import Justified's theme.css, which already maps them. */
@theme inline {
${ELEVATIONS.map((l) => `  --shadow-${l}: var(--elevation-${l});`).join("\n")}
}`;

/** The theme as CSS to paste after Justified's tokens, or in place of shadcn's theme block. */
export function themeToCss(theme: GeneratedTheme, name: string): string {
  const results = checkTheme(theme);
  const failed = failures(results);
  const head = [
    `/* ${name}: a Justified theme. ${contrastSummary(results)} (WCAG 2.2, light and dark).`,
    ...failed.map((r) => ` *   ${r.theme}: --${r.fg} on --${r.bg} (${r.use}) is ${r.ratio.toFixed(2)}:1, needs ${r.min}:1`),
    ` * Made with https://blackwoodblake.com/design-system/theme-builder/ */`,
  ].join("\n");
  const hasGradient = Object.keys(theme.input.gradients).length > 0;
  return [head, block(":root", theme.light, "light"), block(".dark", theme.dark, "dark"), SHADOW_THEME, hasGradient ? USAGE : ""].filter(Boolean).join("\n\n") + "\n";
}

const pick = (vars: Vars) => Object.fromEntries(ORDER.filter((t) => t in vars).map((t) => [t, vars[t]]));

/** The theme as a shadcn registry item (registry:theme). */
export function themeToRegistryItem(theme: GeneratedTheme, opts: { name: string; title: string; description: string }) {
  const results = checkTheme(theme);
  const light = pick(theme.light);
  const dark = pick(theme.dark);
  delete dark.radius;
  const css: Record<string, unknown> = {
    ":root": { "color-scheme": "light" },
    ".dark": { "color-scheme": "dark" },
  };
  if (theme.input.gradients.background) css["@layer base"] = { body: { "background-image": "var(--background-gradient)" } };
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: opts.name,
    type: "registry:theme",
    title: opts.title,
    description: `${opts.description} ${contrastSummary(results)} (WCAG 2.2, light and dark).`,
    cssVars: {
      theme: {
        ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`color-chart-${n}`, `var(--chart-${n})`])),
        ...Object.fromEntries(ELEVATIONS.map((l) => [`shadow-${l}`, `var(--elevation-${l})`])),
      },
      light,
      dark,
    },
    css,
  };
}

// ------------------------------------------------------------ the link

/**
 * The theme as a short query string for a link, for example
 * "base=2346b0&harmony=triad&radius=0.5&primary=l135.0.1".
 * A gradient is written as its kind (l or r), its angle and its palette indexes.
 */
export function encodeTheme(input: ThemeInput, name?: string): string {
  const p = new URLSearchParams();
  if (name) p.set("name", name);
  p.set("base", input.base.replace("#", "").toLowerCase());
  p.set("harmony", input.harmony);
  p.set("radius", String(input.radius));
  if (input.tint) p.set("tint", "1");
  if (input.shadow && input.shadow !== "soft") p.set("shadow", input.shadow);
  for (const s of SURFACES) {
    const g = input.gradients[s.id];
    if (g) p.set(s.id, `${g.kind[0]}${Math.round(g.angle)}.${g.stops.join(".")}`);
  }
  if (input.exact.length) p.set("exact", input.exact.join(","));
  return p.toString();
}

/** Reads a link's query string back. Returns null when it holds no valid theme. */
export function decodeTheme(query: string): { input: ThemeInput; name?: string } | null {
  try {
    const p = new URLSearchParams(query.replace(/^[#?]/, ""));
    const base = `#${p.get("base") ?? ""}`;
    const gradients: ThemeInput["gradients"] = {};
    for (const s of SURFACES) {
      const v = p.get(s.id);
      const m = v?.match(/^([lr])(\d{1,3})((?:\.\d){2,3})$/);
      if (m) gradients[s.id] = { kind: m[1] === "l" ? "linear" : "radial", angle: Number(m[2]) % 360, stops: m[3].slice(1).split(".").map(Number) };
    }
    const input: ThemeInput = {
      base,
      harmony: (p.get("harmony") ?? "analogous") as Harmony,
      radius: Number(p.get("radius") ?? DEFAULT_INPUT.radius),
      tint: p.get("tint") === "1",
      gradients,
      shadow: (p.get("shadow") ?? "soft") as ShadowStyle,
      exact: (p.get("exact") ?? "").split(",").filter((k) => /^[a-z0-9-]+:(light|dark)$/.test(k)),
    };
    validate(input);
    return { input, name: p.get("name") ?? undefined };
  } catch {
    return null;
  }
}
