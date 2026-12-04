import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { hexToOklab, mixOklab, oklabToHex, ratio } from "../src/color.ts";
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
  fontSources,
  HEADING_WEIGHTS,
  largeTextFrom,
  LEADINGS,
  NEUTRALS,
  palette,
  SCALES,
  SHADOWS,
  TEXT_SIZES,
  typeSizes,
  STATUS,
  type ThemeInput,
  themeToCss,
  themeToRegistryItem,
  DENSITIES,
  spaceUnit,
} from "../src/theme.ts";

const tokens = parseThemes(readFileSync(fileURLToPath(new URL("../tokens.css", import.meta.url)), "utf8"));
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
  const input: ThemeInput = { base: "#e11d48", harmony: "triad", radius: 0.75, tint: true, gradients: ALL, shadow: "crisp", font: "fraunces", scale: "expressive", leading: "relaxed", headingWeight: 700, density: "compact", exact: ["chart-2:dark"] };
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
  assert.equal(item2.cssVars.theme["font-heading"], "var(--font-family-heading)");
  assert.ok("font-size-4xl" in item2.cssVars.light && !("font-size-4xl" in item2.cssVars.dark));
  assert.match(item2.description, /load them yourself/);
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
