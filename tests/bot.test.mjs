import { createMemory } from "../dist/src/memory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../dist/src/cards.js";
import { chooseMove } from "../dist/src/bot.js";
import { play } from "../dist/src/game.js";

function cards(...ids) {
  return ids.map(id => {
    const card = deck.find(c => c.id === id);
    assert.ok(card);
    return card;
  });
}

function setup(...hand) {
  return {
    bot: { hand: cards(...hand), open: [], blind: cards("4D") },
    human: { hand: [], open: cards("5H","9H","QH"), blind: cards("4H","6H","7H") },
    draw: [], pile: [], turn: "bot", memory: createMemory(),
  };
}

const normal = game => chooseMove(game, "normal");

test("Sieben Karten: sparen. Sechs Karten: blockieren. Nach Aufnahme wieder sparen.", () => {
  const g = setup("AS","4S","7S");
  g.human.hand = cards("8D");
  assert.equal(normal(g), 1);
  g.human.hand = [];
  assert.equal(normal(g), 0);
  play(g, normal(g));
  play(g, "take");
  assert.equal(normal(g), 0);
});

test("Die 7 blockiert offene hohe Karten einschließlich Ass besser als ein König", () => {
  const g = setup("KS","7S","6S");
  g.human.open = cards("AH","KH","9C");
  assert.equal(normal(g), 1);
  g.pile = cards("7C","3H");
  assert.equal(normal(g), 2);
});

test("Keine Kenntnis der Hand, Blindkarten oder des Nachziehstapels", () => {
  const g = setup("9S","7S","5S");
  g.human.open = [];
  g.human.hand = cards("4C","5C","6C");
  g.draw = cards("AS");
  assert.equal(normal(g), 1);
  g.human.hand = cards("AC","KC","QC");
  g.human.blind = cards("AH","KH","JH");
  g.draw = cards("4C");
  assert.equal(normal(g), 1);
});

test("Eine 3 hält ein Ass wirksam, die 2 würde den Wert freigeben", () => {
  const g = setup("2S","3S");
  g.pile = cards("AH","3D");
  assert.equal(normal(g), 1);
});

test("Keine 8 ohne Anschluss, mit sicherem Sieg zuerst den Extrazug nutzen", () => {
  const g = setup("8C","4C");
  assert.equal(normal(g), 1);
  g.bot.hand = cards("AS","8C");
  g.bot.blind = [];
  assert.equal(normal(g), 1);
  play(g, normal(g));
  play(g, normal(g));
  assert.equal(g.winner, "bot");
});

test("Die 10 macht eine zuvor gesperrte 7 spielbar", () => {
  const g = setup("10D","7C","9S");
  g.pile = cards("9D");
  g.human.open = cards("AH","KH");
  assert.equal(normal(g), 0);
  play(g, normal(g));
  assert.equal(normal(g), 0);
});

test("Ohne passenden Zug muss auch Normal aufnehmen", () => {
  const g = setup("7S","5S");
  g.pile = cards("AD");
  assert.equal(normal(g), "take");
});

for (const strategy of ["einfach", "normal"]) {
  test(strategy + " spielt gleiche Werte zusammen, aber verdeckt einzeln", () => {
    const g = setup("6D","6S","6C");
    const move = chooseMove(g, strategy);
    assert.deepEqual(move, [0,1,2]);
    play(g, move);
    assert.equal(g.pile.length, 3);
    play(g, "take");
    g.bot.blind = cards("8C","8D");
    assert.equal(typeof chooseMove(g, strategy), "number");
  });

  test(strategy + " nimmt ein einzelnes Ass freiwillig, um die 2 zu behalten", () => {
    const g = setup("2D","4S","6C");
    g.pile = cards("AS");
    g.draw = cards("8D");
    g.human.hand = cards("9D");
    const move = chooseMove(g, strategy);
    assert.equal(move, "take");
    play(g, move);
    assert.deepEqual(g.bot.hand, cards("2D","4S","6C","AS"));
    assert.equal(g.turn, "human");
  });
}
