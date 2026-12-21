import { existsSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const banned = existsSync(".private-words")
  ? readFileSync(".private-words", "utf8").split(/\s+/).filter(Boolean)
  : [];
const layers = ["core", "gameplay", "ui"];
for (const dir of [
  "scripts",
  "scenes",
  "docs",
  "assets",
  "tools",
  "tests",
  "prototypes",
]) {
  for (const file of readdirSync(dir, { recursive: true })) {
    if (!/\.(ts|html|md|mjs|sh)$/.test(file)) continue;
    const src = readFileSync(dir + "/" + file, "utf8");
    for (const word of banned)
      assert(!src.toLowerCase().includes(word.toLowerCase()), file);
    if (dir !== "scripts") continue;
    assert(
      !/localStorage|sessionStorage|indexedDB|prototypes|^\s*\/\/(?! WHY:)/m.test(
        src,
      ),
      file,
    );
    const layer = layers.indexOf(file.split("/")[0]);
    assert(layer >= 0);
    for (const higher of layers.slice(layer + 1))
      assert(!src.includes("../" + higher + "/"), file);
    if (!layer) assert(!/document|window|three/.test(src), file);
  }
}
