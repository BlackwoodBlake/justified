import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/*
 * A workspace that depends on another workspace pins the version that is in
 * this repository. A version that has fallen behind makes npm fetch the old
 * one from the registry instead, so Storybook and the tests run on code that
 * is no longer here.
 */
const root = fileURLToPath(new URL("../../", import.meta.url));
type Pkg = { name: string; version: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
const read = (dir: string) => JSON.parse(readFileSync(`${root}${dir}/package.json`, "utf8")) as Pkg;

const workspaces = (read(".") as Pkg & { workspaces: string[] }).workspaces;
const versions = new Map(workspaces.map((dir) => [read(dir).name, read(dir).version]));

for (const dir of workspaces) {
  test(`${dir} pins this repository's versions of the other workspaces`, () => {
    const pkg = read(dir);
    for (const [name, wanted] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      const here = versions.get(name);
      if (here === undefined) continue;
      assert.equal(wanted, here, `${dir} asks for ${name}@${wanted}, but the repository has ${here}`);
    }
  });
}
