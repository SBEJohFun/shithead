import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog, skinSets, item, owns } from "../dist/src/catalog.js";
import { lootOdds, rollLoot } from "../dist/src/loot.js";
import { createStore } from "../store.mjs";
import { createAccounts } from "../accounts.mjs";

test("Acht Sets ordnen je ein unabhängiges Deck, einen Boden und einen Tisch zu", () => {
  assert.equal(skinSets.length, 8);
  for (const kind of ["deck", "background", "table"]) {
    assert.equal(new Set(skinSets.map(set => set[kind])).size, 8);
    assert.equal(catalog.filter(entry => entry.kind === kind).length, kind === "deck" ? 10 : 8);
    for (const set of skinSets) assert.equal(item(set[kind]).kind, kind);
  }
  for (const id of ["classic", "anthrazit", "standard"]) assert.equal(owns([], id), true);
  for (const id of ["aurora", "obsidian", "emerald", "ancient", "sakura", "nebula", "jade"]) {
    assert.ok(item(id), id); assert.equal(item(id).price, 1000);
  }
});

test("Neue WebP-Texturen sind im Build verfügbar und klein", () => {
  const names = skinSets.slice(1).flatMap(set => [
    ["nebula", "jade"].includes(set.background) ? set.background + "-floor" : set.background,
    set.table,
  ]).concat(["firefly-card-front", "firefly-card-back", "coast-card-front", "coast-card-back", "heimweg-card-front", "heimweg-card-back", "sommerbrise-card-front", "sommerbrise-card-back"]);
  for (const name of names) {
    const file = readFileSync(new URL("../dist/skins/" + name + ".webp", import.meta.url));
    assert.equal(file.toString("ascii", 0, 4), "RIFF", name);
    assert.equal(file.toString("ascii", 8, 12), "WEBP", name);
    assert.ok(file.length < 150_000, name);
  }
});

test("Tisch und Boden werden unabhängig gekauft, freigeschaltet und gespeichert", async () => {
  const store = createStore({ env: {} });
  const accounts = createAccounts(store);
  const { session } = await accounts.register({ name: "SetFan", password: "geheim1" });
  accounts.chooseStarter(session, { avatar: "A1" });
  store.change(data => { data.accounts.setfan.crystals = 3000; });
  assert.throws(() => accounts.select(session, { kind: "table", id: "emerald-table" }), { status: 403 });
  assert.throws(() => accounts.select(session, { kind: "table", id: "jade" }), /Unbekannt/);
  const floor = accounts.buy(session, { id: "jade" });
  assert.equal(floor.crystals, 2000);
  assert.equal(owns(floor.unlocked, "emerald-table"), false);
  assert.equal(owns(floor.unlocked, "emerald"), false);
  accounts.select(session, { kind: "background", id: "jade" });
  accounts.buy(session, { id: "coast-table" });
  accounts.select(session, { kind: "table", id: "coast-table" });
  accounts.buy(session, { id: "firefly" });
  accounts.select(session, { kind: "deck", id: "firefly" });
  const final = accounts.me(session);
  assert.equal(final.selection.background, "jade");
  assert.equal(final.selection.table, "coast-table");
  assert.equal(final.selection.deck, "firefly");
  assert.equal(final.crystals, 0);
  accounts.select(session, { kind: "table", id: "standard" });
  assert.equal(accounts.me(session).selection.background, "jade");
});

test("Tisch-Loot ist aktiv, ohne Teile eines Sets automatisch freizuschalten", () => {
  assert.equal(lootOdds([]).find(entry => entry.prize.kind === "table").chance, 0.5);
  const values = [0.997, 0];
  const loot = rollLoot([], () => values.shift() ?? 0);
  assert.equal(loot.item.kind, "table");
  assert.equal(loot.item.id, "aurora-table");
});

test("Midnight Shrine behält bisherige Käufe und die getrennten Küstenwind-Skins", () => {
  assert.equal(item("coast").name, "Midnight Shrine");
  assert.equal(item("coast").kind, "deck");
  assert.equal(owns(["coast"], "coast"), true);
  assert.equal(item("coast").price, 1000);
  assert.equal(item("coast-floor").name, "Küstenwind");
  assert.equal(item("coast-table").name, "Küstenwind");
});

for (const id of ["heimweg", "sommerbrise"]) test(item(id).name + " separat kaufen und auswählen", async () => {
  const store = createStore({ env: {} });
  const accounts = createAccounts(store);
  const { session } = await accounts.register({ name: "Abend", password: "geheim1" });
  accounts.chooseStarter(session, { avatar: "A1" });
  store.change(data => { data.accounts.abend.crystals = 1000; });
  const before = accounts.me(session).selection;
  assert.throws(() => accounts.select(session, { kind: "deck", id }), { status: 403 });
  assert.equal(accounts.buy(session, { id }).crystals, 0);
  accounts.select(session, { kind: "deck", id });
  assert.deepEqual(accounts.me(session).selection, { ...before, deck: id });
});
