import test from "node:test";
import assert from "node:assert/strict";
import { avatarOdds, emptyKindCrystals, lootTable, rollLoot } from "../dist/src/loot.js";
import { item } from "../dist/src/catalog.js";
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

test("Die Gewinntabelle ergibt zusammen 100 Prozent", () => {
  assert.equal(lootTable.reduce((sum, entry) => sum + entry.chance, 0), 100);
  assert.equal(Object.values(avatarOdds).reduce((a, b) => a + b, 0), 100);
});

test("Würfe treffen Kristalle, Avatare, Decks und Doppelte richtig", () => {
  assert.deepEqual(rollLoot([], fixed(0)), { crystals: 10 });
  assert.deepEqual(rollLoot([], fixed(0.99)), { crystals: emptyKindCrystals }); // Tischskins gibt es noch keine
  assert.deepEqual(rollLoot([], fixed(0.95)), { crystals: emptyKindCrystals }); // Böden auch nicht
  const avatar = rollLoot([], fixed(0.5, 0, 0));
  assert.equal(avatar.item.kind, "avatar");
  assert.equal(avatar.item.rarity, "gewöhnlich");
  assert.equal(avatar.duplicate, false);
  const deck = rollLoot([], fixed(0.92, 0));
  assert.equal(deck.item.kind, "deck");
  assert.notEqual(deck.item.id, "classic");
  const twice = rollLoot([deck.item.id], fixed(0.92, 0));
  assert.deepEqual(twice, { item: deck.item, duplicate: true, crystals: item(deck.item.id).price / 2 });
});

test("Über viele Würfe passen die Anteile grob zur Tabelle", () => {
  const random = seeded(7);
  let crystals = 0, avatars = 0, rare = 0;
  const runs = 20000;
  for (let i = 0; i < runs; i++) {
    const loot = rollLoot([], random);
    if ("item" in loot) loot.item.kind === "avatar" ? avatars++ : rare++;
    else crystals++;
  }
  assert.ok(Math.abs(avatars / runs - 0.53) < 0.015);
  assert.ok(Math.abs(rare / runs - 0.03) < 0.006); // nur Decks, Böden und Tischskins fehlen noch
  assert.ok(Math.abs(crystals / runs - 0.44) < 0.015); // Kristalle plus Ersatz für Böden und Tischskins
});

test("Lootbox öffnen bucht auf dem Account und braucht eine Box", async () => {
  const store = createStore({ env: {} });
  const accounts = createAccounts(store);
  const { session } = await accounts.register({ name: "Glueck", password: "geheim1" });
  assert.throws(() => accounts.openBox(session), { status: 409 });
  store.change(data => { data.accounts.glueck.boxes = 2; });
  const first = accounts.openBox(session, fixed(0.34));
  assert.deepEqual(first.loot, { crystals: 100 });
  assert.equal(first.account.crystals, 100);
  assert.equal(first.account.boxes, 1);
  const second = accounts.openBox(session, fixed(0.92, 0));
  assert.equal(second.loot.item.kind, "deck");
  assert.ok(second.account.unlocked.includes(second.loot.item.id));
  assert.equal(second.account.boxes, 0);
  assert.equal(accounts.select(session, { kind: "deck", id: second.loot.item.id }).selection.deck, second.loot.item.id);
  assert.throws(() => accounts.openBox("fremd"), { status: 401 });
});
