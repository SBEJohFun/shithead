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

  const server = spawn(process.execPath, ["server.mjs"], {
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
  const id = host.room.id;
  assert.match(id, /^[A-Za-z0-9_-]{32}$/);
  const guest = await send({ action: "join", name: "Jo", id });
  assert.notEqual(guest.token, host.token);
  const start = await send({ id, action: "start", revision: guest.room.revision }, host.token);
  const state = await send({ id, action: "state" }, guest.token);
  assert.equal(state.room.phase, "select");
  assert.equal(new Set([...start.room.board.hand, ...state.room.board.hand].map(c => c.id)).size, 12);
});
