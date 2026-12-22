import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createAccounts } from "../accounts.mjs";
import { createStore } from "../store.mjs";
import { handle } from "../rooms.mjs";

function setup() {
  let time = 1_000_000;
  const store = createStore({ env: {} });
  const accounts = createAccounts(store, { now: () => time });
  return { store, accounts, tick: ms => { time += ms; } };
}

test("Registrierung speichert nur einen Passwort-Hash und meldet direkt an", async () => {
  const { store, accounts } = setup();
  const { session, account } = await accounts.register({ name: "Rene", password: "geheim1" }, "a");
  assert.equal(account.name, "Rene");
  assert.equal(account.level, 1);
  assert.equal(account.hash, undefined);
  const stored = store.data.accounts.rene;
  assert.match(stored.hash, /^scrypt\$/);
  assert.doesNotMatch(JSON.stringify(store.data), /geheim1/);
  // Im Store steht nur der Hash des Sitzungsschlüssels.
  assert.equal(store.data.sessions[session], undefined);
  assert.equal(accounts.me(session).name, "Rene");
  await assert.rejects(accounts.register({ name: "rene", password: "anders1" }, "a"), { status: 409 });
});

test("Benutzername und Passwortlänge werden geprüft", async () => {
  const { accounts } = setup();
  await assert.rejects(accounts.register({ name: "Re", password: "geheim1" }), /3 bis 16/);
  await assert.rejects(accounts.register({ name: "<b>x</b>", password: "geheim1" }), /3 bis 16/);
  await assert.rejects(accounts.register({ name: "Jo99", password: "12345" }), /6 bis 10/);
  await assert.rejects(accounts.register({ name: "Jo99", password: "12345678901" }), /6 bis 10/);
});

test("Anmelden, Abmelden und Ablauf der Sitzung", async () => {
  const { accounts, tick } = setup();
  await accounts.register({ name: "Johannes", password: "passwort" });
  await assert.rejects(accounts.login({ name: "Johannes", password: "falsch!" }), { status: 401 });
  await assert.rejects(accounts.login({ name: "Niemand", password: "passwort" }), { status: 401 });
  const { session } = await accounts.login({ name: "johannes", password: "passwort" });
  assert.equal(accounts.me(session).name, "Johannes");
  accounts.logout(session);
  assert.equal(accounts.me(session), null);
  const second = (await accounts.login({ name: "Johannes", password: "passwort" })).session;
  tick(31 * 24 * 60 * 60 * 1000);
  assert.equal(accounts.me(second), null);
});

test("Fehlversuche bremsen das Anmelden", async () => {
  const { accounts, tick } = setup();
  await accounts.register({ name: "Maxi", password: "richtig" }, "x");
  for (let i = 0; i < 5; i++) {
    await assert.rejects(accounts.login({ name: "Maxi", password: "falsch" }, "y"), { status: 401 });
  }
  await assert.rejects(accounts.login({ name: "Maxi", password: "richtig" }, "z"), { status: 429 });
  tick(61 * 1000);
  assert.ok((await accounts.login({ name: "Maxi", password: "richtig" }, "z")).session);
});

test("Räume übernehmen den Namen eingeloggter Spieler", async () => {
  const { accounts } = setup();
  await accounts.register({ name: "Rene", password: "geheim1" });
  const session = (await accounts.login({ name: "Rene", password: "geheim1" })).session;
  accounts.chooseStarter(session, { avatar: "A1" });
  const user = accounts.user(session);
  const host = handle({ action: "create", name: "Fake" }, undefined, user);
  assert.deepEqual(host.room.names, ["Rene"]);
  const guest = handle({ action: "join", id: host.room.id, name: "Gast" });
  assert.deepEqual(guest.room.names, ["Rene", "Gast"]);
  assert.deepEqual(guest.room.accounts, [true, false]);
});

test("Server setzt ein HttpOnly-Sitzungscookie und erkennt es wieder", { timeout: 20000 }, async t => {
  const server = spawn(process.execPath, ["server.mjs", "--local"], {
    cwd: new URL("../", import.meta.url), env: { ...process.env, HOST: "127.0.0.1", PORT: "0" }, windowsHide: true,
  });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, "data", { signal: t.signal });
  const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const send = (path, body, cookie) => fetch(url + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body),
  });

  const registered = await send("/api/account", { action: "register", name: "Lisa", password: "kartenx" });
  assert.equal(registered.status, 200);
  const header = registered.headers.get("set-cookie");
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Lax/);
  const cookie = header.split(";")[0];
  assert.equal((await (await send("/api/account", { action: "me" }, cookie)).json()).account.name, "Lisa");
  assert.match((await (await send("/api/room", { action: "create" }, cookie)).json()).error, /Startavatar/);
  assert.equal((await (await send("/api/account", { action: "starter", avatar: "A6" }, cookie)).json()).account.starter, "A6");
  const room = await (await send("/api/room", { action: "create", name: "egal" }, cookie)).json();
  assert.deepEqual(room.room.names, ["Lisa"]);
  assert.deepEqual(room.room.avatars, ["A6"]);
  const wrong = await send("/api/account", { action: "login", name: "Lisa", password: "falsch1" });
  assert.equal(wrong.status, 401);
  assert.match((await wrong.json()).error, /falsch/);
  await send("/api/account", { action: "logout" }, cookie);
  assert.equal((await (await send("/api/account", { action: "me" }, cookie)).json()).account, null);
});

test("Katalog enthält alle Avatare und Decks mit eindeutigen IDs und Preisen", async () => {
  const { catalog, item, kinds, rarities } = await import("../dist/src/catalog.js");
  const { sets } = await import("../dist/src/avatars.js");
  assert.equal(new Set(catalog.map(i => i.id)).size, catalog.length);
  for (const set of sets) for (const { id } of set.avatars) assert.equal(item(id)?.kind, "avatar");
  for (const entry of catalog) {
    assert.ok(kinds.includes(entry.kind) && rarities.includes(entry.rarity));
    if (entry.kind === "avatar") assert.ok(entry.price >= 100 && entry.price <= 500);
    if (entry.kind !== "avatar" && !entry.free) assert.equal(entry.price, 1000);
  }
  assert.equal(item("A1").rarity, "gewöhnlich");
  assert.equal(item("classic").free, true);
  assert.equal(item("sakura").kind, "deck");
  assert.equal(item("anthrazit").kind, "background");
  assert.equal(item("standard").kind, "table");
  assert.ok(!kinds.includes("icon")); // Profil-Icons sind Avatare (#82)
});

test("Auswahl nimmt nur freigeschaltete Gegenstände an", async () => {
  const { store, accounts } = setup();
  const { session } = await accounts.register({ name: "Sammler", password: "geheim1" });
  assert.equal(accounts.select(session, { kind: "deck", id: "classic" }).selection.deck, "classic");
  assert.throws(() => accounts.select(session, { kind: "deck", id: "sakura" }), { status: 403 });
  assert.throws(() => accounts.select(session, { kind: "deck", id: "A1" }), /Unbekannt/);
  assert.throws(() => accounts.select("falsch", { kind: "deck", id: "classic" }), { status: 401 });
  // Ohne Startavatar ist kein Avatar wählbar, auch nicht aus dem Waldclub.
  assert.throws(() => accounts.select(session, { kind: "avatar", id: "A3" }), { status: 403 });
  // Eine Lootbox vor dem Startavatar verhindert die Startwahl nicht.
  store.change(data => { data.accounts.sammler.unlocked.push("B6a", "sakura"); });
  accounts.chooseStarter(session, { avatar: "A5" });
  assert.equal(accounts.select(session, { kind: "avatar", id: "A5" }).selection.avatar, "A5");
  assert.equal(accounts.select(session, { kind: "avatar", id: "B6a" }).selection.avatar, "B6a");
  assert.throws(() => accounts.select(session, { kind: "avatar", id: "A3" }), { status: 403 });
  assert.equal(accounts.select(session, { kind: "deck", id: "sakura" }).selection.deck, "sakura");
});

test("Räume nehmen von eingeloggten Spielern nur freigeschaltete Avatare an", async () => {
  const { store, accounts } = setup();
  const { session } = await accounts.register({ name: "Avi", password: "geheim1" });
  const user = accounts.user(session);
  store.change(data => {
    Object.assign(data.accounts.avi, { starter: "A9", unlocked: ["A9", "B2"], selection: { avatar: "B2" } });
  });
  const host = handle({ action: "create", name: "x" }, undefined, user);
  assert.deepEqual(host.room.avatars, ["B2"]);
  assert.throws(() => handle({ action: "create", avatar: "B3" }, undefined, user), /freigeschaltet/);
  const guest = handle({ action: "join", id: host.room.id, name: "Gast", avatar: "B3" });
  assert.deepEqual(guest.room.avatars, ["B2", "A1"]);
  // Kein 403: Das würde den Spieler im Browser aus dem Raum werfen.
  assert.throws(() => handle({ action: "avatar", id: host.room.id, avatar: "A1" }, host.token), { status: 400 });
  // Gäste bleiben beim ersten Waldclub-Avatar.
  assert.deepEqual(handle({ action: "state", id: host.room.id }, guest.token).room.avatars, ["B2", "A1"]);
});

test("Der Startavatar ist einmalig aus dem Waldclub wählbar und danach endgültig", async () => {
  const { store, accounts } = setup();
  const { session, account } = await accounts.register({ name: "Neuling", password: "geheim1" });
  assert.equal(account.starter, null);
  assert.throws(() => accounts.select(session, { kind: "avatar", id: "A2" }), { status: 403 });
  assert.throws(() => accounts.chooseStarter(session, { avatar: "B1" }), /Waldclub/);
  assert.throws(() => accounts.chooseStarter("fremd", { avatar: "A7" }), { status: 401 });
  const chosen = accounts.chooseStarter(session, { avatar: "A7" });
  assert.equal(chosen.starter, "A7");
  assert.deepEqual(chosen.unlocked, ["A7"]);
  assert.equal(chosen.selection.avatar, "A7");
  assert.throws(() => accounts.chooseStarter(session, { avatar: "A8" }), { status: 409 });
  assert.throws(() => accounts.select(session, { kind: "avatar", id: "A2" }), { status: 403 });
  assert.throws(() => handle({ action: "create", avatar: "A2" }, undefined, accounts.user(session)), /freigeschaltet/);
  assert.deepEqual(handle({ action: "create" }, undefined, accounts.user(session)).room.avatars, ["A7"]);
  assert.equal(store.data.accounts.neuling.starter, "A7");
});

test("Avatare lassen sich für je 100 Kristalle bis drei Sterne aufwerten", async () => {
  const { store, accounts } = setup();
  const { session } = await accounts.register({ name: "Sterni", password: "geheim1" });
  accounts.chooseStarter(session, { avatar: "A3" });
  assert.throws(() => accounts.upgrade(session, { avatar: "A3" }), /100 Kristalle/);
  store.change(data => { data.accounts.sterni.crystals = 350; });
  assert.throws(() => accounts.upgrade(session, { avatar: "B1" }), { status: 403 });
  assert.throws(() => accounts.upgrade(session, { avatar: "sakura" }), /Unbekannter/);
  assert.throws(() => accounts.upgrade("fremd", { avatar: "A3" }), { status: 401 });
  for (let star = 1; star <= 3; star++) {
    const account = accounts.upgrade(session, { avatar: "A3" });
    assert.equal(account.stars.A3, star);
    assert.equal(account.crystals, 350 - star * 100);
  }
  assert.throws(() => accounts.upgrade(session, { avatar: "A3" }), /3 Sterne/);
  assert.equal(store.data.accounts.sterni.crystals, 50);
  // Alle am Tisch sehen das gezeigte Design, Gäste haben keine Sterne.
  const host = handle({ action: "create" }, undefined, accounts.user(session));
  const guest = handle({ action: "join", id: host.room.id, name: "Gast" });
  assert.deepEqual(guest.room.stars, [3, 0]);
});

test("Jedes erreichte Sterne-Design ist frei wählbar, auch niedrigere", async () => {
  const { store, accounts } = setup();
  const { session } = await accounts.register({ name: "Designer", password: "geheim1" });
  accounts.chooseStarter(session, { avatar: "A4" });
  store.change(data => { data.accounts.designer.crystals = 200; });
  accounts.upgrade(session, { avatar: "A4" });
  // Nach dem Upgrade ist das neue Design aktiv.
  assert.equal(accounts.upgrade(session, { avatar: "A4" }).looks.A4, 2);
  assert.equal(accounts.look(session, { avatar: "A4", stars: 0 }).looks.A4, 0);
  assert.equal(accounts.look(session, { avatar: "A4", stars: 1 }).looks.A4, 1);
  assert.throws(() => accounts.look(session, { avatar: "A4", stars: 3 }), /noch nicht erreicht/);
  assert.throws(() => accounts.look(session, { avatar: "A4", stars: -1 }), { status: 403 });
  assert.throws(() => accounts.look(session, { avatar: "B2", stars: 0 }), /freigeschaltet/);
  const room = handle({ action: "create" }, undefined, accounts.user(session)).room;
  assert.deepEqual(room.stars, [1]);
  // Die erreichte Stufe bleibt erhalten, auch wenn ein niedrigeres Design gezeigt wird.
  assert.equal(store.data.accounts.designer.stars.A4, 2);
});

test("Im Shop kauft man jeden Gegenstand einmal zum Katalogpreis", async () => {
  const { store, accounts } = setup();
  const { item } = await import("../dist/src/catalog.js");
  const { session } = await accounts.register({ name: "Kunde", password: "geheim1" });
  store.change(data => { data.accounts.kunde.crystals = 1600; });
  assert.throws(() => accounts.buy(session, { id: "B1" }), /Startavatar/);
  accounts.chooseStarter(session, { avatar: "A2" });
  assert.throws(() => accounts.buy(session, { id: "classic" }), /nicht im Shop/);
  assert.throws(() => accounts.buy(session, { id: "gibtsnicht" }), /nicht im Shop/);
  assert.throws(() => accounts.buy(session, { id: "A2" }), /gehört dir schon/);
  assert.throws(() => accounts.buy("fremd", { id: "B1" }), { status: 401 });
  const avatar = accounts.buy(session, { id: "B1" });
  assert.equal(avatar.crystals, 1600 - item("B1").price);
  assert.ok(avatar.unlocked.includes("B1"));
  assert.throws(() => accounts.buy(session, { id: "B1" }), /gehört dir schon/);
  const deck = accounts.buy(session, { id: "sakura" });
  assert.equal(deck.crystals, 1600 - item("B1").price - 1000);
  // Zu wenig Kristalle: nichts wird gebucht.
  assert.throws(() => accounts.buy(session, { id: "nebula" }), /1000 Kristalle/);
  assert.equal(store.data.accounts.kunde.crystals, deck.crystals);
  assert.ok(!store.data.accounts.kunde.unlocked.includes("nebula"));
  // Gekauftes ist sofort auswählbar.
  assert.equal(accounts.select(session, { kind: "avatar", id: "B1" }).selection.avatar, "B1");
});

test("Boxenkauf prüft Preis und Guthaben, bucht nur einmal und lässt die Box ungeöffnet", async () => {
  const { store, accounts } = setup();
  const { boxPrice } = await import("../dist/src/loot.js");
  const { session } = await accounts.register({ name: "Kunde", password: "geheim1" });
  const request = { price: boxPrice, balance: boxPrice * 2 };
  store.change(data => { data.accounts.kunde.crystals = request.balance; });
  assert.throws(() => accounts.buyBox("fremd", request), { status: 401 });
  assert.throws(() => accounts.buyBox(session, request), /Startavatar/);
  accounts.chooseStarter(session, { avatar: "A2" });
  const before = accounts.me(session);
  assert.throws(() => accounts.buyBox(session, { ...request, price: 0 }), /Preis/);
  assert.deepEqual(accounts.me(session), before);
  const first = accounts.buyBox(session, request);
  assert.equal(first.crystals, boxPrice);
  assert.equal(first.boxes, before.boxes + 1);
  assert.deepEqual(first.unlocked, before.unlocked);
  assert.throws(() => accounts.buyBox(session, request), /Guthaben/);
  const second = accounts.buyBox(session, { ...request, balance: boxPrice });
  assert.equal(second.crystals, 0);
  assert.equal(second.boxes, first.boxes + 1);
  assert.throws(() => accounts.buyBox(session, { ...request, balance: 0 }), /Kristalle/);
  assert.deepEqual(accounts.me(session), second);
  const { account } = accounts.openBox(session, () => 0);
  assert.equal(account.boxes, first.boxes);
  assert.equal(account.crystals, 10);
});
