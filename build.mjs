import { copyFile, cp } from "node:fs/promises";

// tsc hat dist/src bereits angelegt. Avatare liefert server.mjs direkt aus.
await copyFile("index.html", "dist/index.html");
await copyFile("src/style.css", "dist/src/style.css");
await cp("skins", "dist/skins", { recursive: true });
