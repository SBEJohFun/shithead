import test from "node:test";
import assert from "node:assert/strict";
import { accountDefaults, createStore } from "../store.mjs";

const env = { DATA_REPO: "beispiel/shithead-data", DATA_TOKEN: "geheim" };
const quiet = { error() {} };

// Nachbau der GitHub-Contents-API für eine Datei.
function github(initial) {
  const state = { text: initial === undefined ? undefined : JSON.stringify(initial), sha: "s0", puts: 0, fail: 0, stale: 0, auth: [] };
  const fetch = async (url, options = {}) => {
    state.auth.push(options.headers?.Authorization);
    const reply = (status, body) => ({ status, ok: status < 300, json: async () => body, text: async () => body });
    if (!options.method) {
      if (state.fail) return state.fail--, reply(500, {});
      if (state.text === undefined) return reply(404, {});
      return reply(200, { sha: state.sha, size: state.text.length, content: Buffer.from(state.text).toString("base64") });
    }
    const body = JSON.parse(options.body);
    if (state.stale) return state.stale--, reply(409, {});
    if (body.sha !== (state.text === undefined ? undefined : state.sha)) return reply(409, {});
    state.puts++;
    state.text = Buffer.from(body.content, "base64").toString();
    state.sha = "s" + state.puts;
    return reply(200, { content: { sha: state.sha } });
  };
  return { state, fetch };
}

test("Ohne GitHub-Zugang bleiben die Daten im Arbeitsspeicher", async () => {
  const store = createStore({ env: {}, fetch: () => assert.fail("kein Netzwerk") });
  await store.load();
  assert.equal(store.remote, false);
  store.change(d => { d.accounts.rene = { name: "Rene", ...accountDefaults() }; });
  await store.flush();
  assert.equal(store.data.accounts.rene.crystals, 0);
  assert.throws(() => createStore({ env: { DATA_REPO: "a/b" } }), /zusammen/);
});

test("Spielerdaten laden, Änderungen gesammelt als ein Commit speichern (#58)", async () => {
  const { state, fetch } = github({ version: 1, accounts: { rene: { name: "Rene", crystals: 50 } }, sessions: {} });
  const store = createStore({ env, fetch, delay: 60000, log: quiet });
  await store.load();
  assert.equal(store.data.accounts.rene.crystals, 50);
  store.change(d => { d.accounts.rene.crystals += 10; });
  store.change(d => { d.accounts.rene.crystals += 20; });
  assert.equal(state.puts, 0);
  await store.flush();
  assert.equal(state.puts, 1);
  assert.equal(JSON.parse(state.text).accounts.rene.crystals, 80);
  await store.flush(); // Ohne neue Änderung kein weiterer Commit.
  assert.equal(state.puts, 1);
  assert.ok(state.auth.every(a => a === "Bearer geheim"));

  // Ein neuer Serverstart findet den gespeicherten Stand wieder.
  const restarted = createStore({ env, fetch, log: quiet });
  await restarted.load();
  assert.equal(restarted.data.accounts.rene.crystals, 80);
});

test("Fehlende Datei startet leer, unlesbare Daten verhindern den Start", async () => {
  const fresh = createStore({ env, fetch: github().fetch, log: quiet });
  await fresh.load();
  assert.deepEqual(fresh.data, { version: 1, accounts: {}, sessions: {} });

  const broken = github({ version: 1 });
  await assert.rejects(createStore({ env, fetch: broken.fetch, log: quiet }).load(), /Format/);
  const down = github({ version: 1, accounts: {}, sessions: {} });
  down.state.fail = 1;
  await assert.rejects(createStore({ env, fetch: down.fetch, log: quiet }).load(), /nicht lesbar/);
});

test("Veralteter Stand beim Speichern wird neu gelesen, Fehler behalten die Änderung", async () => {
  const { state, fetch } = github({ version: 1, accounts: {}, sessions: {} });
  const store = createStore({ env, fetch, delay: 60000, log: quiet });
  await store.load();
  state.stale = 1;
  store.change(d => { d.accounts.max = { name: "Max", ...accountDefaults() }; });
  await store.flush();
  assert.ok(JSON.parse(state.text).accounts.max);

  state.stale = 2; // Auch der zweite Versuch scheitert.
  store.change(d => { d.accounts.max.xp = 5; });
  await store.flush();
  assert.equal(store.pending, true);
  await store.flush();
  assert.equal(store.pending, false);
  assert.equal(JSON.parse(state.text).accounts.max.xp, 5);
});

test("Alte Accounts bekommen neue Felder mit Standardwert, vorhandene Werte bleiben", async () => {
  const old = { name: "KleinRene", hash: "x", level: 2, xp: 5, crystals: 0, boxes: 0, unlocked: [], selection: {}, stars: {} };
  const { fetch } = github({ version: 1, accounts: { kleinrene: old }, sessions: {} });
  const store = createStore({ env, fetch, log: quiet });
  await store.load();
  const account = store.data.accounts.kleinrene;
  assert.equal(account.starter, null);
  assert.deepEqual(account.looks, {});
  assert.equal(account.level, 2);
  assert.equal(account.hash, "x");
});
