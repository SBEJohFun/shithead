import test from "node:test";
import assert from "node:assert/strict";
import { avatarOdds, lootOdds, lootTable, missing, rollLoot } from "../dist/src/loot.js";
import { catalog } from "../dist/src/catalog.js";
import { createAccounts } from "../accounts.mjs";
import { createStore } from "../store.mjs";

// Reproduzierbarer Zufall für Tests.
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}
const fixed = (...values) => () => values.shift() ?? 0;
const ids = kind => catalog.filter(entry => entry.kind === kind && !entry.free).map(entry => entry.id);
const sum = odds => odds.reduce((total, entry) => total + entry.chance, 0);
const chanceOf = (odds, key, value) => odds.find(entry => entry.prize[key] === value)?.chance ?? 0;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + " ≠ " + expected);

test("Startchancen ergeben 100 Prozent", () => {
  close(sum(lootTable), 100);
  close(Object.values(avatarOdds).reduce((a, b) => a + b, 0), 100);
  assert.equal(chanceOf(lootTable, "kind", "avatar"), 53);
  for (const kind of ["deck", "background", "table"]) assert.equal(chanceOf(lootTable, "kind", kind), 0.5);
});

test("Arten ohne fehlende Gegenstände gehen an die Kristalle, im Verhältnis der Stufen", () => {
  const odds = lootOdds([]);
  close(sum(odds), 100);
  assert.equal(chanceOf(odds, "kind", "avatar"), 53);
  assert.equal(chanceOf(odds, "kind", "deck"), 0.5);
  // Alle drei Kosmetikkategorien stehen jetzt als Gewinne bereit.
  assert.equal(missing("background", []).length, 8);
  assert.equal(missing("table", []).length, 8);
  assert.equal(chanceOf(odds, "kind", "table"), 0.5);
  assert.equal(chanceOf(odds, "kind", "background"), 0.5);
  close(chanceOf(odds, "crystals", 10) / chanceOf(odds, "crystals", 500), 18 / 2.5);
  close(sum(odds.filter(entry => "crystals" in entry.prize)), 45.5);
  const tablesDone = lootOdds(ids("table"));
  assert.equal(chanceOf(tablesDone, "kind", "table"), 0);
  close(sum(tablesDone.filter(entry => "crystals" in entry.prize)), 46);
});

test("Mit allen Avataren verdoppeln sich die übrigen Arten", () => {
  const odds = lootOdds(ids("avatar"));
  close(sum(odds), 100);
  assert.equal(chanceOf(odds, "kind", "avatar"), 0);
  assert.equal(chanceOf(odds, "kind", "deck"), 1);
  close(sum(odds.filter(entry => "crystals" in entry.prize)), 97);
  assert.equal(chanceOf(odds, "kind", "table"), 1);
});

test("Ist alles freigeschaltet, gibt es nur noch Kristalle", () => {
  const all = catalog.map(entry => entry.id);
  const odds = lootOdds(all);
  close(sum(odds), 100);
  assert.ok(odds.every(entry => "crystals" in entry.prize));
  const random = seeded(3);
  for (let i = 0; i < 200; i++) assert.ok("crystals" in rollLoot(all, random));
});

test("Gezogen wird nur, was noch fehlt", () => {
  assert.deepEqual(rollLoot([], fixed(0)), { crystals: 10 });
  const avatar = rollLoot([], fixed(0.5, 0, 0));
  assert.equal(avatar.item.kind, "avatar");
  assert.equal(avatar.item.rarity, "gewöhnlich");
  assert.equal(rollLoot([], fixed(0.987, 0)).item.kind, "deck");
  // Nur noch ein Avatar fehlt: Ein Avatar-Gewinn trifft genau diesen, egal welche Seltenheit gewürfelt wird.
  const lastOne = ids("avatar").filter(id => id !== "B3");
  assert.equal(rollLoot(lastOne, fixed(0.5, 0, 0)).item.id, "B3");
  const random = seeded(11);
  const owned = [];
  for (let i = 0; i < 3000; i++) {
    const loot = rollLoot(owned, random);
    if ("item" in loot) {
      assert.ok(!owned.includes(loot.item.id), "doppelt: " + loot.item.id);
      owned.push(loot.item.id);
    }
  }
  // Nach genug Boxen ist alles gezogen, was es gibt.
  assert.equal(owned.length, catalog.filter(entry => !entry.free).length);
});

test("Über viele Würfe passen die Anteile zur Verteilung", () => {
  const random = seeded(7);
  let avatars = 0, decks = 0, floors = 0;
  const runs = 20000;
  for (let i = 0; i < runs; i++) {
    const loot = rollLoot([], random);
    if (!("item" in loot)) continue;
    if (loot.item.kind === "avatar") avatars++;
    if (loot.item.kind === "deck") decks++;
    if (loot.item.kind === "background") floors++;
  }
  assert.ok(Math.abs(avatars / runs - 0.53) < 0.015);
  assert.ok(Math.abs(floors / runs - 0.005) < 0.002);
  assert.ok(Math.abs(decks / runs - 0.005) < 0.002);
});

test("Lootbox öffnen bucht auf dem Account und braucht eine Box", async () => {
  const store = createStore({ env: {} });
  const accounts = createAccounts(store);
  const { session } = await accounts.register({ name: "Glueck", password: "geheim1" });
  assert.throws(() => accounts.openBox(session), { status: 409 });
  store.change(data => { data.accounts.glueck.boxes = 2; });
  const first = accounts.openBox(session, fixed(0.40));
  assert.deepEqual(first.loot, { crystals: 100 });
  assert.equal(first.account.crystals, 100);
  assert.equal(first.account.boxes, 1);
  const second = accounts.openBox(session, fixed(0.987, 0));
  assert.equal(second.loot.item.kind, "deck");
  assert.ok(second.account.unlocked.includes(second.loot.item.id));
  assert.equal(second.account.boxes, 0);
  assert.equal(accounts.select(session, { kind: "deck", id: second.loot.item.id }).selection.deck, second.loot.item.id);
  assert.throws(() => accounts.openBox("fremd"), { status: 401 });
});

test("Nach allen Böden verschwindet die Kategorie und das Konto behält die Auswahl", async () => {
  const store = createStore({ env: {} });
  const accounts = createAccounts(store);
  const { session } = await accounts.register({ name: "Jade", password: "geheim1" });
  store.change(data => { data.accounts.jade.boxes = ids("background").length; });
  assert.throws(() => accounts.select(session, { kind: "background", id: "jade" }), { status: 403 });
  for (const id of ids("background")) {
    const { loot } = accounts.openBox(session, fixed(0.992, 0));
    assert.equal(loot.item.id, id);
    accounts.select(session, { kind: "background", id });
  }
  accounts.select(session, { kind: "background", id: "jade" });
  const account = accounts.me(session);
  assert.equal(account.selection.background, "jade");
  assert.equal(chanceOf(lootOdds(account.unlocked), "kind", "background"), 0);
});
