import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sets, avatarId, tableAvatars } from "../dist/src/avatars.js";
import { handle } from "../rooms.mjs";

test("Jeder Avatar hat ein Standbild und beide GIF-Größen", () => {
  for (const set of sets) {
    for (const { id } of set.avatars) {
      assert.equal(avatarId(id), id);
      assert.match(readFileSync(new URL("../avatars/" + id + ".svg", import.meta.url), "utf8"), /<svg /);
      for (const size of [96, 240]) {
        const gif = readFileSync(new URL("../avatars/" + size + "/" + id + ".gif", import.meta.url));
        assert.equal(gif.toString("ascii", 0, 6), "GIF89a");
        assert.equal(gif.readUInt16LE(6), size);
        assert.equal(gif.readUInt16LE(8), size);
        assert.ok(gif.includes("NETSCAPE2.0"));
      }
    }
  }
});

test("Auf dem lokalen Tisch hat jeder Platz einen eigenen Avatar", () => {
  for (const id of ["A1", "A10", "B2", "B10"]) {
    for (const count of [1, 2, 3]) {
      const seats = tableAvatars(id, count);
      assert.equal(seats[0], id);
      assert.equal(new Set(seats).size, count + 1);
      assert.ok(seats.every(value => avatarId(value) === value));
    }
  }
});

// Eingeloggte Spieler mit Startavatar und weiteren freigeschalteten Avataren.
const member = (name, ...unlocked) => ({ name, starter: unlocked[0], unlocked, selection: {} });

test("Der Raum prüft die Avatar-ID und ordnet sie aus jeder Sitzperspektive dem Namen zu", () => {
  const host = handle({ action: "create", avatar: "B2" }, undefined, member("Fuchs", "A4", "B2"));
  const id = host.room.id;
  const guest = handle({ id, action: "join", avatar: "A3" }, undefined, member("Gast", "A3"));
  assert.throws(() => handle({ id, action: "join", name: "Gast 2", avatar: "../test" }), /Ungültiger Avatar/);
  // Gäste ohne Account spielen immer mit dem ersten Waldclub-Avatar.
  const third = handle({ id, action: "join", name: "Gast 2", avatar: "B6a" });
  assert.deepEqual(third.room.avatars, ["B2", "A3", "A1"]);
  handle({ id, action: "start", revision: third.room.revision }, host.token);
  const { board } = handle({ id, action: "state" }, guest.token).room;
  assert.deepEqual(board.players.map(p => [p.name, p.avatar]), [
    ["Gast", "A3"], ["Gast 2", "A1"], ["Fuchs", "B2"],
  ]);
});

test("Ohne Startavatar oder als Gast gibt es keine Avatarwahl", () => {
  assert.throws(() => handle({ action: "create" }, undefined, { name: "Neu", starter: null, unlocked: [], selection: {} }),
    /Startavatar/);
  const host = handle({ action: "create", name: "Gastgeber" });
  assert.throws(() => handle({ action: "avatar", id: host.room.id, avatar: "A2" }, host.token), /Account/);
  assert.deepEqual(handle({ action: "state", id: host.room.id }, host.token).room.avatars, ["A1"]);
});

test("Lobby ändert nur den eigenen Avatar und sperrt ihn bereits bei der Startauswahl", () => {
  const host = handle({ action: "create" }, undefined, member("Gastgeber", "A1", "A10"));
  const { id } = host.room;
  const guest = handle({ action: "join", id }, undefined, member("Gast", "A2", "B6a"));
  const change = { action: "avatar", id, avatar: "B6a" };
  assert.throws(() => handle(change, "fremd"), /erneut/);
  for (const avatar of ["", "A0", "B11", "B1e", "A1a", "C1", "../A1", null, 2, ["A1"]]) {
    assert.throws(() => handle({ ...change, avatar }, guest.token), /Ungültiger Avatar/);
    assert.throws(() => handle({ action: "create", name: "Test", avatar }), /Ungültiger Avatar/);
  }
  assert.throws(() => handle({ ...change, avatar: "B2" }, guest.token), /freigeschaltet/);
  const guestUpdate = handle(change, guest.token).room;
  assert.equal(guestUpdate.revision, guest.room.revision + 1);
  handle({ ...change, avatar: "A10" }, host.token);
  const state = handle({ id, action: "state" }, guest.token).room;
  assert.deepEqual(state.avatars, ["A10", "B6a"]);
  handle({ id, action: "start", revision: state.revision }, host.token);
  assert.throws(() => handle(change, host.token), /Spielbeginn/);
  assert.deepEqual(handle({ id, action: "state" }, guest.token).room.avatars, state.avatars);
});

test("Die Pixel-Arkade behält alle Originale mit ihren gespeicherten IDs", () => {
  const all = sets.flatMap(set => set.avatars);
  assert.equal(new Set(all.map(a => a.id)).size, 60);
  assert.equal(new Set(all.map(a => a.name)).size, 60);
  assert.equal(sets.length, 11);
  for (const set of sets.slice(1)) assert.equal(set.avatars.length, 5);
  const old = ["Spuk", "Glut", "Keimi", "Frostzahn", "Zapp", "Kappe", "Tinti", "Flappi", "Mampf", "Prisma"];
  old.forEach((name, i) => assert.equal(all.find(a => a.id === "B" + (i + 1))?.name, name));
});
