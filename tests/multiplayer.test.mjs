import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";

test("Multiplayer ist im Hauptmenü sichtbar und Einladungen funktionieren über HTTP", { timeout: 10000 }, async t => {
  const root = new URL("../", import.meta.url);
  const html = await readFile(new URL("index.html", root), "utf8");
  const link = html.match(/<a\b[^>]*href="#raum"[^>]*>/)?.[0];
  assert.ok(link);
  assert.doesNotMatch(link, /\bhidden\b/);

  const server = spawn(process.execPath, ["server.mjs", "--local"], {
    cwd: root, env: { ...process.env, HOST: "127.0.0.1", PORT: "0" }, windowsHide: true,
  });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, "data", { signal: t.signal });
  const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const home = await fetch(url);
  assert.equal(home.status, 200);
  assert.ok((await home.text()).includes(link));

  async function send(body, token) {
    const response = await fetch(url + "/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 200);
    return response.json();
  }

  const host = await send({ action: "create", name: "Rene" });
  assert.deepEqual(host.room.inviteOrigins, []);
  const id = host.room.id;
  assert.match(id, /^[A-Za-z0-9_-]{32}$/);
  const guest = await send({ action: "join", name: "Jo", id });
  assert.notEqual(guest.token, host.token);
  assert.equal(guest.room.inviteOrigins, undefined);
  const start = await send({ id, action: "start", revision: guest.room.revision }, host.token);
  const state = await send({ id, action: "state" }, guest.token);
  assert.equal(state.room.phase, "select");
  assert.equal(new Set([...start.room.board.hand, ...state.room.board.hand].map(c => c.id)).size, 12);
});

test("LAN-Server meldet dem lokalen Gastgeber die WLAN-IP mit dem tatsächlich belegten Port", { timeout: 10000 }, async t => {
  // Eine Netzwerkadresse vorgeben, damit der Test auch ohne WLAN-Adapter läuft.
  const setup = `
    import os from "node:os";
    import { syncBuiltinESMExports } from "node:module";
    os.networkInterfaces = () => ({ WLAN: [{ address: "192.168.1.23", internal: false }] });
    syncBuiltinESMExports();
    await import("./server.mjs");
  `;
  const server = spawn(process.execPath, ["--input-type=module", "-e", setup, "--", "server.mjs", "--lan"], {
    cwd: new URL("../", import.meta.url), env: { ...process.env, PORT: "0", LAN_HOST: "" }, windowsHide: true,
  });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, "data", { signal: t.signal });
  const port = line.toString().match(/http:\/\/localhost:(\d+)/)[1];
  const api = "http://127.0.0.1:" + port + "/api/room";
  async function send(body) {
    const res = await fetch(api, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    assert.equal(res.status, 200);
    return res.json();
  }
  const { room } = await send({ action: "create", name: "Johannes" });
  assert.deepEqual(room.inviteOrigins, ["http://192.168.1.23:" + port]);
  const guest = await send({ action: "join", name: "Rene", id: room.id });
  assert.equal(guest.room.inviteOrigins, undefined);
});
