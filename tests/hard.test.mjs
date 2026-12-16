import { missChance } from "../dist/src/hard.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../dist/src/cards.js";
import { chooseMove } from "../dist/src/bot.js";
import { newGame, openPile, placeOpen, play } from "../dist/src/game.js";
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
    players: [
      { hand: cards("9S"), open: [], blind: [] },
      { hand: cards(...hand), open: [], blind: [] },
    ],
    draw: [], pile: [], turn: 1, finished: [], memory: createMemory(),
  };
}

function preparedGame(count = 1) {
  const game = newGame(count);
  placeOpen(game, game.players.map(() => [0, 1, 2]));
  return game;
}

const hard = game => chooseMove(game, "schwer");
const unseen = game => unseenCards(game.memory, { ...game, turn: 1 }).map(c => c.id);

test("Gruppen zählen pro Karte, Wiederholungen ändern nicht die Zahl physischer Karten", () => {
  const g = setup("6S","6H","4D","10H","5C");
  const m = g.memory;
  assert.throws(() => play(g, [0,2]));
  assert.equal(m.plays.size, 0);
  play(g, [0,1]);
  assert.deepEqual(m.plays, new Map([["6S",1],["6H",1]]));
  assert.equal(unseen(g).length, 47);

  play(g, "take"); // Freiwillig trotz passender 9.
  assert.deepEqual(m.knownHands.get(0), new Set(["6S","6H"]));
  assert.equal(unseen(g).length, 47);
  play(g, 0); // 4D
  play(g, 1); // 6S erneut gespielt
  assert.deepEqual(m.knownHands.get(0), new Set(["6H"]));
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
  g.players[0].hand = [];
  g.players[0].blind = cards("5H","3S");
  play(g, 0);
  play(g, 0);
  assert.equal(g.memory.plays.get("5H"), 1);
  assert.deepEqual(g.memory.knownHands.get(0), new Set(["5H","AS"]));
  assert.ok(unseen(g).includes("3S"));
  assert.ok(!unseen(g).includes("5H"));
});

test("Neue Partien haben unabhängige leere Zähler", () => {
  const first = preparedGame();
  play(first, 0);
  const next = preparedGame();
  assert.equal(first.memory.plays.size, 1);
  assert.equal(next.memory.plays.size, 0);
  assert.equal(next.memory.removed.size, 0);
  assert.equal(next.memory.knownHands.size, 0);
  // Drei eigene Handkarten und sechs öffentliche Tischkarten sind bekannt.
  assert.equal(unseen(next).length, 43);
});

test("Schwer liest weder gegnerische Hand noch Blindkarten oder Nachziehstapel", () => {
  const g = preparedGame();
  g.turn = 1;
  const expected = hard(g);
  const guard = list => new Proxy(list, {
    get(target, key) {
      if (key === "length") return target.length;
      assert.fail("Zugriff auf verdeckte Informationen: " + String(key));
    },
  });
  g.players[0].hand = guard(g.players[0].hand);
  g.players[0].blind = guard(g.players[0].blind);
  g.players[1].blind = guard(g.players[1].blind);
  g.draw = guard(g.draw);
  g.players[1].open = guard(g.players[1].open);
  g.players[0].open = guard(g.players[0].open);
  assert.equal(unseen(g).length, 43);
  assert.deepEqual(hard(g), expected);
});

test("Die öffentlich aufgenommene letzte Karte bestimmt die Blockade", () => {
  for (const [taken, block] of [["AH","7"], ["5H","A"]]) {
    const g = setup(taken,"7D","AS");
    g.players[0].hand = [];
    g.players[0].blind = cards("8D");
    play(g, 0);
    play(g, "take");
    play(g, hard(g));
    assert.equal(g.pile.at(-1)?.rank, block);
  }
});

test("Die Restverteilung kippt die Wahl zwischen Ass und 7", () => {
  for (const [unknown, block] of [[["AH","AC"],"7"], [["4D","4S"],"A"]]) {
    const g = setup("AS","7D");
    g.players[0].hand = cards(unknown[0]);
    g.players[1].blind = cards(unknown[1]);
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
  g.players[0].open = cards("2S");
  g.players[0].hand = [];
  play(g, hard(g));
  assert.equal(g.turn, 1);
  play(g, hard(g));
  assert.equal(g.loser, 0);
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
  g.players[0].hand = [];
  g.players[0].open = cards("5C","7C");
  play(g, 0);
  play(g, "take");
  assert.ok(!unseen(g).includes("5C"));
  assert.ok(!unseen(g).includes("7C"));
  assert.deepEqual(g.memory.knownHands.get(0), new Set(["AH"]));
});

test("Vorausschau lässt Karten und Gedächtnis unverändert", () => {
  const g = setup("7H","8S","AH","6D","2H");
  g.players[0].hand = [];
  g.players[0].open = cards("7D","3S","KC");
  const original = structuredClone(g);
  assert.deepEqual(hard(g), hard(g));
  assert.deepEqual(g, original);
});

test("Mehrere Bots merken sich Aufnahmen pro Platz und kennen keine fremden Handkarten", () => {
  const g = preparedGame(3);
  assert.equal(unseenCards(g.memory, g).length, 37);
  // Feste Karten, damit weder eine 8 den nächsten Platz überspringt noch eine 10 abräumt.
  const [a, b] = cards("4H", "5S");
  g.players = [[a], cards("6D"), [b], cards("9C")].map((hand, i) => ({
    hand, open: [], blind: [cards("AS", "AH", "AD", "AC")[i]],
  }));
  g.draw = [];
  play(g, 0);
  play(g, "take");
  play(g, 0);
  play(g, "take");
  assert.deepEqual(g.memory.knownHands.get(1), new Set([a.id]));
  assert.deepEqual(g.memory.knownHands.get(3), new Set([b.id]));
  g.turn = 1;
  play(g, g.players[1].hand.indexOf(a));
  assert.equal(g.memory.knownHands.get(1).size, 0);
  assert.ok(g.memory.knownHands.get(3).has(b.id));
});

test("Schwer überspringt mit zwei Achten nur einen Platz und zieht zuerst zweimal", () => {
  const g = setup("8C","8D","4S");
  g.players.push({hand: [], open: cards("AH"), blind: []});
  g.draw = cards("6D","9H");
  const move = hard(g);
  assert.deepEqual(move, [0,1]);
  play(g, move);
  for (let i = 0; i < 2; i++) {
    assert.equal(g.turn, 1);
    assert.equal(hard(g), "draw");
    play(g, "draw");
  }
  assert.equal(g.turn, 0);
  assert.deepEqual(g.players[1].hand, cards("4S","9H","6D"));
});

test("Eine aufgedeckte Start-Zehn fehlt im unbekannten Bestand", () => {
  const g = setup("6S","4H");
  g.draw = cards("10C");
  openPile(g);
  assert.ok(g.memory.removed.has("10C"));
  assert.ok(!unseen(g).includes("10C"));
  assert.equal(g.pile.length, 0);
});
