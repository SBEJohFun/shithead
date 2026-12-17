import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { expireRooms, handle, RoomError } from "./rooms.mjs";

async function requestBody(req) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw new RoomError("JSON erwartet.", 415);
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) throw new RoomError("Anfrage zu groß.", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new RoomError("Ungültiges JSON.");
  }
}

const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const path = req.url.split("?")[0];
  try {
    if (path === "/api/room" && req.method === "POST") {
      const body = await requestBody(req);
      const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
      const data = handle(body, token);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return;
    }
    const asset = path === "/" ? "/index.html" : path;
    const avatar = /^\/avatars\/((96|240)\/[AB](10|[1-9])\.gif|[AB](10|[1-9])\.svg)$/.test(asset);
    if (req.method !== "GET" || !avatar && !/^\/(index\.html|src\/[a-zA-Z0-9_-]+\.(js|css))$/.test(asset)) {
      throw new RoomError("Nicht gefunden.", 404);
    }
    const bytes = await readFile(new URL((avatar ? "." : "./dist") + asset, import.meta.url));
    if (avatar) {
      res.setHeader("Content-Type", asset.endsWith(".gif") ? "image/gif" : "image/svg+xml");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.end(bytes);
      return;
    }
    const type = asset.endsWith(".js") ? "text/javascript" : asset.endsWith(".css") ? "text/css" : "text/html";
    res.setHeader("Content-Type", type + "; charset=utf-8");
    res.end(bytes);
  } catch (error) {
    const known = error instanceof RoomError;
    res.writeHead(known ? error.status : error.code === "ENOENT" ? 404 : 500,
      { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: known ? error.message : "Serverfehler." }));
  }
});

setInterval(expireRooms, 60000).unref();
const host = process.env.HOST ?? "127.0.0.1";
server.listen(Number(process.env.PORT ?? 8000), host, () => {
  console.log("Shithead läuft auf http://" + host + ":" + server.address().port);
});
