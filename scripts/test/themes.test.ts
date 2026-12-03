import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkTheme, failures, generateTheme, type ThemeInput } from "../../packages/tokens/src/theme.ts";

/*
 * The gallery's themes (themes/*.json): each has a name, a short description
 * and an input the generator accepts, and every pair passes in both themes.
 * A theme below the bar can be made in the builder, but not put in the gallery.
 */
const dir = fileURLToPath(new URL("../../themes/", import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));

test("the gallery has themes", () => {
  assert.ok(files.length >= 20, `${files.length} themes`);
});

for (const file of files) {
  test(`themes/${file}`, () => {
    assert.match(file, /^[a-z][a-z0-9-]*\.json$/, "file name is the page's address: lowercase letters, digits and hyphens");
    const data = JSON.parse(readFileSync(dir + file, "utf8")) as { name: string; description: string; input: ThemeInput };
    assert.deepEqual(Object.keys(data).sort(), ["description", "input", "name"]);
    assert.ok(data.name.length > 0 && data.name.length <= 24, "name of at most 24 characters");
    assert.ok(data.description.length >= 20 && data.description.length <= 160, "description of 20 to 160 characters");
    assert.deepEqual(data.input.exact, [], "a gallery theme keeps no colour below the bar");
    const failed = failures(checkTheme(generateTheme(data.input)));
    assert.equal(failed.length, 0, failed.map((r) => `${r.theme} --${r.fg} on --${r.bg} ${r.ratio.toFixed(2)}:1`).join(", "));
  });
}
