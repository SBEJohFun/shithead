import { missChance } from "../dist/src/hard.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../dist/src/cards.js";
import { chooseMove } from "../dist/src/bot.js";
import { newGame, play } from "../dist/src/game.js";
import { createMemory, unseenCards } from "../dist/src/memory.js";

function cards(...ids) {
  return ids.map(id => {
    const card = deck.find(c => c.id === id);
    assert.ok(card, id);
    return card;
  });
}

function setup(...hand) {
  return {
    bot: { hand: cards(...hand), open: [], blind: [] },
    human: { hand: cards("9S"), open: [], blind: [] },
    draw: [], pile: [], turn: "bot", memory: createMemory(),
  };
}

const hard = game => chooseMove(game, "schwer");
const unseen = game => unseenCards(game.memory, game).map(c => c.id);

test("Gruppen zählen pro Karte, Wiederholungen ändern nicht die Zahl physischer Karten", () => {
  const g = setup("6S","6H","4D","10H","5C");
  const m = g.memory;
  assert.throws(() => play(g, [0,2]));
  assert.equal(m.plays.size, 0);
  play(g, [0,1]);
  assert.deepEqual(m.plays, new Map([["6S",1],["6H",1]]));
  assert.equal(unseen(g).length, 47);

  play(g, "take"); // Freiwillig trotz passender 9.
  assert.deepEqual(m.knownHuman, new Set(["6S","6H"]));
  assert.equal(unseen(g).length, 47);
  play(g, 0); // 4D
  play(g, 1); // 6S erneut gespielt
  assert.deepEqual(m.knownHuman, new Set(["6H"]));
  assert.equal(m.plays.get("6S"), 2);
  assert.equal(m.plays.get("6H"), 1);

  play(g, 0); // 10H räumt 4D, 6S und sich selbst ab.
  assert.deepEqual(m.removed, new Set(["4D","6S","10H"]));
  assert.equal(m.plays.get("10H"), 1);
  assert.equal(unseen(g).length, 47);
  assert.ok(unseen(g).includes("9S"));
});

test("Fehlgeschlagener Blindzug verrät Karte und aufgenommene Ablage", () => {
  const g = setup("AS","QC");
  g.human.hand = [];
  g.human.blind = cards("5H","3S");
  play(g, 0);
  play(g, 0);
  assert.equal(g.memory.plays.get("5H"), 1);
  assert.deepEqual(g.memory.knownHuman, new Set(["5H","AS"]));
  assert.ok(unseen(g).includes("3S"));
  assert.ok(!unseen(g).includes("5H"));
});

test("Neue Partien haben unabhängige leere Zähler", () => {
  const first = newGame();
  play(first, 0);
  const next = newGame();
  assert.equal(first.memory.plays.size, 1);
  assert.equal(next.memory.plays.size, 0);
  assert.equal(next.memory.removed.size, 0);
  assert.equal(next.memory.knownHuman.size, 0);
  // Nur die drei eigenen Handkarten sind beim Start sichtbar.
  assert.equal(unseen(next).length, 49);
});

test("Schwer liest weder gegnerische Hand noch Blindkarten oder Nachziehstapel", () => {
  const g = newGame();
  g.turn = "bot";
  const expected = hard(g);
  const guard = list => new Proxy(list, {
    get(target, key) {
      if (key === "length") return target.length;
      assert.fail("Zugriff auf verdeckte Informationen: " + String(key));
    },
  });
  g.human.hand = guard(g.human.hand);
  g.human.blind = guard(g.human.blind);
  g.bot.blind = guard(g.bot.blind);
  g.draw = guard(g.draw);
  g.bot.open = guard(g.bot.open);
  g.human.open = guard(g.human.open);
  assert.equal(unseen(g).length, 49);
  assert.deepEqual(hard(g), expected);
});

test("Die öffentlich aufgenommene letzte Karte bestimmt die Blockade", () => {
  for (const [taken, block] of [["AH","7"], ["5H","A"]]) {
    const g = setup(taken,"7D","AS");
    g.human.hand = [];
    g.human.blind = cards("8D");
    play(g, 0);
    play(g, "take");
    play(g, hard(g));
    assert.equal(g.pile.at(-1)?.rank, block);
  }
});

test("Die Restverteilung kippt die Wahl zwischen Ass und 7", () => {
  for (const [unknown, block] of [[["AH","AC"],"7"], [["4D","4S"],"A"]]) {
    const g = setup("AS","7D");
    g.human.hand = cards(unknown[0]);
    g.bot.blind = cards(unknown[1]);
    // Zwei unbekannte Karten, freie Ablage, alle übrigen Karten abgeräumt.
    const live = new Set(["AS","7D",...unknown]);
    g.memory.removed = new Set(deck.filter(c => !live.has(c.id)).map(c => c.id));
    assert.deepEqual(new Set(unseen(g)), new Set(unknown));
    play(g, hard(g));
    assert.equal(g.pile.at(-1)?.rank, block);
  }
});

test("Schwer gewinnt mit der 10 und anschließendem Paar ohne Gegenchance", () => {
  const g = setup("6C","10D","6H");
  g.human.open = cards("2S");
  g.human.hand = [];
  play(g, hard(g));
  assert.equal(g.turn, "bot");
  play(g, hard(g));
  assert.equal(g.winner, "bot");
});

test("Ziehen ohne Zurücklegen berücksichtigt mehrere unbekannte Karten", () => {
  // 3 von 5 Karten sind unpassend. Zwei Fehlschläge haben die Chance 3/5 · 2/4.
  assert.equal(missChance(5, 2, 2), 0.3);
  assert.equal(missChance(5, 2, 4), 0);
  assert.equal(missChance(0, 0, 0), 1);
  assert.equal(missChance(4, 0, 4), 1);
});

test("Aufnahme verdeckt bereits bekannte offene Karten nicht für das Gedächtnis", () => {
  const g = setup("AH","4C");
  g.human.hand = [];
  g.human.open = cards("5C","7C");
  play(g, 0);
  play(g, "take");
  assert.ok(!unseen(g).includes("5C"));
  assert.ok(!unseen(g).includes("7C"));
  assert.deepEqual(g.memory.knownHuman, new Set(["AH"]));
});

test("Vorausschau lässt Karten und Gedächtnis unverändert", () => {
  const g = setup("7H","8S","AH","6D","2H");
  g.human.hand = [];
  g.human.open = cards("7D","3S","KC");
  const original = structuredClone(g);
  assert.deepEqual(hard(g), hard(g));
  assert.deepEqual(g, original);
});
