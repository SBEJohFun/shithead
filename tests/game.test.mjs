import { createMemory } from "../dist/src/memory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck, ranks } from "../dist/src/cards.js";
import { effectiveRank, canPlay } from "../dist/src/rules.js";
import { newGame, play, legalIndices } from "../dist/src/game.js";

const cards = (...ids) => ids.map(id => {
  const card = deck.find(c => c.id === id);
  assert.ok(card);
  return card;
});
const player = (...ids) => ({ hand: cards(...ids), open: [], blind: [] });
const setup = (...ids) => ({
  human: player(...ids), bot: player("4H", "5H"), pile: [], draw: [], turn: "human", memory: createMemory(),
});

test("52 eindeutige Karten, je 3 pro Bereich, 34 zum Ziehen", () => {
  const { human, bot, draw } = newGame();
  const zones = [...Object.values(human), ...Object.values(bot)];
  assert.ok(zones.every(z => z.length === 3));
  assert.equal(draw.length, 34);
  assert.equal(new Set([...zones.flat(), ...draw]).size, 52);
});

test("Sonderkarten, strenge Grenzen und normale Gleichstände", () => {
  for (const on of [undefined, ...ranks]) {
    for (const rank of ["2", "3", "10"]) assert.ok(canPlay(rank, on));
    assert.equal(canPlay("7", on), !on || ["2","3","4","5","6"].includes(on));
    assert.equal(canPlay("8", on), !on || ["2","3","4","5","6"].includes(on));
  }
  assert.ok(canPlay("9", "9"));
  assert.ok(!canPlay("Q", "K"));
  assert.ok(canPlay("A", "K"));
  assert.equal(effectiveRank(cards("3S","3D")), undefined);
});

test("7 bleibt durch mehrere Dreien wirksam, ungültige Züge ändern nichts", () => {
  const g = setup("3D","6C","9C");
  g.pile = cards("7S");
  g.bot = player("3H","KC");
  play(g, 0);
  play(g, 0);
  assert.equal(effectiveRank(g.pile), "7");
  assert.deepEqual(legalIndices(g), [0]);
  const before = structuredClone(g);
  assert.throws(() => play(g, 1));
  assert.throws(() => play(g, [0, 1]));
  assert.deepEqual(g, before);
});

test("8 überspringt genau einmal, nach 3 gilt weiterhin über 8", () => {
  const g = setup("8C","3S","5S");
  g.bot = player("8D","9H","4S");
  play(g, 0);
  assert.equal(g.turn, "human");
  play(g, 0);
  assert.equal(g.turn, "bot");
  assert.deepEqual(legalIndices(g), [1]);
});

test("2 hebt auch nach 7 die Beschränkung auf, ohne die Ablage zu entfernen", () => {
  const g = setup("2S","AS");
  g.pile = cards("7H","3H");
  play(g, 0);
  assert.equal(g.pile.length, 3);
  assert.deepEqual(legalIndices(g), [0,1]);
});

test("10 räumt ab und zieht vor dem Extrazug nach", () => {
  const g = setup("10D","7C","9D");
  g.pile = cards("AH");
  g.draw = cards("4S","8D");
  play(g, 0);
  assert.deepEqual(g.pile, []);
  assert.equal(g.turn, "human");
  assert.deepEqual(g.human.hand, cards("7C","9D","8D"));
  play(g, 2);
  assert.equal(g.turn, "human");
  assert.equal(g.draw.length, 0);
});

test("Aufnehmen, offene und blinde Karten, Sieg mit letzter 10", () => {
  const g = setup();
  g.pile = cards("AS");
  g.human.open = cards("5S");
  g.human.blind = cards("4S");
  play(g, "take");
  assert.equal(g.human.hand.length, 1);
  play(g, 0); // Bot 4
  play(g, 0); // Ass
  play(g, "take");
  play(g, 0); // offene 5
  play(g, 0); // Bot 5
  play(g, 0); // verdeckte 4 passt nicht
  assert.deepEqual(g.human.hand, cards("5S","5H","4S"));
  const last = setup("10S");
  play(last, 0);
  assert.equal(last.winner, "human");
  assert.throws(() => play(last, 0));
});

test("Zwei Sechsen gemeinsam ablegen und erst danach auf drei nachziehen", () => {
  const g = setup("6S","4S","6H");
  g.draw = cards("8D","2C","AH");
  play(g, [2,0]);
  assert.deepEqual(g.pile, cards("6H","6S"));
  assert.deepEqual(g.human.hand, cards("4S","AH","2C"));
  assert.equal(g.turn, "bot");
});

test("Gemischte, doppelte, leere und verdeckte Mehrfachauswahl bleibt ohne Folgen", () => {
  const g = setup("6S","4S","6H");
  const before = structuredClone(g);
  for (const move of [[], [0,0], [1,2], [0,3], "take"]) {
    assert.throws(() => play(g, move));
    assert.deepEqual(g, before);
  }
  g.human.blind = cards("5S","5H");
  g.human.hand = [];
  assert.throws(() => play(g, [0,1]));
  assert.equal(g.human.blind.length, 2);
});

test("Freiwillig aufnehmen trotz passender Karte wechselt den Zug", () => {
  const g = setup("6S");
  g.pile = cards("4S","5S");
  assert.deepEqual(legalIndices(g), [0]);
  play(g, "take");
  assert.deepEqual(g.human.hand, cards("6S","4S","5S"));
  assert.deepEqual(g.pile, []);
  assert.equal(g.turn, "bot");
});

test("Gleiche offene Karten können gemeinsam die Partie beenden", () => {
  const g = setup();
  g.human.open = cards("7H","7S");
  g.pile = cards("6D");
  play(g, [0,1]);
  assert.equal(g.winner, "human");
  assert.equal(g.pile.length, 3);
});

test("Zwei Zehnen räumen gemeinsam ab und geben einen Extrazug", () => {
  const g = setup("10D","10C","4S");
  g.pile = cards("AH");
  g.draw = cards("7D","9H");
  play(g, [0,1]);
  assert.equal(g.pile.length, 0);
  assert.equal(g.human.hand.length, 3);
  assert.equal(g.turn, "human");
  play(g, 0);
  assert.equal(g.turn, "bot");
});
