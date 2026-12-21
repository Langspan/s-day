import { build } from "esbuild";
import { readFileSync as read, writeFileSync } from "node:fs";
const code = (
  await build({
    entryPoints: ["scripts/ui/main.ts"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
const page = read("scenes/index.html", "utf8").replace("GAME_CODE", () =>
  code.replace(
    "RIVER_URL",
    "data:image/png;base64," + read("assets/river.png").toString("base64"),
  ),
);
writeFileSync(
  "S-DAY.html",
  page + "<!--" + read("node_modules/three/LICENSE", "utf8") + "-->",
);
