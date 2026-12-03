#!/usr/bin/env node
/**
 * build.ts: bundles src/ into dist/index.js (ES module, no dependencies) and
 * writes its type declarations, so the theme generator and the contrast
 * check can be imported from the package:
 *
 *   import { generateTheme, checkTheme } from "@blackwoodblake/justified-tokens";
 *
 * Exit code: 0 = written, 1 = build error.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSync } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");

try {
  rmSync(dist, { recursive: true, force: true });
  buildSync({ entryPoints: [join(root, "src/index.ts")], bundle: true, format: "esm", platform: "neutral", outfile: join(dist, "index.js"), logLevel: "warning" });
  const tsc = join(dirname(fileURLToPath(import.meta.resolve("typescript/package.json"))), "bin", "tsc");
  execFileSync(process.execPath, [tsc, "-p", join(root, "tsconfig.build.json")], { stdio: "inherit" });
  // The sources import each other with .ts, which a declaration file must name as .js.
  for (const f of readdirSync(dist).filter((n) => n.endsWith(".d.ts"))) {
    const p = join(dist, f);
    writeFileSync(p, readFileSync(p, "utf8").replace(/(from\s+"\.\/[^"]+)\.ts"/g, '$1.js"'));
  }
} catch (error) {
  console.error(`tokens build: ${(error as Error).message}`);
  process.exit(1);
}
console.log("tokens build: dist/index.js and its declarations written.");
