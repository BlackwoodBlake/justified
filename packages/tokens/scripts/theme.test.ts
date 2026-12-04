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
  NEUTRALS,
  palette,
  SHADOWS,
  STATUS,
  type ThemeInput,
  themeToCss,
  themeToRegistryItem,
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
  const input: ThemeInput = { base: "#e11d48", harmony: "triad", radius: 0.75, tint: true, gradients: ALL, shadow: "crisp", exact: ["chart-2:dark"] };
  const back = decodeTheme(encodeTheme(input, "Rose"));
  assert.deepEqual(back, { input, name: "Rose" });
  // Soft is the default, so a link without a shadow, made before shadows, opens as soft.
  assert.ok(!encodeTheme(DEFAULT_INPUT).includes("shadow"));
  assert.equal(decodeTheme("base=2346b0&harmony=triad&radius=0.5")?.input.shadow, "soft");
  assert.equal(decodeTheme("base=2346b0&shadow=huge"), null);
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
