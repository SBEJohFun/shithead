import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sets, avatarId, tableAvatars } from "../dist/src/avatars.js";
import { handle } from "../rooms.mjs";

test("Jeder Avatar hat ein Standbild und beide GIF-Größen", () => {
  for (const set of sets) {
    for (const [i] of set.names.entries()) {
      const id = set.prefix + (i + 1);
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

test("Der Raum prüft die Avatar-ID und ordnet sie aus jeder Sitzperspektive dem Namen zu", () => {
  const host = handle({ action: "create", name: "Fuchs", avatar: "B2" });
  const id = host.room.id;
  const guest = handle({ id, action: "join", name: "Gast", avatar: "A3" });
  const third = handle({ id, action: "join", name: "Gast 2", avatar: "../test" });
  assert.deepEqual(third.room.avatars, ["B2", "A3", "A1"]);
  handle({ id, action: "start", revision: third.room.revision }, host.token);
  const { board } = handle({ id, action: "state" }, guest.token).room;
  assert.deepEqual(board.players.map(p => [p.name, p.avatar]), [
    ["Gast", "A3"], ["Gast 2", "A1"], ["Fuchs", "B2"],
  ]);
});
