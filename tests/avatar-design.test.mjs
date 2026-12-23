import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sets, avatarLook, starSprite, starSprites } from "../dist/src/avatars.js";
import { seatLevelsFor } from "../dist/src/board.js";

test("Alle Avatare haben ein passendes Sternmotiv", () => {
  for (const group of sets) {
    for (const { id } of group.avatars) {
      if (group.title !== "Crystal") assert.equal(starSprite(id), group.title);
      else assert.match(starSprite(id), /^Crystal-I{1,2}$/);
    }
  }
  assert.equal(starSprite("B10"), "Crystal-II");
  assert.equal(starSprite("B10b"), "Crystal-I");
});

test("Für jedes Motiv gibt es drei GIF-Größen und ein Standbild", () => {
  for (const name of starSprites) {
    for (const size of [32, 48, 96, "still"]) {
      const file = readFileSync(new URL(`../avatars/stars/${size}/${name}.gif`, import.meta.url));
      assert.equal(file.toString("ascii", 0, 6), "GIF89a");
      const width = size === "still" ? 96 : size;
      assert.equal(file.readUInt16LE(6), width);
      assert.equal(file.readUInt16LE(8), width * 7 / 8);
      assert.equal(file.at(-1), 0x3b);
    }
  }
});

test("Original, höchste Stufe und Gast bleiben getrennt", () => {
  const account = { stars: { B8: 3, B1: 2 }, looks: { B8: 0 } };
  assert.equal(avatarLook(account, "B8"), 0);
  assert.equal(avatarLook(account, "B1"), 2);
  assert.equal(avatarLook(null, "B1"), 0);
});

test("Online folgen Sternstufen der Tischreihenfolge, auch bei gleichen Avataren", () => {
  const room = { names: ["A", "B", "C", "D"], seat: 2, avatars: ["A1", "A1", "A1", "A1"] };
  assert.deepEqual(seatLevelsFor({ ...room, stars: [2, 0, 3, 1] }), [3, 1, 2, 0]);
  assert.deepEqual(seatLevelsFor(room), [0, 0, 0, 0]);
});

test("Jedes Sternmotiv hat eine eigene Feier und Aura", async () => {
  const { themes } = await import("../dist/src/celebrate.js");
  for (const name of starSprites) {
    assert.ok(themes[name], name);
    assert.ok(themes[name].colors.length >= 3, name);
  }
});

test("Alle 60 Figuren haben drei Entwicklungen als SVG und in beiden GIF-Größen", () => {
  const avatars = sets.flatMap(group => group.avatars);
  assert.equal(avatars.length, 60);
  for (const { id } of avatars) {
    const designs = new Set();
    for (const level of [1, 2, 3]) {
      const name = id + "-" + level;
      const svg = readFileSync(new URL("../avatars/" + name + ".svg", import.meta.url), "utf8");
      assert.match(svg, /<svg /, name);
      designs.add(svg);
      for (const size of [96, 240]) {
        const gif = readFileSync(new URL(`../avatars/${size}/${name}.gif`, import.meta.url));
        assert.equal(gif.toString("ascii", 0, 6), "GIF89a", name);
        assert.equal(gif.readUInt16LE(6), size, name);
        assert.equal(gif.readUInt16LE(8), size, name);
        assert.equal(gif.at(-1), 0x3b, name);
        assert.ok(gif.includes("NETSCAPE2.0"), name);
        // GIF graphic control extensions carry the timing of each frame.
        const control = Buffer.from([0x21, 0xf9, 0x04]);
        assert.ok(gif.indexOf(control) >= 0 && gif.lastIndexOf(control) > gif.indexOf(control), name);
        if (size === 240) assert.ok(gif.length < 150000, name);
      }
    }
    assert.equal(designs.size, 3, id);
  }
});
