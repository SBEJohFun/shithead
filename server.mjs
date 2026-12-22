import { avatarId, starSprites } from "./dist/src/avatars.js";
import { createServer } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { settings, lanOrigins, isLocal, isPrivateIPv4 } from "./network.mjs";
import { readFile } from "node:fs/promises";
import { activeGames, expireRooms, handle, RoomError, setRewarder } from "./rooms.mjs";
import { createStore } from "./store.mjs";
import { AccountError, createAccounts, sessionDays } from "./accounts.mjs";

const cookieName = "shithead_session";
function sessionCookie(req) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === cookieName) return value.join("=");
  }
  return undefined;
}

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

const { host, port, tls, publicOrigin } = settings(process.env, process.argv[2]);
let origins = [];

async function serve(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const path = req.url.split("?")[0];
  try {
    const client = req.socket.remoteAddress?.replace(/^::ffff:/, "");
    if (!tls && !isLocal(client) && !isPrivateIPv4(client)) {
      throw new RoomError("Für externe Verbindungen ist HTTPS erforderlich.", 403);
    }
    // Render setzt RENDER_GIT_COMMIT. Die Deploy-Action wartet auf genau diesen Stand.
    if (path === "/api/version" && req.method === "GET") {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ commit: process.env.RENDER_GIT_COMMIT ?? null, games: activeGames() }));
      return;
    }
    if (path === "/api/room" && req.method === "POST") {
      const body = await requestBody(req);
      const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
      const data = handle(body, token, accounts.user(sessionCookie(req)));
      // Keine internen Adressen an Gäste verteilen. Nur beim lokalen Gastgeber nötig.
      if (data.room?.phase === "lobby" && data.room.seat === 0 && (publicOrigin || isLocal(client))) {
        data.room.inviteOrigins = origins;
      }
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return;
    }
    if (path === "/api/account" && req.method === "POST") {
      const body = await requestBody(req);
      const key = sessionCookie(req);
      // Secure nur über HTTPS. Lokal und im LAN läuft der Server über HTTP.
      const secure = tls || publicOrigin?.startsWith("https:") ? "; Secure" : "";
      const setSession = value => res.setHeader("Set-Cookie", cookieName + "=" + value
        + "; Path=/; HttpOnly; SameSite=Lax" + secure + "; Max-Age=" + (value ? sessionDays * 86400 : 0));
      let data;
      if (body?.action === "register" || body?.action === "login") {
        // Hinter dem Render-Proxy steht die Adresse des Geräts in X-Forwarded-For.
        const forwarded = process.env.RENDER && req.headers["x-forwarded-for"]?.split(",")[0].trim();
        const result = await accounts[body.action](body, forwarded || client);
        setSession(result.session);
        data = { account: result.account };
      } else if (body?.action === "logout") {
        accounts.logout(key);
        setSession("");
        data = { account: null };
      } else if (body?.action === "botStart") {
        data = accounts.botStart(key, body);
      } else if (body?.action === "botResult") {
        data = accounts.botResult(key, body);
      } else if (body?.action === "upgrade") {
        data = { account: accounts.upgrade(key, body) };
      } else if (body?.action === "look") {
        data = { account: accounts.look(key, body) };
      } else if (body?.action === "buy") {
        data = { account: accounts.buy(key, body) };
      } else if (body?.action === "buyBox") {
        data = { account: accounts.buyBox(key, body) };
      } else if (body?.action === "openBox") {
        data = accounts.openBox(key);
      } else if (body?.action === "starter") {
        data = { account: accounts.chooseStarter(key, body) };
      } else if (body?.action === "select") {
        data = { account: accounts.select(key, body) };
      } else if (body?.action === "me") {
        data = { account: accounts.me(key) };
        if (!data.account && key) setSession("");
      } else {
        throw new AccountError("Unbekannte Aktion.");
      }
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return;
    }
    const asset = path === "/" ? "/index.html" : path;
    const match = /^\/avatars\/(?:(?:96|240)\/(\w+)(?:-[1-3])?\.gif|(\w+)(?:-[1-3])?\.svg)$/.exec(asset);
    const id = match?.[1] ?? match?.[2];
    const star = /^\/avatars\/stars\/(?:32|48|96|still)\/([A-Za-z-]+)\.gif$/.exec(asset);
    const avatar = (id && avatarId(id) === id) || (star && starSprites.has(star[1]));
    const skin = /^\/skins\/[a-z]+-(floor|table|card-front|card-back)\.webp$/.test(asset);
    if (req.method !== "GET" || !avatar && !skin && !/^\/(index\.html|src\/[a-zA-Z0-9_-]+\.(js|css))$/.test(asset)) {
      throw new RoomError("Nicht gefunden.", 404);
    }
    const bytes = await readFile(new URL((avatar ? "." : "./dist") + asset, import.meta.url));
    if (avatar || skin) {
      res.setHeader("Content-Type", skin ? "image/webp" : asset.endsWith(".gif") ? "image/gif" : "image/svg+xml");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.end(bytes);
      return;
    }
    const type = asset.endsWith(".js") ? "text/javascript" : asset.endsWith(".css") ? "text/css" : "text/html";
    res.setHeader("Content-Type", type + "; charset=utf-8");
    res.end(bytes);
  } catch (error) {
    const known = error instanceof RoomError || error instanceof AccountError;
    res.writeHead(known ? error.status : error.code === "ENOENT" ? 404 : 500,
      { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: known ? error.message : "Serverfehler." }));
  }
}

// Spielerdaten vor dem Start laden. Schlägt das fehl, nicht starten (Render behält dann die alte Version).
const store = createStore();
await store.load();
const accounts = createAccounts(store);
setRewarder((user, place, players) => accounts.reward(user, "online", place, players));

// Render beendet den Server bei einem Deploy mit SIGTERM. Vorher offene Änderungen speichern.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, async () => {
    await store.flush();
    process.exit(0);
  });
}

const server = tls ? createSecureServer({
  cert: await readFile(process.env.TLS_CERT),
  key: await readFile(process.env.TLS_KEY),
}, serve) : createServer(serve);

server.on("error", error => {
  console.error(error.code === "EADDRINUSE" ? "Port " + port + " ist belegt. Wähle einen anderen PORT in .env." : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  setInterval(expireRooms, 60000).unref();
  const boundPort = server.address().port;
  if (publicOrigin) origins = [publicOrigin];
  else {
    try {
      origins = lanOrigins(host, boundPort);
    } catch {
      console.warn("Netzwerkadressen nicht verfügbar. Öffne den Raum über die WLAN-IP des Laptops.");
    }
  }
  const localHost = host === "0.0.0.0" ? "localhost" : host === "::1" ? "[::1]" : host;
  const start = tls ? publicOrigin : "http://" + localHost + ":" + boundPort;
  console.log("Shithead läuft auf " + start + "/#raum · Zum Beenden Strg+C drücken.");
  for (const origin of origins) {
    if (origin !== start) console.log((publicOrigin ? "Öffentlich: " : "Im LAN: ") + origin + "/#raum");
  }
  if (!origins.length && host === "0.0.0.0") {
    console.log("Für Gäste die WLAN-IP des Laptops mit Port " + boundPort + " verwenden.");
  }
  if (store.remote) console.log("Spielerdaten aus " + process.env.DATA_REPO + " geladen.");
});
