import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../dist/src/cards.js";
import { createMemory, position, recordTake } from "../dist/src/memory.js";
import { play, newGame, placeOpen, openPile, legalIndices } from "../dist/src/game.js";
import { chooseMove, chooseOpen } from "../dist/src/bot.js";
import { actions, branch, information } from "../dist/src/search.js";
import { randomFor } from "../dist/src/strategy.js";

const cards = ids => ids ? ids.split(" ").map(id => {
  const c = deck.find(c => c.id === id);
  assert.ok(c);
  return c;
}) : [];
const hard = g => chooseMove(g, "schwer");

function known(pile, ...hands) {
  const memory = createMemory();
  const players = hands.map((ids, i) => {
    const hand = cards(ids);
    recordTake(memory, i, hand);
    return { hand, open: [], blind: [] };
  });
  return { choosing: false, players, draw: [], pile: cards(pile), turn: 0, finished: [], memory };
}

function table(pile, open, enemy) {
  const g = known(pile, "", enemy);
  g.players[0].open = cards(open);
  g.players[0].blind = cards("4D 9S JC");
  return g;
}

test("Achter vor der letzten offenen Zehn garantiert eine freie Blindkarte", () => {
  const g = table("6H", "8S 10D", "9C");
  assert.equal(hard(g), 0);
  play(g, hard(g));
  play(g, hard(g));
  assert.equal(g.turn, 0);
  assert.equal(g.pile.length, 0);
  play(g, hard(g));
  assert.equal(g.players[0].blind.length, 2);
  assert.equal(g.players[0].hand.length, 0);
});

test("Zehn sofort einsetzen, falls die Aufnahme dem Gegner den Sieg schenkt", () => {
  const g = table("AC", "6S 10D", "4C");
  assert.equal(hard(g), 1);
  play(g, hard(g));
  play(g, hard(g));
  assert.equal(hard(g), "take");
});

test("Doppelte Zehn für zwei freie Züge teilen", () => {
  const g = table("AC", "10D 10C 4H", "4C");
  assert.equal(hard(g), 0);
});

test("Freiwillig das Ass nehmen und auf beide möglichen Antworten gewinnen", () => {
  for (const index of [0, 1]) {
    const g = known("AC", "2S 8D", "4H 9H");
    assert.equal(hard(g), "take");
    play(g, "take");
    play(g, index);
    for (let i = 0; i < 8 && g.loser === undefined; i++) play(g, hard(g));
    assert.equal(g.loser, 1);
  }
});

test("Keine gegnerische Bombe vorbereiten, auch wenn ein Paar spielbar ist", () => {
  assert.equal(hard(known("", "4S 7S 7H", "7C 7D 8H")), 0);
  const g = known("9H", "9D 9S 4C", "9C 4H");
  assert.deepEqual(actions(g), [[0, 1], [0], "take"]);
  assert.equal(hard(g), 0);
  play(g, 0);
  play(g, 0);
  assert.equal(play(g, hard(g)), "bomb");
  play(g, hard(g));
  assert.equal(g.loser, 1);
});

test("Kleinste wirksame hohe Karte lockt eine Zehn heraus", () => {
  assert.equal(hard(known("", "JS AS 9D", "10D 6S 9C")), 0);
});

test("Niedrige Vorlage erlaubt vor der letzten Neun eine Sieben oder einen König", () => {
  const g = known("", "4S QD AS", "7C KH", "9H");
  assert.equal(hard(g), 0);
  for (const i of [0, 1]) {
    const next = branch(branch(g, [0]), [i]);
    assert.deepEqual(legalIndices(next), []);
  }
  assert.notEqual(hard(known("", "4S QD AS", "5C", "9H")), 0);
});

test("Am Vierertisch ermöglicht die Vier eine blockierende Acht über den dritten Sitz", () => {
  const g = known("", "4S QD AS", "8D 5C", "4C 5H", "6H");
  assert.equal(hard(g), 0);
  play(g, 0);
  play(g, 0);
  assert.equal(g.turn, 3);
  assert.deepEqual(legalIndices(g), []);
});

test("Startauswahl berücksichtigt die Antwortfähigkeit der verbleibenden Hand", () => {
  const hand = cards("4S 5S 6S 2C 3D 10C");
  const open = chooseOpen(hand, "schwer");
  assert.ok(open.includes(5));
  assert.ok(!open.includes(3) || !open.includes(4));
});

test("Unbekannte Positionen sind austauschbar, auch nach einer Aufnahme", () => {
  const g = newGame(3);
  placeOpen(g, g.players.map(() => [0, 1, 2]));
  openPile(g);
  if (!g.pile.length) g.pile.push(g.draw.pop());
  play(g, "take");
  const known = g.memory.knownHands.get(0);
  const hidden = g.players[0].hand.findIndex(c => !known.has(c.id));
  const copy = structuredClone(g);
  [copy.players[0].hand[hidden], copy.players[1].blind[0], copy.draw[0]] =
    [copy.draw[0], copy.players[0].hand[hidden], copy.players[1].blind[0]];
  assert.deepEqual(hard(g), hard(copy));
  const world = information(g).sample(randomFor("Test"));
  const all = [...world.draw, ...world.pile, ...world.players.flatMap(p => [...p.hand, ...p.open, ...p.blind])];
  assert.equal(new Set(all.map(c => c.id)).size, 52 - g.memory.removed.size);
  assert.equal(all.length, new Set(all.map(c => c.id)).size);
  assert.ok([...known].every(id => world.players[0].hand.some(c => c.id === id)));
});

test("Eine beobachtete Aufnahme ist ein Signal und kein Beweis für fehlende Antworten", () => {
  const g = known("AC", "2S 8D", "4H 9H");
  const start = position(g);
  play(g, "take");
  assert.equal(g.memory.responses.get(0).get("A").takes, 1);
  assert.equal(g.memory.visits.get(start).get("take"), 1);
  assert.ok(g.memory.knownHands.get(0).has("2S"));
});

test("Eine wiederholte Stellung führt nicht zur bekannten Endlosschleife", () => {
  const g = known("", "5S 7S 4S", "4H 9H 6H");
  for (let turn = 0; turn < 60 && g.loser === undefined; turn++) play(g, hard(g));
  assert.notEqual(g.loser, undefined);
});

test("Aus der letzten Blindkarte ist auch bei Sperre kein Wert ablesbar", () => {
  const g = known("AS", "", "7D");
  g.players[0].blind = new Proxy(cards("3S"), {
    get(target, key) {
      if (key === "length") return target.length;
      assert.fail("Verdeckte Karte gelesen");
    },
  });
  assert.ok([0, "take"].includes(hard(g)));
});

test("Wer nur noch verdeckte Werte zählt, bekommt unabhängig von deren Lage denselben Zug", () => {
  const g = known("", "AS 7D", "");
  g.players[0].blind = cards("4H");
  g.players[1].blind = cards("4S");
  const live = new Set(["AS", "7D", "4H", "4S"]);
  g.memory.removed = new Set(deck.filter(c => !live.has(c.id)).map(c => c.id));
  const move = hard(g);
  assert.equal(move, 0);
  [g.players[0].blind, g.players[1].blind] = [g.players[1].blind, g.players[0].blind];
  assert.equal(hard(g), move);
});

test("Gleiche Ausgangslage für die Vorausschau und das echte Spiel nach zwei Achten", () => {
  const g = known("4D", "8S 8D 5C", "7D", "9S", "JD");
  g.draw = cards("AC AD");
  const expected = branch(g, [0, 1]);
  play(g, [0, 1]);
  while (g.pendingDraw) play(g, "draw");
  assert.deepEqual(expected.players, g.players);
  assert.deepEqual(expected.pile, g.pile);
  assert.equal(expected.turn, 3);
  assert.equal(g.turn, expected.turn);
});

test("Bots und Vorausschau nehmen bei blockierten Damen auch die offene Reihe auf", () => {
  for (const level of ["einfach", "normal", "schwer"]) {
    const g = table("KC", "QD QC", "7D");
    const next = branch(g, "take");
    assert.equal(chooseMove(g, level), "take");
    play(g, "take");
    assert.deepEqual(next.players, g.players);
    assert.deepEqual(g.players[0].hand, cards("QD QC KC"));
    assert.deepEqual(g.players[0].open, []);
    assert.deepEqual(g.players[0].blind, cards("4D 9S JC"));
  }
});
