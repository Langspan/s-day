import { build } from "esbuild";
import { readFileSync as read, writeFileSync, readdirSync } from "node:fs";
const samples = Object.fromEntries(
  readdirSync("assets/audio")
    .filter((file) => file.endsWith(".mp3"))
    .sort()
    .map((file) => [
      file.slice(0, -4),
      read("assets/audio/" + file).toString("base64"),
    ]),
);
const code = (
  await build({
    entryPoints: ["scripts/ui/main.ts"],
    define: { S_DAY_AUDIO: JSON.stringify(samples) },
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
const page = read("scenes/index.html", "utf8").replace("GAME_CODE", () =>
  code
    .replace(
      "STONE_URL",
      "data:image/webp;base64," + read("assets/stone.webp").toString("base64"),
    )
    .replace("GRIZZLY_GLB", read("assets/grizzly.glb").toString("base64"))
    .replace("EAGLE_GLB", read("assets/eagle.glb").toString("base64"))
    .replace("PIKE_GLB", read("assets/pike.glb").toString("base64"))
    .replace(
      "FISH_URL",
      "data:image/webp;base64," + read("assets/fish.webp").toString("base64"),
    )
    .replace(
      "GRAVEL_URL",
      "data:image/jpeg;base64," + read("assets/gravel.jpg").toString("base64"),
    )
    .replace(
      "PEBBLES_URL",
      "data:image/jpeg;base64," +
        read("assets/gravel-normal.jpg").toString("base64"),
    )
    .replace(
      "GROUNDS_URL",
      "data:image/webp;base64," +
        read("assets/grounds.webp").toString("base64"),
    )
    .replace(
      "RIVER_URL",
      "data:image/webp;base64," + read("assets/river.webp").toString("base64"),
    ),
);
writeFileSync(
  "S-DAY.html",
  page +
    "<!--" +
    read("node_modules/three/LICENSE", "utf8") +
    read("assets/CREDITS.md", "utf8") +
    "-->",
);
