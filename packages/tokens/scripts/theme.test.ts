import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { hexToLch, hexToOklab, mixOklab, oklabToHex, parseColor, ratio } from "../src/color.ts";
import { parseThemes } from "../src/contrast.ts";
import { gradientCss, parseGradient, worstPoint } from "../src/gradient.ts";
import {
  checkTheme,
  contrastSummary,
  decodeTheme,
  DEFAULT_INPUT,
  encodeTheme,
  failures,
  generateTheme,
  HARMONIES,
  ELEVATIONS,
  FONT_FAMILIES,
  FONTS,
  fontRegistryItem,
  fontSources,
  HEADING_WEIGHTS,
  importTheme,
  THEME_NAME_MAX,
  largeTextFrom,
  LEADINGS,
  NEUTRALS,
  palette,
  SCALES,
  SHADOWS,
  TEXT_SIZES,
  typeSizes,
  STATUS,
  type FontFamily,
  type FontPair,
  type ThemeInput,
  themeToCss,
  themeToRegistryItem,
  DENSITIES,
  spaceUnit,
  SPEEDS,
  CURVES,
  DURATIONS,
  REDUCED_MOTION,
} from "../src/theme.ts";

const tokensCss = readFileSync(fileURLToPath(new URL("../tokens.css", import.meta.url)), "utf8");
const tokens = parseThemes(tokensCss);
const ALL: ThemeInput["gradients"] = {
  background: { kind: "linear", angle: 135, stops: [0, 1] },
  hero: { kind: "radial", angle: 0, stops: [1, 2, 3] },
  card: { kind: "linear", angle: 180, stops: [0, 2] },
  primary: { kind: "linear", angle: 90, stops: [0, 1] },
};

test("the generator's neutrals and status colours are the ones in tokens.css", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const [k, v] of Object.entries({ ...NEUTRALS[theme], ...STATUS[theme] })) assert.equal(v, tokens[theme][k], `${theme} --${k}`);
  }
});

test("the default input gives tokens.css's chart colours", () => {
  const t = generateTheme(DEFAULT_INPUT);
  for (const theme of ["light", "dark"] as const) {
    for (let n = 1; n <= 5; n++) assert.equal(t[theme][`chart-${n}`], tokens[theme][`chart-${n}`], `${theme} --chart-${n}`);
  }
});

test("every pair passes for many base colours, every harmony, with and without gradients and tint", () => {
  const bases = ["#2346b0", "#ffcc00", "#e11d48", "#16a34a", "#000000", "#ffffff", "#7c3aed", "#0ea5e9", "#f97316", "#808080"];
  for (const base of bases) {
    for (const h of HARMONIES) {
      for (const gradients of [{}, ALL]) {
        for (const tint of [false, true]) {
          const t = generateTheme({ base, harmony: h.id, radius: 0.5, tint, gradients, exact: [] });
          const failed = failures(checkTheme(t));
          assert.equal(failed.length, 0, `${base} ${h.id} tint=${tint} gradients=${Object.keys(gradients).length}: ${failed.map((r) => `${r.theme} ${r.fg}/${r.bg} ${r.ratio.toFixed(2)}`).join(", ")}`);
        }
      }
    }
  }
});

test("a colour that passes is kept as chosen", () => {
  const t = generateTheme(DEFAULT_INPUT);
  assert.equal(t.light.primary, "#2346b0");
  assert.ok(!t.adjustments.some((a) => a.key === "primary:light"));
});

test("Use anyway keeps the chosen colour and the check counts what it misses", () => {
  const input: ThemeInput = { ...DEFAULT_INPUT, base: "#ffcc00" };
  const fitted = generateTheme(input);
  const adj = fitted.adjustments.find((a) => a.key === "primary:light");
  assert.ok(adj && !adj.kept && adj.fitted !== "#ffcc00");
  assert.equal(failures(checkTheme(fitted)).length, 0);
  const kept = generateTheme({ ...input, exact: ["primary:light"] });
  assert.equal(kept.light.primary, "#ffcc00");
  assert.ok(failures(checkTheme(kept)).length > 0);
  assert.match(contrastSummary(checkTheme(kept)), /^\d+ pairs? below WCAG contrast$/);
  assert.match(themeToCss(kept, "Yellow"), /pairs? below WCAG contrast/);
});

test("the worst point of a gradient can lie between its stops", () => {
  // Grey text on a dark-to-light gradient: both ends pass, the middle has the text's own lightness.
  const g = { kind: "linear" as const, angle: 90, stops: ["#1a1a40", "#f0f0ff"] };
  const w = worstPoint("#767676", g);
  assert.ok(w.at > 0.2 && w.at < 0.8, `worst at ${w.at}`);
  assert.ok(ratio("#767676", "#1a1a40") >= 3 && ratio("#767676", "#f0f0ff") >= 3);
  assert.ok(w.ratio < 1.1);
  // The worst point is the colour a browser draws there: the OKLab mix.
  const mid = oklabToHex(mixOklab(hexToOklab("#1a1a40"), hexToOklab("#f0f0ff"), w.at));
  assert.ok(Math.abs(ratio("#767676", mid) - w.ratio) < 0.02);
});

test("gradient tokens are written and read in oklab with opaque hex stops", () => {
  const css = gradientCss({ kind: "linear", angle: 135, stops: ["#112233", "#445566"] });
  assert.equal(css, "linear-gradient(135deg in oklab, #112233, #445566)");
  assert.deepEqual(parseGradient(css).stops, ["#112233", "#445566"]);
  assert.throws(() => parseGradient("linear-gradient(135deg, #112233, #445566)"), /in oklab/);
  assert.throws(() => parseGradient("linear-gradient(135deg in oklab, #11223380, #445566)"), /opaque hex/);
  assert.throws(() => parseGradient("linear-gradient(in oklab, #111111, #222222, #333333, #444444)"), /two or three/);
});

test("the link holds the whole theme", () => {
  const input: ThemeInput = { base: "#e11d48", harmony: "triad", radius: 0.75, tint: true, gradients: ALL, shadow: "crisp", font: "fraunces", scale: "expressive", leading: "relaxed", headingWeight: 700, density: "compact", speed: "calm", curve: "lively", exact: ["chart-2:dark"] };
  const back = decodeTheme(encodeTheme(input, "Rose"));
  assert.deepEqual(back, { input, name: "Rose" });
  // Soft is the default, so a link without a shadow, made before shadows, opens as soft.
  assert.ok(!encodeTheme(DEFAULT_INPUT).includes("shadow"));
  assert.equal(decodeTheme("base=2346b0&harmony=triad&radius=0.5")?.input.shadow, "soft");
  assert.equal(decodeTheme("base=2346b0&shadow=huge"), null);
  assert.equal(decodeTheme("base=2346b0&font=comic"), null);
  assert.equal(decodeTheme("base=2346b0&weight=300"), null);
  assert.equal(decodeTheme("base=2346b0&density=tiny"), null);
  assert.equal(decodeTheme("base=2346b0&harmony=triad&radius=0.5")?.input.density, "normal");
  assert.equal(decodeTheme("base=2346b0&speed=warp"), null);
  assert.equal(decodeTheme("base=2346b0&curve=wobbly"), null);
  assert.equal(decodeTheme("base=2346b0&harmony=triad&radius=0.5")?.input.speed, "standard");
  assert.equal(decodeTheme("base=zzzzzz"), null);
  assert.equal(decodeTheme("base=2346b0&radius=9"), null);
});

test("the palette starts with the base colour and has five colours", () => {
  for (const h of HARMONIES) {
    const p = palette("#2346b0", h.id);
    assert.equal(p.length, 5);
    assert.equal(p[0], "#2346b0");
  }
});

test("the registry item is a shadcn theme with both themes and the summary", () => {
  const item = themeToRegistryItem(generateTheme({ ...DEFAULT_INPUT, gradients: ALL }), { name: "x", title: "X", description: "A test." });
  assert.equal(item.type, "registry:theme");
  assert.equal(item.cssVars.light.primary, "#2346b0");
  assert.ok(item.cssVars.dark["primary-gradient"].startsWith("linear-gradient("));
  assert.ok(!("radius" in item.cssVars.dark));
  assert.match(item.description, /All \d+ pairs meet WCAG contrast/);
});

test("the default input gives tokens.css's elevation", () => {
  const t = generateTheme(DEFAULT_INPUT);
  for (const theme of ["light", "dark"] as const) {
    for (const l of ELEVATIONS) assert.equal(t[theme][`elevation-${l}`], tokens[theme][`elevation-${l}`], `${theme} --elevation-${l}`);
  }
});

test("every shadow style gives four levels in both themes and changes no contrast result", () => {
  const ratios = (shadow: (typeof SHADOWS)[number]["id"]) =>
    checkTheme(generateTheme({ ...DEFAULT_INPUT, gradients: ALL, shadow })).map((r) => `${r.theme} ${r.fg}/${r.bg} ${r.ratio.toFixed(3)}`);
  const soft = ratios("soft");
  for (const s of SHADOWS) {
    const t = generateTheme({ ...DEFAULT_INPUT, shadow: s.id });
    for (const theme of ["light", "dark"] as const) {
      for (const l of ELEVATIONS) {
        const v = t[theme][`elevation-${l}`];
        // Never "none", which would break the list a shadow shares with the focus ring.
        assert.ok(v && v !== "none", `${s.id} ${theme} ${l}`);
      }
    }
    assert.deepEqual(ratios(s.id), soft, s.id);
  }
  const none = generateTheme({ ...DEFAULT_INPUT, shadow: "none" });
  for (const l of ELEVATIONS) assert.equal(none.light[`elevation-${l}`], "0 0 #0000");
  // Controls are flat unless the style says otherwise.
  assert.equal(generateTheme(DEFAULT_INPUT).light["elevation-xs"], "0 0 #0000");
  assert.notEqual(generateTheme({ ...DEFAULT_INPUT, shadow: "crisp" }).light["elevation-xs"], "0 0 #0000");
  // Crisp is hard: no blur, an opaque colour.
  assert.match(generateTheme({ ...DEFAULT_INPUT, shadow: "crisp" }).dark["elevation-md"], /^\d+px \d+px 0 0 #[0-9a-f]{6}$/);
  assert.throws(() => generateTheme({ ...DEFAULT_INPUT, shadow: "huge" as never }), /unknown shadow style/);
});

test("the exports carry the shadows and map them to Tailwind's shadow sizes", () => {
  const t = generateTheme({ ...DEFAULT_INPUT, shadow: "raised" });
  const item = themeToRegistryItem(t, { name: "x", title: "X", description: "A test." });
  for (const l of ELEVATIONS) {
    assert.equal(item.cssVars.theme[`shadow-${l}`], `var(--elevation-${l})`);
    assert.equal(item.cssVars.light[`elevation-${l}`], t.light[`elevation-${l}`]);
    assert.equal(item.cssVars.dark[`elevation-${l}`], t.dark[`elevation-${l}`]);
  }
  const css = themeToCss(t, "Raised");
  assert.match(css, /--elevation-lg: 0 16px/);
  assert.match(css, /@theme inline \{\n {2}--shadow-xs: var\(--elevation-xs\);/);
});

test("the default input gives tokens.css's typography", () => {
  const t = generateTheme(DEFAULT_INPUT);
  const keys = ["font-family-sans", "font-family-heading", "font-weight-heading", ...TEXT_SIZES.flatMap((s) => [`font-size-${s}`, `line-height-${s}`])];
  for (const k of keys) assert.equal(t.light[k], tokens.light[k], `--${k}`);
});

test("every type choice keeps body text at 16 px with a line height of at least 1.5", () => {
  for (const scale of SCALES) {
    for (const leading of LEADINGS) {
      const sizes = typeSizes(scale.id, leading.id);
      assert.equal(sizes.base[0], 1, `${scale.id} ${leading.id}: body size`);
      assert.ok(sizes.base[1] / sizes.base[0] >= 1.5, `${scale.id} ${leading.id}: body line height`);
      // Each step is larger than the one before, and no line is shorter than its text.
      TEXT_SIZES.forEach((t, i) => {
        assert.ok(sizes[t][1] >= sizes[t][0] * 1.1, `${scale.id} ${t}: line height`);
        if (i) assert.ok(sizes[t][0] > sizes[TEXT_SIZES[i - 1]][0], `${scale.id} ${t}: grows`);
      });
    }
  }
  for (const w of HEADING_WEIGHTS) assert.ok(w.value >= 500);
});

test("the fonts are free, in two places, and loaded only when chosen", () => {
  for (const [name, f] of Object.entries(FONT_FAMILIES)) assert.match(f.npm, /^@fontsource-variable\/[a-z0-9-]+$/, name);
  for (const pair of FONTS) {
    if (pair.id === "system") continue;
    const src = fontSources({ ...DEFAULT_INPUT, font: pair.id });
    assert.ok(src && src.google.startsWith("https://fonts.googleapis.com/css2?family="), pair.id);
  }
  assert.equal(fontSources(DEFAULT_INPUT), null);
  const t = generateTheme({ ...DEFAULT_INPUT, font: "fraunces" });
  assert.match(t.light["font-family-heading"], /^"Fraunces", "Fraunces Variable", ui-serif/);
  assert.match(t.light["font-family-sans"], /^"Inter", "Inter Variable", ui-sans-serif/);
  // One family for both is written as a reference, as in tokens.css.
  assert.equal(generateTheme({ ...DEFAULT_INPUT, font: "inter" }).light["font-family-heading"], "var(--font-family-sans)");
});

test("large text starts at 24 px, or 18.66 px in bold headings", () => {
  assert.deepEqual(largeTextFrom(DEFAULT_INPUT), { size: "2xl", px: 24 });
  assert.deepEqual(largeTextFrom({ ...DEFAULT_INPUT, headingWeight: 700 }), { size: "xl", px: 20 });
  assert.equal(largeTextFrom({ ...DEFAULT_INPUT, scale: "compact" })?.size, "3xl");
});

test("exports leave out the typography a theme does not change", () => {
  const plain = generateTheme(DEFAULT_INPUT);
  const css = themeToCss(plain, "Plain");
  assert.ok(!css.includes("--font-family-sans") && !css.includes("--font-size-base") && !css.includes("--font-heading"));
  const item = themeToRegistryItem(plain, { name: "x", title: "X", description: "A test." });
  assert.ok(!("font-family-sans" in item.cssVars.light) && !("font-sans" in item.cssVars.theme));

  const styled = generateTheme({ ...DEFAULT_INPUT, font: "source", scale: "expressive" });
  const css2 = themeToCss(styled, "Styled");
  assert.match(css2, /Fonts: Source Serif 4 and Source Sans 3/);
  assert.match(css2, /--font-heading: var\(--font-family-heading\);/);
  assert.match(css2, /--text-4xl--line-height: var\(--line-height-4xl\);/);
  // Written once, in :root.
  assert.equal(css2.match(/--font-size-4xl:/g)?.length, 1);
  const item2 = themeToRegistryItem(styled, { name: "x", title: "X", description: "A test." });
  assert.ok("font-size-4xl" in item2.cssVars.light && !("font-size-4xl" in item2.cssVars.dark));
  assert.match(item2.description, /Installs its fonts, Source Serif 4 and Source Sans 3/);
});

test("a registry theme installs its fonts: shadcn's font items where they exist, Justified's otherwise", () => {
  const reg = "https://example.com/r/";
  const item = (font: FontPair) => themeToRegistryItem(generateTheme({ ...DEFAULT_INPUT, font }), { name: "x", title: "X", description: "A test.", registry: reg });
  // System: no fonts, nothing about fonts.
  const plain = item("system");
  assert.ok(!("registryDependencies" in plain) && !("font-sans" in plain.cssVars.theme));
  // One family: shadcn's item by name, and headings follow the text.
  const inter = item("inter");
  assert.deepEqual(inter.registryDependencies, ["font-inter"]);
  assert.equal(inter.cssVars.theme["font-heading"], "var(--font-sans)");
  // Two families, one of them not in shadcn's registry.
  const fraunces = item("fraunces");
  assert.deepEqual(fraunces.registryDependencies, ["font-inter", "https://example.com/r/fonts/font-heading-fraunces.json"]);
  // The font items set --font-sans and --font-heading, so the theme leaves them and the font names alone.
  assert.ok(!("font-sans" in fraunces.cssVars.theme) && !("font-heading" in fraunces.cssVars.theme));
  assert.ok(!("font-family-sans" in fraunces.cssVars.light) && !("font-family-heading" in fraunces.cssVars.light));
  assert.equal(fraunces.cssVars.light["font-weight-heading"], "600");
  assert.deepEqual(item("source").registryDependencies, ["font-source-sans-3", "https://example.com/r/fonts/font-heading-source-serif-4.json"]);
  assert.deepEqual(item("atkinson").registryDependencies, ["https://example.com/r/fonts/font-atkinson-hyperlegible-next.json"]);
  // Every family in a pair has an item, in shadcn's form.
  for (const [family, f] of Object.entries(FONT_FAMILIES) as [FontFamily, (typeof FONT_FAMILIES)[FontFamily]][]) {
    const heading = fontRegistryItem(family, "heading");
    assert.equal(heading.type, "registry:font");
    assert.equal(heading.font.variable, "--font-heading");
    assert.equal(heading.font.dependency, f.npm);
    assert.match(heading.font.family, new RegExp(`^'${family} Variable', (sans-)?serif$`));
    assert.equal(fontRegistryItem(family, "body").name, `font-${f.npm.replace("@fontsource-variable/", "")}`);
  }
});

test("the default input gives tokens.css's spacing unit", () => {
  assert.equal(generateTheme(DEFAULT_INPUT).light["space-unit"], tokens.light["space-unit"]);
});

test("every density keeps a 32 px control above the 24 px target minimum and changes no contrast result", () => {
  const plain = checkTheme(generateTheme(DEFAULT_INPUT));
  for (const d of DENSITIES) {
    // shadcn's smallest buttons are h-8 (8 units); Justified's components hold 24 px on their own (adapters.spec.js).
    assert.ok(spaceUnit(d.id) * 16 * 8 >= 24, `${d.id}: h-8`);
    const t = generateTheme({ ...DEFAULT_INPUT, density: d.id });
    assert.equal(t.light["space-unit"], `${spaceUnit(d.id)}rem`);
    assert.deepEqual(checkTheme(t), plain, d.id);
  }
  assert.equal(spaceUnit("normal"), 0.25);
});

test("exports carry the spacing unit only when the density is not normal", () => {
  const plain = generateTheme(DEFAULT_INPUT);
  assert.ok(!themeToCss(plain, "Plain").includes("space-unit"));
  assert.ok(!("spacing" in themeToRegistryItem(plain, { name: "x", title: "X", description: "A test." }).cssVars.theme));

  const compact = generateTheme({ ...DEFAULT_INPUT, density: "compact" });
  const css = themeToCss(compact, "Compact");
  assert.equal(css.match(/--space-unit: 0.21875rem;/g)?.length, 1);
  assert.match(css, /--spacing: var\(--space-unit\);/);
  assert.match(css, /Density: Compact/);
  const item = themeToRegistryItem(compact, { name: "x", title: "X", description: "A test." });
  assert.equal(item.cssVars.theme.spacing, "var(--space-unit)");
  assert.ok("space-unit" in item.cssVars.light && !("space-unit" in item.cssVars.dark));
});

// ------------------------------------------------------------- motion

/** The y values of a cubic-bezier(x1, y1, x2, y2). */
const bezierY = (css: string) => {
  const m = css.match(/^cubic-bezier\(([^)]+)\)$/);
  assert.ok(m, css);
  const [, y1, , y2] = m[1].split(",").map(Number);
  return [y1, y2];
};

test("the default input gives tokens.css's motion", () => {
  const t = generateTheme(DEFAULT_INPUT);
  for (const d of DURATIONS) assert.equal(t.light[`motion-duration-${d}`], tokens.light[`motion-duration-${d}`], d);
  for (const k of ["standard", "enter", "exit"]) assert.equal(t.light[`motion-ease-${k}`], tokens.light[`motion-ease-${k}`], k);
});

test("every motion preset stays under half a second, grows by step, and changes no contrast result", () => {
  const plain = checkTheme(generateTheme(DEFAULT_INPUT));
  for (const s of SPEEDS) {
    const [fast, normal, slow] = s.durations;
    assert.ok(fast < normal && normal < slow && slow < 500, s.id);
    for (const c of CURVES) assert.deepEqual(checkTheme(generateTheme({ ...DEFAULT_INPUT, speed: s.id, curve: c.id })), plain, `${s.id} ${c.id}`);
  }
});

test("only entrances overshoot: colour changes and exits stay within their range", () => {
  for (const c of CURVES) {
    for (const k of ["standard", "exit"] as const) {
      for (const y of bezierY(c.ease[k])) assert.ok(y >= 0 && y <= 1, `${c.id} ${k}`);
    }
    // A small overshoot only: a dialog that grows from 96 % passes its size by under 2 %.
    for (const y of bezierY(c.ease.enter)) assert.ok(y >= 0 && y <= 1.4, `${c.id} enter`);
  }
});

test("tokens.css and every export turn off tw-animate-css movement under reduced motion", () => {
  const block = tokensCss.slice(tokensCss.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(block.length > 0);
  for (const [k, v] of Object.entries(REDUCED_MOTION)) assert.ok(block.includes(`${k}: ${v};`), `tokens.css: ${k}`);
  for (const input of [DEFAULT_INPUT, { ...DEFAULT_INPUT, speed: "calm" as const, curve: "lively" as const }]) {
    const t = generateTheme(input);
    const css = themeToCss(t, "T");
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    for (const [k, v] of Object.entries(REDUCED_MOTION)) assert.ok(css.includes(`${k}: ${v};`), `css: ${k}`);
    const item = themeToRegistryItem(t, { name: "x", title: "X", description: "A test." });
    assert.deepEqual(Object.values(item.css["@media (prefers-reduced-motion: reduce)"] as object)[0], REDUCED_MOTION);
  }
  // Opacity is never reset, so fades stay.
  assert.ok(!Object.keys(REDUCED_MOTION).some((k) => k.includes("opacity")));
});

test("exports carry the motion only when the theme changes it", () => {
  const plain = generateTheme(DEFAULT_INPUT);
  assert.ok(!themeToCss(plain, "Plain").includes("--motion-"));
  assert.ok(!("ease-standard" in themeToRegistryItem(plain, { name: "x", title: "X", description: "A test." }).cssVars.theme));

  const calm = generateTheme({ ...DEFAULT_INPUT, speed: "calm" });
  const css = themeToCss(calm, "Calm");
  assert.equal(css.match(/--motion-duration-slow: 440ms;/g)?.length, 1);
  assert.match(css, /--default-transition-duration: var\(--motion-duration-fast\);/);
  assert.match(css, /Motion: Calm speed/);
  const item = themeToRegistryItem(calm, { name: "x", title: "X", description: "A test." });
  assert.equal(item.cssVars.theme["ease-enter"], "var(--motion-ease-enter)");
  assert.ok("motion-ease-enter" in item.cssVars.light && !("motion-ease-enter" in item.cssVars.dark));
});

test("parseColor reads hex, rgb, hsl, oklch, oklab and shadcn's bare HSL", () => {
  assert.equal(parseColor("#2346B0"), "#2346b0");
  assert.equal(parseColor("#fff"), "#ffffff");
  assert.equal(parseColor("#2346b080"), "#2346b0");
  assert.equal(parseColor("rgb(35, 70, 176)"), "#2346b0");
  assert.equal(parseColor("rgb(35 70 176 / 50%)"), "#2346b0");
  assert.equal(parseColor("hsl(0, 100%, 50%)"), "#ff0000");
  assert.equal(parseColor("hsl(120deg 100% 25%)"), "#008000");
  assert.equal(parseColor("222.2 84% 4.9%"), parseColor("hsl(222.2, 84%, 4.9%)"));
  assert.equal(parseColor("oklch(1 0 0)"), "#ffffff");
  assert.equal(parseColor("oklch(0% 0 0)"), "#000000");
  assert.equal(parseColor(`oklch(${hexToLch("#2346b0").l} ${hexToLch("#2346b0").c} ${hexToLch("#2346b0").h})`), "#2346b0");
  assert.equal(parseColor("oklab(1 0 0)"), "#ffffff");
  for (const bad of ["", "blue", "var(--x)", "rgb(a, b, c)", "#12", "1rem"]) assert.equal(parseColor(bad), null, bad);
});

test("own colours take the harmony's places, in order, and travel in the link", () => {
  const input: ThemeInput = { ...DEFAULT_INPUT, base: "#2346b0", colors: ["#e0a030", "#30a0e0"] };
  const pal = generateTheme(input).palette;
  assert.equal(pal[0], "#2346b0");
  assert.deepEqual(pal.slice(1, 3), ["#e0a030", "#30a0e0"]);
  assert.deepEqual(pal.slice(3), palette("#2346b0", input.harmony).slice(3));
  const back = decodeTheme(encodeTheme(input))!;
  assert.deepEqual(back.input.colors, input.colors);
  assert.equal(decodeTheme(encodeTheme(DEFAULT_INPUT))!.input.colors, undefined);
  assert.equal(decodeTheme("base=2346b0&harmony=triad&radius=0.5&colors=zzzzzz"), null);
});

test("import reads a list of colours", () => {
  const r = importTheme("Brand: #2346B0, #e0a030 and rgb(48 160 224); again #2346b0");
  assert.ok(r.ok);
  assert.equal(r.kind, "colors");
  assert.equal(r.input.base, "#2346b0");
  assert.deepEqual(r.input.colors, ["#e0a030", "#30a0e0"]);
  assert.match(r.notes.join(" "), /harmony fills the palette after your 3 colours/);
  const many = importTheme("#111111 #222222 #333333 #444444 #555555 #666666 #777777");
  assert.ok(many.ok && many.input.colors!.length === 4 && /first five of 7/.test(many.notes.join(" ")));
  const none = importTheme("no colours here");
  assert.ok(!none.ok && /Found no colours/.test(none.error));
  assert.ok(!importTheme("   ").ok);
});

test("import reads a shadcn theme as CSS, keeps the rest, and measures it as it was", () => {
  const css = `:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.55 0.2 260);
  --primary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.8 0 0);
  --chart-1: oklch(0.55 0.2 260);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
}
.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --primary: oklch(0.7 0.15 260);
}`;
  const start = { ...DEFAULT_INPUT, font: "inter" as const };
  const r = importTheme(css, start);
  assert.ok(r.ok);
  assert.equal(r.kind, "shadcn");
  assert.equal(r.input.base, parseColor("oklch(0.55 0.2 260)"));
  // chart-1 is the primary, so it is not repeated.
  assert.equal(r.input.colors!.length, 2);
  assert.equal(r.input.radius, 0.625);
  assert.equal(r.input.font, "inter");
  // muted-foreground at 0.8 on muted fails 4.5:1; the check saw it.
  assert.ok(r.check!.measured > 0 && r.check!.below >= 1);
  assert.match(r.notes.join(" "), /Greys and backgrounds stay Justified's/);
  // shadcn's older format with bare HSL channels.
  const old = importTheme(":root { --primary: 222.2 47.4% 11.2%; --chart-1: 12 76% 61%; }");
  assert.ok(old.ok && old.input.base === parseColor("hsl(222.2 47.4% 11.2%)") && old.input.colors![0] === parseColor("hsl(12 76% 61%)"));
  const noPrimary = importTheme(":root { --primary: var(--brand); }");
  assert.ok(!noPrimary.ok && /--primary/.test(noPrimary.error));
});

test("import reads registry JSON, a Justified theme and a builder link", () => {
  const theme = generateTheme({ ...DEFAULT_INPUT, base: "#c2410c", harmony: "triad" });
  const item = JSON.stringify(themeToRegistryItem(theme, { name: "theme-ember", title: "Ember theme", description: "A test." }));
  const r = importTheme(item);
  assert.ok(r.ok && r.kind === "shadcn" && r.name === "Ember");
  assert.equal(r.input.base, theme.light.primary);
  // A Justified theme file holds the whole input.
  const file = JSON.stringify({ name: "Ember", description: "x", input: { base: "#c2410c", harmony: "triad", radius: 0.75, tint: true, gradients: {}, exact: [], font: "geist" } });
  const j = importTheme(file);
  assert.ok(j.ok && j.kind === "justified" && j.input.font === "geist" && j.input.radius === 0.75 && j.name === "Ember");
  assert.ok(!importTheme('{"input": {"base": "red", "harmony": "triad"}}').ok);
  assert.ok(!importTheme("{ not json").ok);
  assert.ok(!importTheme('{"hello": 1}').ok);
  // A link, whole or as its query.
  const query = encodeTheme({ ...DEFAULT_INPUT, base: "#c2410c", colors: ["#123456"] }, "Ember");
  for (const text of [`https://blackwoodblake.com/design-system/theme-builder/#${query}`, query]) {
    const l = importTheme(text);
    assert.ok(l.ok && l.kind === "link" && l.input.colors![0] === "#123456" && l.name === "Ember", text);
  }
});

test("a theme name from a link or a file cannot leave the CSS comment", () => {
  const link = "name=" + encodeURIComponent("x */ @import url(//example.com/a.css); body{display:none} /*") + "&base=2346b0&harmony=triad&radius=0.5";
  const back = decodeTheme(link)!;
  assert.ok(back.name!.length <= THEME_NAME_MAX);
  assert.equal(decodeTheme("name=" + encodeURIComponent("Rose\n\u0000  garden ") + "&base=2346b0")?.name, "Rose garden");
  assert.equal(decodeTheme("name=%20&base=2346b0")?.name, undefined);
  // Whatever name a caller passes, the comment stays one comment: it ends once, where the head ends.
  const theme = generateTheme(DEFAULT_INPUT);
  for (const name of ["x */ body{display:none} /*", "a\n*/\nb", back.name!]) {
    const css = themeToCss(theme, name);
    const head = css.slice(0, css.indexOf(":root"));
    assert.equal(head.split("*/").length - 1, 1, name);
    assert.ok(head.trimEnd().endsWith("*/"), name);
  }
  const file = importTheme(JSON.stringify({ name: "y".repeat(90), input: { base: "#2346b0" } }));
  assert.ok(file.ok && file.name!.length === THEME_NAME_MAX);
});

test("a pasted theme the generator cannot build is turned down, not accepted", () => {
  const paste = (input: unknown) => importTheme(JSON.stringify({ input }));
  for (const input of [
    { base: "#2346b0", exact: 5 },
    { base: "#2346b0", exact: ["primary"] },
    { base: "#2346b0", radius: "0.5" },
    { base: "#2346b0", gradients: null },
    { base: "#2346b0", gradients: { hero: { kind: "url(https://example.com), linear", angle: 0, stops: [0, 1] } } },
    { base: "#2346b0", gradients: { hero: { kind: "linear", angle: "45deg", stops: [0, 1] } } },
    { base: "#2346b0", gradients: { hero: { kind: "linear", angle: 0, stops: "01" } } },
    { base: "#2346b0", colors: "#111111" },
  ]) {
    const r = paste(input);
    assert.equal(r.ok, false, JSON.stringify(input));
  }
  // What is accepted can always be built.
  const fine = paste({ base: "#2346b0", exact: ["primary:light"], gradients: { hero: { kind: "radial", angle: 0, stops: [0, 2] } } });
  assert.ok(fine.ok);
  if (fine.ok) assert.doesNotThrow(() => generateTheme(fine.input));
});

test("every radius step is a multiple of --radius, so a radius of 0 is square at every step", () => {
  const css = readFileSync(fileURLToPath(new URL("../theme.css", import.meta.url)), "utf8");
  const steps = [...css.matchAll(/--radius-(\w+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  assert.deepEqual(steps.map(([name]) => name), ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"]);
  const px = steps.map(([name, value]) => {
    const factor = value === "var(--radius)" ? "1" : value.match(/^calc\(var\(--radius\) \* ([\d.]+)\)$/)?.[1];
    assert.ok(factor, `--radius-${name} is ${value}, not a multiple of --radius`);
    return Number(factor) * 8;
  });
  // At the default 0.5rem: the same steps as before the scale was made of multiples.
  assert.deepEqual(px, [2, 4, 6, 8, 12, 16, 24, 32]);
});
