/**
 * The theme generator behind the theme builder and the theme gallery.
 *
 * One base colour drives --primary, --ring and links, with a light and a dark
 * variant. A colour harmony around the base gives five colours, which become
 * --chart-1..5. Optional gradients cover the page background, a hero, cards
 * and the primary button (rest, hover and pressed). The neutrals and the
 * status colours stay Justified's own; the neutrals can take a faint tint of
 * the base. A shadow style gives four elevation levels (controls, cards,
 * popovers, dialogs) in a colour taken from the base. Typography is a font
 * pair from a short list of free fonts, a type scale, a line height and a
 * heading weight; body text stays 16 px with a line height of at least 1.5.
 * Density scales the spacing unit that every padding, gap and height is a
 * multiple of; text sizes and the 24 px minimum for targets do not change.
 *
 * Every colour the generator picks is moved, if it must be, to the nearest
 * lightness that meets its pairs in src/contrast.ts. When someone keeps a
 * colour that does not, the generator uses it anyway and the check counts
 * the pairs below the bar; nothing is hidden.
 */
import { hexToLch, hexToOklab, hueDistance, isHex, lchToHex, type Lch, mixHex, parseColor, ratio } from "./color.ts";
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

// ------------------------------------------------------------ typography

const SANS_STACK = `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
const SERIF_STACK = `ui-serif, Georgia, Cambria, "Times New Roman", serif`;

/**
 * The fonts a theme can use. Each is free under the SIL Open Font License,
 * on Google Fonts and as a self-hosted npm package from Fontsource, and
 * covers the weights 400 to 700. No commercial fonts. `shadcn` says whether
 * shadcn's registry has a font item for it (font-<slug> and font-heading-<slug>);
 * for the others Justified's registry has its own, in the same form.
 */
export const FONT_FAMILIES = {
  Inter: { kind: "sans", npm: "@fontsource-variable/inter", shadcn: true },
  Geist: { kind: "sans", npm: "@fontsource-variable/geist", shadcn: true },
  "Atkinson Hyperlegible Next": { kind: "sans", npm: "@fontsource-variable/atkinson-hyperlegible-next", shadcn: false },
  Manrope: { kind: "sans", npm: "@fontsource-variable/manrope", shadcn: true },
  "Space Grotesk": { kind: "sans", npm: "@fontsource-variable/space-grotesk", shadcn: true },
  "Source Sans 3": { kind: "sans", npm: "@fontsource-variable/source-sans-3", shadcn: true },
  Fraunces: { kind: "serif", npm: "@fontsource-variable/fraunces", shadcn: false },
  "Source Serif 4": { kind: "serif", npm: "@fontsource-variable/source-serif-4", shadcn: false },
} as const;

export type FontFamily = keyof typeof FONT_FAMILIES;

/** Font pairs: one for headings, one for everything else. System uses the visitor's own font and downloads nothing. */
export const FONTS = [
  { id: "system", label: "System", heading: null, body: null, hint: "The visitor's own system font. Nothing to download, and text shows at once." },
  { id: "inter", label: "Inter", heading: "Inter", body: "Inter", hint: "Inter for everything: neutral and easy to read on screens." },
  { id: "geist", label: "Geist", heading: "Geist", body: "Geist", hint: "Geist for everything: clean and a little technical." },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    heading: "Atkinson Hyperlegible Next",
    body: "Atkinson Hyperlegible Next",
    hint: "Atkinson Hyperlegible Next for everything, drawn so that letters that look alike are easy to tell apart.",
  },
  { id: "manrope", label: "Manrope", heading: "Manrope", body: "Manrope", hint: "Manrope for everything: open, rounded and friendly." },
  { id: "space-grotesk", label: "Space Grotesk and Inter", heading: "Space Grotesk", body: "Inter", hint: "Space Grotesk headings with Inter text: technical with some character." },
  { id: "fraunces", label: "Fraunces and Inter", heading: "Fraunces", body: "Inter", hint: "Fraunces serif headings with Inter text: warm and editorial." },
  { id: "source", label: "Source Serif and Source Sans", heading: "Source Serif 4", body: "Source Sans 3", hint: "Source Serif 4 headings with Source Sans 3 text, for long, calm reading." },
] as const satisfies readonly { id: string; label: string; heading: FontFamily | null; body: FontFamily | null; hint: string }[];

export type FontPair = (typeof FONTS)[number]["id"];

/** The text sizes, smallest first, as in tokens.css and Tailwind (text-xs to text-4xl). */
export const TEXT_SIZES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"] as const;
type TextSize = (typeof TEXT_SIZES)[number];

/** Tailwind's sizes and line heights in rem, which tokens.css uses. */
const STANDARD_SIZES: Record<TextSize, [number, number]> = {
  xs: [0.75, 1],
  sm: [0.875, 1.25],
  base: [1, 1.5],
  lg: [1.125, 1.75],
  xl: [1.25, 1.75],
  "2xl": [1.5, 2],
  "3xl": [1.875, 2.25],
  "4xl": [2.25, 2.5],
};

/**
 * Type scales. Standard is Tailwind's. The others multiply each step above the
 * body size by a fixed ratio. Body text (base) stays 1rem, 16 px at the browser's
 * default, in every scale, and xs and sm stay as they are.
 */
export const SCALES = [
  { id: "compact", label: "Compact", ratio: 1.125, hint: "Small steps between sizes, for dense screens and tools." },
  { id: "standard", label: "Standard", ratio: 0, hint: "Tailwind's sizes, the ones shadcn is drawn with." },
  { id: "expressive", label: "Expressive", ratio: 1.25, hint: "Large steps, for big headings on marketing pages." },
] as const;

export type Scale = (typeof SCALES)[number]["id"];

/** Line heights for running text. Body text never goes below 1.5 (WCAG 1.4.8 and 1.4.12). */
export const LEADINGS = [
  { id: "standard", label: "Standard", hint: "1.5 for body text." },
  { id: "relaxed", label: "Relaxed", hint: "1.625 for body text, and more room in small text." },
] as const;

export type Leading = (typeof LEADINGS)[number]["id"];

/** Heading weights. None below 500, so headings stand apart from body text by more than size. */
export const HEADING_WEIGHTS = [
  { value: 500, label: "Medium" },
  { value: 600, label: "Semibold" },
  { value: 700, label: "Bold" },
] as const;

export type HeadingWeight = (typeof HEADING_WEIGHTS)[number]["value"];

// ------------------------------------------------------------ density

/**
 * Density presets. Each sets --space-unit, Tailwind's --spacing, which every
 * padding, gap, height and width class is a multiple of: Normal is Tailwind's
 * 0.25rem (4 px). Text sizes have their own tokens and do not change.
 *
 * A target never gets smaller than 24 by 24 px (WCAG 2.5.8, ACT-006), whatever
 * the density: Justified's components take their minimum from --target-min,
 * which is in rem and not a multiple of the unit. Compact goes no lower than
 * 0.875, so a 32 px button in shadcn's own components stays above 24 px too.
 */
export const DENSITIES = [
  { id: "compact", label: "Compact", factor: 0.875, hint: "Less padding and smaller gaps, for tools and data that fill the screen." },
  { id: "normal", label: "Normal", factor: 1, hint: "Tailwind's spacing, 4 px a step, which shadcn is drawn with." },
  { id: "spacious", label: "Spacious", factor: 1.125, hint: "More padding and larger gaps, for calm pages with room to breathe. Buttons and fields reach 45 px." },
] as const;

export type Density = (typeof DENSITIES)[number]["id"];

/** The spacing unit of a density, in rem. */
export function spaceUnit(density: Density): number {
  return 0.25 * DENSITIES.find((d) => d.id === density)!.factor;
}

// ------------------------------------------------------------- motion

/**
 * Motion presets: how long things take (speed) and how they move (curve). Each
 * sets the motion tokens, which Justified's components and Tailwind's default
 * transition read.
 *
 * Whatever the preset, movement stops when the person asks for reduced motion
 * (VIS-006): the components move only under motion-safe:, and tokens.css and
 * every export reset the movement of tw-animate-css, so shadcn's dialogs and
 * popovers fade in place. Fades and colour changes keep their duration, since a
 * short fade still shows that something changed.
 */
export const SPEEDS = [
  { id: "brisk", label: "Brisk", durations: [90, 150, 240], hint: "Short and quick, for tools people use all day." },
  { id: "standard", label: "Standard", durations: [120, 200, 320], hint: "120, 200 and 320 ms: quick enough to feel direct, long enough to follow." },
  { id: "calm", label: "Calm", durations: [160, 280, 440], hint: "Slower and softer, for calm pages. Still under half a second." },
] as const;

export type Speed = (typeof SPEEDS)[number]["id"];

/** The motion durations, smallest first: fast for colour and small controls, normal for popovers and dialogs, slow for large surfaces. */
export const DURATIONS = ["fast", "normal", "slow"] as const;

/** The three curves of a preset: standard for things that change in place, enter for things that appear, exit for things that leave. */
export const CURVES = [
  {
    id: "standard",
    label: "Standard",
    ease: { standard: "cubic-bezier(0.2, 0, 0, 1)", enter: "cubic-bezier(0, 0, 0, 1)", exit: "cubic-bezier(0.3, 0, 1, 1)" },
    hint: "Starts at once and settles softly, which feels decisive.",
  },
  {
    id: "gentle",
    label: "Gentle",
    ease: { standard: "cubic-bezier(0.4, 0, 0.2, 1)", enter: "cubic-bezier(0, 0, 0.2, 1)", exit: "cubic-bezier(0.4, 0, 1, 1)" },
    hint: "Eases in and out evenly, which feels smooth and quiet.",
  },
  {
    id: "lively",
    label: "Lively",
    // Only entrances overshoot. A colour change or a switch that overshoots looks like a fault.
    ease: { standard: "cubic-bezier(0.2, 0, 0, 1)", enter: "cubic-bezier(0.34, 1.36, 0.64, 1)", exit: "cubic-bezier(0.3, 0, 1, 1)" },
    hint: "Dialogs and popovers grow a little past their size and settle back. Colour changes stay even.",
  },
] as const;

export type Curve = (typeof CURVES)[number]["id"];

/** The motion tokens of a theme: the same in light and dark. */
export function motion(input: Pick<ThemeInput, "speed" | "curve">): Vars {
  const speed = SPEEDS.find((s) => s.id === (input.speed ?? "standard"))!;
  const curve = CURVES.find((c) => c.id === (input.curve ?? "standard"))!;
  const vars: Vars = {};
  DURATIONS.forEach((d, i) => (vars[`motion-duration-${d}`] = `${speed.durations[i]}ms`));
  for (const k of ["standard", "enter", "exit"] as const) vars[`motion-ease-${k}`] = curve.ease[k];
  return vars;
}

/**
 * Turns off the movement of tw-animate-css, which shadcn's components animate
 * with, when the person asks for reduced motion, and keeps its fades (VIS-006).
 * It resets the enter and exit variables rather than the animation, so a dialog
 * still fades in place and a sheet fades in instead of sliding. Scrolling is
 * instant. Unlayered and important, so it wins over the utility classes.
 */
export const REDUCED_MOTION_SELECTOR = "*, ::before, ::after";
export const REDUCED_MOTION: Record<string, string> = {
  ...Object.fromEntries(
    (["enter", "exit"] as const).flatMap((k) => [
      [`--tw-${k}-translate-x`, "0 !important"],
      [`--tw-${k}-translate-y`, "0 !important"],
      [`--tw-${k}-rotate`, "0 !important"],
      [`--tw-${k}-scale`, "1 !important"],
    ]),
  ),
  "scroll-behavior": "auto !important",
};

/** REDUCED_MOTION as CSS. */
export function reducedMotionCss(indent = ""): string {
  const decl = Object.entries(REDUCED_MOTION).map(([k, v]) => `${indent}    ${k}: ${v};`);
  return [`${indent}@media (prefers-reduced-motion: reduce) {`, `${indent}  ${REDUCED_MOTION_SELECTOR} {`, ...decl, `${indent}  }`, `${indent}}`].join("\n");
}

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
  /**
   * Colours of your own, as hex, that take the place of the harmony's other
   * four, in order. Fewer than four: the harmony fills the rest.
   */
  colors?: string[];
  /** Corner radius in rem. */
  radius: number;
  /** Give the neutrals a faint tint of the base colour. */
  tint: boolean;
  gradients: Partial<Record<Surface, GradientSpec>>;
  /** The shadow style. Soft when left out, so themes made before shadows keep working. */
  shadow?: ShadowStyle;
  /** The font pair. System when left out. */
  font?: FontPair;
  /** The type scale. Standard when left out. */
  scale?: Scale;
  /** The line height of running text. Standard when left out. */
  leading?: Leading;
  /** The weight of headings. 600 when left out. */
  headingWeight?: HeadingWeight;
  /** The density: the spacing unit. Normal when left out. */
  density?: Density;
  /** How long motion takes. Standard when left out. */
  speed?: Speed;
  /** How motion eases. Standard when left out. */
  curve?: Curve;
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
  font: "system",
  scale: "standard",
  leading: "standard",
  headingWeight: 600,
  density: "normal",
  speed: "standard",
  curve: "standard",
  exact: [],
};

export const RADIUS = { min: 0, max: 1.5, step: 0.125 } as const;

// ------------------------------------------------------------ the palette

const clampL = (l: number) => Math.min(0.92, Math.max(0.3, l));

/** Five colours around the base, by harmony. The first is always the base itself. */
export function palette(base: string, harmony: Harmony, colors: string[] = []): string[] {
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
  return [lchToHex(b), ...rest[harmony].map((c, i) => colors[i]?.toLowerCase() ?? c)];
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
  "font-family-sans",
  "font-family-heading",
  "font-weight-heading",
  ...TEXT_SIZES.flatMap((t) => [`font-size-${t}`, `line-height-${t}`] as const),
  "space-unit",
  ...DURATIONS.map((d) => `motion-duration-${d}` as const),
  "motion-ease-standard",
  "motion-ease-enter",
  "motion-ease-exit",
  "radius",
] as const;

/** Tokens that are the same in light and dark, so they are written once, in :root. */
const MOTION_TOKENS = [...DURATIONS.map((d) => `motion-duration-${d}`), "motion-ease-standard", "motion-ease-enter", "motion-ease-exit"];
const SHARED = new Set<string>(["radius", "space-unit", ...MOTION_TOKENS, "font-family-sans", "font-family-heading", "font-weight-heading", ...TEXT_SIZES.flatMap((t) => [`font-size-${t}`, `line-height-${t}`])]);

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

// ------------------------------------------------------------ the type

const remOf = (n: number) => `${Number(n.toFixed(4))}rem`;
const stack = (family: FontFamily) => `"${family}", "${family} Variable", ${FONT_FAMILIES[family].kind === "serif" ? SERIF_STACK : SANS_STACK}`;

/** Sizes and line heights in rem for a scale and a leading. */
export function typeSizes(scale: Scale, leading: Leading): Record<TextSize, [number, number]> {
  const out = { ...STANDARD_SIZES };
  const ratio = SCALES.find((s) => s.id === scale)!.ratio;
  if (ratio) {
    (["lg", "xl", "2xl", "3xl", "4xl"] as const).forEach((t, i) => {
      // Sizes on whole pixels (1/16 rem); line heights on an eighth of a rem, tighter as text grows.
      const size = Math.round(ratio ** (i + 1) * 16) / 16;
      const lh = Math.round(size * (size <= 1.25 ? 1.4 : size <= 2 ? 1.25 : 1.15) * 8) / 8;
      out[t] = [size, lh];
    });
  }
  if (leading === "relaxed") {
    out.xs = [0.75, 1.125];
    out.sm = [0.875, 1.375];
    out.base = [1, 1.625];
  }
  return out;
}

/** The typography tokens of a theme: the same in light and dark. */
export function typography(input: ThemeInput): Vars {
  const pair = FONTS.find((f) => f.id === (input.font ?? "system"))!;
  const vars: Vars = {
    "font-family-sans": pair.body ? stack(pair.body) : SANS_STACK,
    // The same family as the text is written as a reference, as in tokens.css, so changing one changes both.
    "font-family-heading": pair.heading && pair.heading !== pair.body ? stack(pair.heading) : "var(--font-family-sans)",
    "font-weight-heading": String(input.headingWeight ?? 600),
  };
  const sizes = typeSizes(input.scale ?? "standard", input.leading ?? "standard");
  for (const t of TEXT_SIZES) {
    vars[`font-size-${t}`] = remOf(sizes[t][0]);
    vars[`line-height-${t}`] = remOf(sizes[t][1]);
  }
  return vars;
}

/**
 * The smallest text size that WCAG counts as large text in headings of this
 * theme: at least 24 px, or at least 18.66 px (14 pt) and bold (700). Large text
 * needs 3:1 instead of 4.5:1 (1.4.3). The check still holds every text colour
 * to 4.5:1, since the same colours also carry body text.
 */
export function largeTextFrom(input: ThemeInput): { size: TextSize; px: number } | null {
  const sizes = typeSizes(input.scale ?? "standard", input.leading ?? "standard");
  const bold = (input.headingWeight ?? 600) >= 700;
  for (const t of TEXT_SIZES) {
    const px = sizes[t][0] * 16;
    if (px >= 24 || (bold && px >= 18.66)) return { size: t, px };
  }
  return null;
}

/** The fonts a theme needs and where to get them: a Google Fonts stylesheet and Fontsource's npm packages. None for System. */
export function fontSources(input: ThemeInput): { families: FontFamily[]; google: string; npm: string[] } | null {
  const pair = FONTS.find((f) => f.id === (input.font ?? "system"))!;
  if (!pair.heading || !pair.body) return null;
  const families = [...new Set<FontFamily>([pair.heading, pair.body])];
  const google = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f.replace(/ /g, "+")}:wght@400..700`).join("&")}&display=swap`;
  return { families, google, npm: families.map((f) => FONT_FAMILIES[f].npm) };
}

/** Where Justified's registry is published; its own font items are under fonts/. */
export const REGISTRY = "https://blackwoodblake.com/design-system/r";

/** The slug of a family in font item names and Fontsource packages, for example "source-serif-4". */
export const fontSlug = (family: FontFamily) => FONT_FAMILIES[family].npm.replace("@fontsource-variable/", "");

/**
 * A shadcn font item (registry:font) for a family that shadcn's registry does
 * not have, in the same form as shadcn's own. With `shadcn add`, it installs the
 * Fontsource package and imports it in the CSS, or in Next.js adds the font
 * with next/font in the root layout. It sets --font-sans, or --font-heading
 * for the heading item.
 */
export function fontRegistryItem(family: FontFamily, role: "body" | "heading") {
  const slug = fontSlug(family);
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: role === "heading" ? `font-heading-${slug}` : `font-${slug}`,
    type: "registry:font",
    title: role === "heading" ? `${family} (heading)` : family,
    font: {
      family: `'${family} Variable', ${FONT_FAMILIES[family].kind === "serif" ? "serif" : "sans-serif"}`,
      provider: "google",
      import: family.replace(/ /g, "_"),
      variable: role === "heading" ? "--font-heading" : "--font-sans",
      subsets: ["latin"],
      dependency: FONT_FAMILIES[family].npm,
    },
  };
}

/**
 * The font items a theme's registry item depends on, so that `shadcn add`
 * installs the fonts with the theme: shadcn's own item by name where it has
 * one, Justified's at <registry>/fonts/ otherwise. The heading gets its own
 * item only when it differs from the text. None for System.
 */
export function fontDependencies(input: ThemeInput, registry: string): string[] {
  const pair = FONTS.find((f) => f.id === (input.font ?? "system"))!;
  if (!pair.heading || !pair.body) return [];
  const item = (family: FontFamily, role: "body" | "heading") => {
    const name = fontRegistryItem(family, role).name;
    return FONT_FAMILIES[family].shadcn ? name : `${registry.replace(/\/$/, "")}/fonts/${name}.json`;
  };
  return pair.heading === pair.body ? [item(pair.body, "body")] : [item(pair.body, "body"), item(pair.heading, "heading")];
}

/** The longest theme name the builder takes. */
export const THEME_NAME_MAX = 40;

/**
 * A theme name from outside (a link, a pasted file) as plain text on one line: no control
 * characters, single spaces, at most THEME_NAME_MAX characters. Undefined when nothing is left.
 */
export function cleanThemeName(name: unknown): string | undefined {
  if (typeof name !== "string") return undefined;
  const clean = name
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, THEME_NAME_MAX)
    .trim();
  return clean || undefined;
}

/** Text that is safe inside a CSS comment: it cannot end the comment or break the line. */
function inComment(text: string): string {
  return text.replace(/[\r\n\u2028\u2029]+/g, " ").replace(/\*\//g, "* /");
}

const EXACT_KEY = /^[a-z0-9-]+:(light|dark)$/;

function validate(input: ThemeInput): void {
  if (typeof input.base !== "string" || !isHex(input.base)) throw new Error(`base must be a hex colour: ${input.base}`);
  if (!HARMONIES.some((h) => h.id === input.harmony)) throw new Error(`unknown harmony: ${input.harmony}`);
  if (input.colors && (!Array.isArray(input.colors) || input.colors.length > 4 || !input.colors.every((c) => typeof c === "string" && isHex(c) && c.length === 7))) {
    throw new Error("colors takes up to four hex colours");
  }
  if (input.shadow !== undefined && !SHADOWS.some((s) => s.id === input.shadow)) throw new Error(`unknown shadow style: ${input.shadow}`);
  if (input.font !== undefined && !FONTS.some((f) => f.id === input.font)) throw new Error(`unknown font pair: ${input.font}`);
  if (input.scale !== undefined && !SCALES.some((s) => s.id === input.scale)) throw new Error(`unknown type scale: ${input.scale}`);
  if (input.leading !== undefined && !LEADINGS.some((l) => l.id === input.leading)) throw new Error(`unknown line height: ${input.leading}`);
  if (input.density !== undefined && !DENSITIES.some((d) => d.id === input.density)) throw new Error(`unknown density: ${input.density}`);
  if (input.speed !== undefined && !SPEEDS.some((s) => s.id === input.speed)) throw new Error(`unknown motion speed: ${input.speed}`);
  if (input.curve !== undefined && !CURVES.some((c) => c.id === input.curve)) throw new Error(`unknown motion curve: ${input.curve}`);
  if (input.headingWeight !== undefined && !HEADING_WEIGHTS.some((w) => w.value === input.headingWeight)) throw new Error(`heading weight must be 500, 600 or 700`);
  if (typeof input.radius !== "number" || !(input.radius >= RADIUS.min && input.radius <= RADIUS.max)) throw new Error(`radius must be ${RADIUS.min} to ${RADIUS.max} rem`);
  if (!Array.isArray(input.exact) || !input.exact.every((k) => typeof k === "string" && EXACT_KEY.test(k))) {
    throw new Error("exact takes a list of token and theme pairs, such as primary:light");
  }
  if (typeof input.gradients !== "object" || input.gradients === null || Array.isArray(input.gradients)) throw new Error("gradients must be an object");
  for (const [surface, g] of Object.entries(input.gradients)) {
    if (!g) continue;
    if (typeof g !== "object") throw new Error(`${surface}: a gradient must be an object`);
    if (g.kind !== "linear" && g.kind !== "radial") throw new Error(`${surface}: a gradient is linear or radial`);
    if (typeof g.angle !== "number" || !Number.isFinite(g.angle)) throw new Error(`${surface}: a gradient's angle must be a number`);
    if (!Array.isArray(g.stops) || g.stops.length < 2 || g.stops.length > 3 || g.stops.some((i) => !Number.isInteger(i) || i < 0 || i > 4)) {
      throw new Error(`${surface}: a gradient takes two or three palette colours (0 to 4)`);
    }
  }
}

/** Builds a theme: every colour token in both themes, the gradients, the shadows, the type, the density, the motion and the radius. */
export function generateTheme(input: ThemeInput): GeneratedTheme {
  validate(input);
  const pal = palette(input.base, input.harmony, input.colors);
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
    Object.assign(vars, typography(input));
    vars["space-unit"] = `${spaceUnit(input.density ?? "normal")}rem`;
    Object.assign(vars, motion(input));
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

/**
 * Tokens an export leaves out because the theme keeps the default: the font
 * with System, the sizes with the standard scale and line height, the spacing
 * unit with Normal density, the motion with Standard speed and curve. A project
 * that already has its own font, sizes, spacing or motion keeps them, unless the
 * theme chooses others.
 */
function leftOut(input: ThemeInput): Set<string> {
  const out = new Set<string>();
  const system = (input.font ?? "system") === "system";
  if (system) out.add("font-family-sans").add("font-family-heading");
  if (system && (input.headingWeight ?? 600) === 600) out.add("font-weight-heading");
  if ((input.scale ?? "standard") === "standard" && (input.leading ?? "standard") === "standard") {
    for (const t of TEXT_SIZES) out.add(`font-size-${t}`).add(`line-height-${t}`);
  }
  if ((input.density ?? "normal") === "normal") out.add("space-unit");
  if (!hasMotion(input)) for (const t of MOTION_TOKENS) out.add(t);
  return out;
}

/** Whether the theme's motion differs from the default. */
const hasMotion = (input: ThemeInput) => (input.speed ?? "standard") !== "standard" || (input.curve ?? "standard") !== "standard";

/** Tailwind theme names that read the theme's tokens, for the tokens the export carries. */
function themeMap(input: ThemeInput): Record<string, string> {
  const skip = leftOut(input);
  const map: Record<string, string> = Object.fromEntries(ELEVATIONS.map((l) => [`shadow-${l}`, `var(--elevation-${l})`]));
  if (!skip.has("font-family-sans")) {
    map["font-sans"] = "var(--font-family-sans)";
    map["font-heading"] = "var(--font-family-heading)";
  }
  if (!skip.has("font-size-base")) {
    for (const t of TEXT_SIZES) {
      map[`text-${t}`] = `var(--font-size-${t})`;
      map[`text-${t}--line-height`] = `var(--line-height-${t})`;
    }
  }
  if (!skip.has("space-unit")) map.spacing = "var(--space-unit)";
  if (!skip.has("motion-ease-standard")) {
    // Justified's names, and Tailwind's default transition, which plain transition classes in shadcn's components use.
    for (const k of ["standard", "enter", "exit"]) map[`ease-${k}`] = `var(--motion-ease-${k})`;
    map["default-transition-duration"] = "var(--motion-duration-fast)";
    map["default-transition-timing-function"] = "var(--motion-ease-standard)";
  }
  return map;
}

function block(selector: string, vars: Vars, colorScheme: Theme, skip: Set<string>): string {
  const lines = ORDER.filter((t) => t in vars && !skip.has(t) && (selector === ":root" || !SHARED.has(t))).map((t) => `  --${t}: ${vars[t]};`);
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

/** Where to load the theme's fonts, as a comment. */
function fontComment(input: ThemeInput): string {
  const f = fontSources(input);
  if (!f) return "";
  return [
    `/*`,
    ` * Fonts: ${f.families.join(" and ")}, free under the SIL Open Font License. Load them before this CSS,`,
    ` * from Google Fonts in your HTML head:`,
    ` *   <link rel="stylesheet" href="${f.google}">`,
    ` * or self-hosted from npm:`,
    ` *   npm install ${f.npm.join(" ")}`,
    ` * and import each package in your main CSS or JavaScript file.`,
    ` * Headings use the class font-heading with font-(--font-weight-heading).`,
    ` */`,
  ].join("\n");
}

/** What a density other than Normal changes, as a comment. */
function densityComment(input: ThemeInput): string {
  const d = input.density ?? "normal";
  if (d === "normal") return "";
  return [
    `/*`,
    ` * Density: ${DENSITIES.find((x) => x.id === d)!.label}. --spacing, the step of every padding, gap, height and`,
    ` * width class, is ${spaceUnit(d)}rem instead of 0.25rem. Text sizes do not change.`,
    ` * Targets: Justified's components keep at least 24 by 24 px at any density (WCAG 2.5.8).`,
    ` * In components of your own, check anything drawn smaller than size-7 or h-7.`,
    ` */`,
  ].join("\n");
}

/** What a motion preset other than the default changes, as a comment. */
function motionComment(input: ThemeInput): string {
  if (!hasMotion(input)) return "";
  const speed = SPEEDS.find((s) => s.id === (input.speed ?? "standard"))!;
  const curve = CURVES.find((c) => c.id === (input.curve ?? "standard"))!;
  return [
    `/*`,
    ` * Motion: ${speed.label} speed (${speed.durations.join(", ")} ms) and the ${curve.label} curve. Tailwind's default`,
    ` * transition reads them, and ease-standard, ease-enter and ease-exit with duration-(--motion-duration-fast),`,
    ` * -normal or -slow use them in your own components.`,
    ` */`,
  ].join("\n");
}

/** The reduced-motion block, with a comment. Every export carries it, whatever the motion. */
const REDUCED_USAGE = `/*
 * When someone asks their system for reduced motion, shadcn's dialogs, sheets and popovers
 * fade in place instead of sliding or zooming (tw-animate-css), and scrolling is instant.
 * In your own components, put movement under motion-safe:, for example motion-safe:translate-y-1.
 */
${reducedMotionCss()}`;

/** The theme as CSS to paste after Justified's tokens, or in place of shadcn's theme block. */
export function themeToCss(theme: GeneratedTheme, name: string): string {
  const results = checkTheme(theme);
  const failed = failures(results);
  const head = [
    `/* ${inComment(name)}: a Justified theme. ${contrastSummary(results)} (WCAG 2.2, light and dark).`,
    ...failed.map((r) => ` *   ${r.theme}: --${r.fg} on --${r.bg} (${r.use}) is ${r.ratio.toFixed(2)}:1, needs ${r.min}:1`),
    ` * Made with https://blackwoodblake.com/design-system/theme-builder/ */`,
  ].join("\n");
  const skip = leftOut(theme.input);
  const map = themeMap(theme.input);
  const mapping = [
    `/* Tailwind's shadow sizes${map["font-sans"] ? ", fonts" : ""}${map["text-base"] ? ", text sizes" : ""}${map.spacing ? ", spacing" : ""}${map["ease-standard"] ? ", motion" : ""} read the theme.`,
    `   Leave this out if you import Justified's theme.css, which already maps them. */`,
    `@theme inline {`,
    ...Object.entries(map).map(([k, v]) => `  --${k}: ${v};`),
    `}`,
  ].join("\n");
  const hasGradient = Object.keys(theme.input.gradients).length > 0;
  return (
    [
      head,
      fontComment(theme.input),
      densityComment(theme.input),
      motionComment(theme.input),
      block(":root", theme.light, "light", skip),
      block(".dark", theme.dark, "dark", skip),
      mapping,
      hasGradient ? USAGE : "",
      REDUCED_USAGE,
    ]
      .filter(Boolean)
      .join("\n\n") + "\n"
  );
}

const pick = (vars: Vars, skip: Set<string>) => Object.fromEntries(ORDER.filter((t) => t in vars && !skip.has(t)).map((t) => [t, vars[t]]));

/** The theme as a shadcn registry item (registry:theme). */
export function themeToRegistryItem(theme: GeneratedTheme, opts: { name: string; title: string; description: string; registry?: string }) {
  const results = checkTheme(theme);
  const fontDeps = fontDependencies(theme.input, opts.registry ?? REGISTRY);
  // With fonts, the font items set --font-sans and --font-heading where the font is loaded, so the theme leaves them alone.
  const skip = new Set([...leftOut(theme.input), ...(fontDeps.length ? ["font-family-sans", "font-family-heading"] : [])]);
  const light = pick(theme.light, skip);
  const dark = pick(theme.dark, new Set([...skip, ...SHARED]));
  const css: Record<string, unknown> = {
    ":root": { "color-scheme": "light" },
    ".dark": { "color-scheme": "dark" },
  };
  if (theme.input.gradients.background) css["@layer base"] = { body: { "background-image": "var(--background-gradient)" } };
  css["@media (prefers-reduced-motion: reduce)"] = { [REDUCED_MOTION_SELECTOR]: REDUCED_MOTION };
  const fonts = fontSources(theme.input);
  const fontNote = fonts ? ` Installs its fonts, ${fonts.families.join(" and ")} (SIL Open Font License).` : "";
  const map = themeMap(theme.input);
  if (fontDeps.length) {
    delete map["font-sans"];
    if (fonts!.families.length === 1) map["font-heading"] = "var(--font-sans)";
    else delete map["font-heading"];
  }
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: opts.name,
    type: "registry:theme",
    title: opts.title,
    description: `${opts.description} ${contrastSummary(results)} (WCAG 2.2, light and dark).${fontNote}`,
    cssVars: {
      theme: {
        ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`color-chart-${n}`, `var(--chart-${n})`])),
        ...map,
      },
      light,
      dark,
    },
    css,
    ...(fontDeps.length ? { registryDependencies: fontDeps } : {}),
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
  if (input.colors?.length) p.set("colors", input.colors.map((c) => c.replace("#", "").toLowerCase()).join("."));
  p.set("radius", String(input.radius));
  if (input.tint) p.set("tint", "1");
  if (input.shadow && input.shadow !== "soft") p.set("shadow", input.shadow);
  if (input.font && input.font !== "system") p.set("font", input.font);
  if (input.scale && input.scale !== "standard") p.set("scale", input.scale);
  if (input.leading && input.leading !== "standard") p.set("leading", input.leading);
  if (input.headingWeight && input.headingWeight !== 600) p.set("weight", String(input.headingWeight));
  if (input.density && input.density !== "normal") p.set("density", input.density);
  if (input.speed && input.speed !== "standard") p.set("speed", input.speed);
  if (input.curve && input.curve !== "standard") p.set("curve", input.curve);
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
      ...(p.get("colors") ? { colors: p.get("colors")!.split(".").map((c) => `#${c}`) } : {}),
      radius: Number(p.get("radius") ?? DEFAULT_INPUT.radius),
      tint: p.get("tint") === "1",
      gradients,
      shadow: (p.get("shadow") ?? "soft") as ShadowStyle,
      font: (p.get("font") ?? "system") as FontPair,
      scale: (p.get("scale") ?? "standard") as Scale,
      leading: (p.get("leading") ?? "standard") as Leading,
      headingWeight: Number(p.get("weight") ?? 600) as HeadingWeight,
      density: (p.get("density") ?? "normal") as Density,
      speed: (p.get("speed") ?? "standard") as Speed,
      curve: (p.get("curve") ?? "standard") as Curve,
      exact: (p.get("exact") ?? "").split(",").filter((k) => EXACT_KEY.test(k)),
    };
    validate(input);
    return { input, name: cleanThemeName(p.get("name")) };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------ importing

/** What a pasted theme measured as it was, before the builder fitted it. */
export type ImportedCheck = { measured: number; below: number };

export type Imported =
  | {
      ok: true;
      /** What was read: a builder link, a Justified theme (JSON), a shadcn theme (CSS or registry JSON) or a list of colours. */
      kind: "link" | "justified" | "shadcn" | "colors";
      input: ThemeInput;
      name?: string;
      /** The pasted shadcn theme's own pairs, measured as they were. */
      check?: ImportedCheck;
      /** Plain sentences on what was left out. */
      notes: string[];
    }
  | { ok: false; error: string };

const COLOUR_RE = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/gi;

/** Each colour in a text, as hex, in order, without repeats or near repeats. */
function coloursIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.match(COLOUR_RE) ?? []) {
    const hex = parseColor(m);
    if (hex && !out.some((c) => distance(c, hex) < 0.02)) out.push(hex);
  }
  return out;
}

/** The custom properties in the first block that matches, with colours read as hex where they are colours. */
function cssBlock(css: string, selector: RegExp): Record<string, string> {
  const m = css.match(selector);
  const vars: Record<string, string> = {};
  if (!m) return vars;
  for (const v of m[1].matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) vars[v[1].toLowerCase()] = v[2].trim();
  return vars;
}

/** Measures the pairs a pasted theme has values for, as they are. Pairs it has no colour for are left out. */
function checkPasted(themes: { light: Record<string, string>; dark?: Record<string, string> }): ImportedCheck {
  let measured = 0;
  let below = 0;
  for (const theme of ["light", "dark"] as const) {
    const raw = themes[theme];
    if (!raw) continue;
    const vars: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      const hex = parseColor(v);
      if (hex) vars[k] = hex;
    }
    for (const pair of PAIRS) {
      if (!vars[pair.fg] || !vars[pair.bg]) continue;
      measured++;
      if (ratio(vars[pair.fg], vars[pair.bg]) < pair.min) below++;
    }
  }
  return { measured, below };
}

/** A shadcn theme's colours and radius as builder input: the primary is the base, the chart colours the palette. */
function fromShadcn(light: Record<string, string>, dark: Record<string, string> | undefined, start: ThemeInput): Imported {
  const base = parseColor(light.primary ?? "");
  if (!base) return { ok: false, error: "Found no --primary colour in the theme. Paste the :root block that holds --primary, or a list of colours." };
  const charts = [1, 2, 3, 4, 5].map((n) => parseColor(light[`chart-${n}`] ?? "")).filter((c): c is string => !!c);
  const colors: string[] = [];
  for (const c of charts) if (distance(c, base) >= 0.02 && !colors.some((x) => distance(x, c) < 0.02)) colors.push(c);
  const notes = ["Greys and backgrounds stay Justified's, which are checked in light and dark."];
  if (colors.length < 4) notes.push(`The theme has ${colors.length === 0 ? "no chart colours" : `${colors.length} chart ${colors.length === 1 ? "colour" : "colours"}`} apart from the primary, so the harmony fills the rest of the palette.`);
  const r = (light.radius ?? "").match(/^([\d.]+)(rem|px)$/);
  const radius = r ? Math.min(1.5, Math.round((Number(r[1]) / (r[2] === "px" ? 16 : 1)) * 8) / 8) : start.radius;
  return {
    ok: true,
    kind: "shadcn",
    input: { ...start, base, colors: colors.slice(0, 4), radius, exact: [] },
    check: checkPasted({ light, dark: dark && Object.keys(dark).length ? { ...light, ...dark } : undefined }),
    notes,
  };
}

/**
 * Reads what someone pastes into the builder: a builder link, a Justified
 * theme or a shadcn registry item as JSON, a shadcn theme as CSS (:root and
 * .dark), or any text with colours in it. Everything not about colour (font,
 * shadows, density, motion) is kept from `start`, except from a link or a
 * Justified theme, which hold a whole theme.
 */
export function importTheme(text: string, start: ThemeInput = DEFAULT_INPUT): Imported {
  const t = text.trim();
  if (!t) return { ok: false, error: "Paste something first: colours, a shadcn theme or a Justified theme." };

  // A builder link, or its query string.
  const hash = t.match(/[#?]((?:[^#?\s]*&)?base=[0-9a-f]{6}[^\s#]*)/i) ?? t.match(/^((?:[^#?\s]*&)?base=[0-9a-f]{6}[^\s#]*)$/i);
  if (hash) {
    const d = decodeTheme(hash[1]);
    if (d) return { ok: true, kind: "link", input: d.input, name: d.name, notes: [] };
  }

  if (t.startsWith("{")) {
    let data: { name?: unknown; title?: unknown; input?: unknown; cssVars?: { light?: Record<string, string>; dark?: Record<string, string> } };
    try {
      data = JSON.parse(t);
    } catch {
      return { ok: false, error: "The JSON could not be read. Paste the whole file, from the first { to the last }." };
    }
    if (data.input && typeof data.input === "object") {
      const input = { ...DEFAULT_INPUT, gradients: {}, exact: [], ...(data.input as Partial<ThemeInput>) } as ThemeInput;
      try {
        validate(input);
      } catch (e) {
        return { ok: false, error: `The theme's input is not one the builder knows: ${(e as Error).message}.` };
      }
      return { ok: true, kind: "justified", input, name: cleanThemeName(data.name), notes: [] };
    }
    if (data.cssVars?.light) {
      const r = fromShadcn(data.cssVars.light, data.cssVars.dark, start);
      if (r.ok && typeof data.title === "string") r.name = cleanThemeName(data.title.replace(/ theme$/, ""));
      return r;
    }
    return { ok: false, error: "The JSON holds no theme. The builder reads a shadcn registry item with cssVars, or a Justified theme with input." };
  }

  // A shadcn theme as CSS.
  const css = t.replace(/\/\*[\s\S]*?\*\//g, "");
  if (/--primary\s*:/.test(css)) {
    const light = cssBlock(css, /:root\s*\{([^}]*)\}/);
    const dark = cssBlock(css, /\.dark[^{]*\{([^}]*)\}/);
    return fromShadcn(Object.keys(light).length ? light : cssBlock(css, /\{([^}]*)\}/), dark, start);
  }

  // Any text with colours in it.
  const colours = coloursIn(t);
  if (!colours.length) return { ok: false, error: "Found no colours. Paste hex codes such as #2346b0, or rgb(), hsl() or oklch() colours, one or more." };
  const notes: string[] = [];
  if (colours.length > 5) notes.push(`Used the first five of ${colours.length} colours.`);
  if (colours.length < 5) notes.push(`The harmony fills the palette after your ${colours.length === 1 ? "colour" : `${colours.length} colours`}.`);
  return { ok: true, kind: "colors", input: { ...start, base: colours[0], colors: colours.slice(1, 5), exact: [] }, notes };
}
