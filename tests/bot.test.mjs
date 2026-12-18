import { createMemory } from "../dist/src/memory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../dist/src/cards.js";
import { chooseMove, chooseOpen } from "../dist/src/bot.js";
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
    players: [
      { hand: cards(...hand), open: [], blind: cards("4D") },
      { hand: [], open: cards("5H","9H","QH"), blind: cards("4H","6H","7H") },
    ], draw: [], pile: [], turn: 0, finished: [], memory: createMemory(),
  };
}

const normal = game => chooseMove(game, "normal");

test("Sieben Karten: sparen. Sechs Karten: blockieren. Nach Aufnahme wieder sparen.", () => {
  const g = setup("AS","4S","7S");
  g.players[1].hand = cards("8D");
  assert.equal(normal(g), 1);
  g.players[1].hand = [];
  assert.equal(normal(g), 0);
  play(g, normal(g));
  play(g, "take");
  assert.equal(normal(g), 0);
});

test("Die 7 blockiert offene hohe Karten einschließlich Ass besser als ein König", () => {
  const g = setup("KS","7S","6S");
  g.players[1].open = cards("AH","KH","9C");
  assert.equal(normal(g), 1);
  g.pile = cards("7C","3H");
  assert.equal(normal(g), 1);
});

test("Keine Kenntnis der Hand, Blindkarten oder des Nachziehstapels", () => {
  const g = setup("9S","7S","5S");
  g.players[1].open = [];
  g.players[1].hand = cards("4C","5C","6C");
  g.draw = cards("AS");
  assert.equal(normal(g), 1);
  g.players[1].hand = cards("AC","KC","QC");
  g.players[1].blind = cards("AH","KH","JH");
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
  g.players[0].hand = cards("AS","8C");
  g.players[0].blind = [];
  assert.equal(normal(g), 1);
  play(g, normal(g));
  play(g, normal(g));
  assert.equal(g.loser, 1);
});

test("Die 10 macht eine zuvor gesperrte 7 spielbar", () => {
  const g = setup("10D","7C","9S");
  g.pile = cards("9D");
  g.players[1].open = cards("AH","KH");
  assert.equal(normal(g), 0);
  play(g, normal(g));
  assert.equal(normal(g), 0);
});

test("Ohne passenden Zug muss auch Normal aufnehmen", () => {
  const g = setup("7S","5S");
  g.pile = cards("AD");
  assert.equal(normal(g), "take");
});

test("Der zweite Bot nutzt seine eigenen Karten und zieht für sich selbst nach", () => {
  const g = setup("9C", "8C", "KC");
  g.players.push({ hand: cards("6S", "4S", "AS"), open: [], blind: [] });
  g.turn = 2;
  g.draw = cards("5C");
  play(g, normal(g));
  assert.equal(g.pile[0].id, "AS"); // Der nächste Platz hat nur noch vier Karten.
  assert.equal(normal(g), "draw");
  play(g, normal(g));
  assert.equal(g.players[2].hand.at(-1).id, "5C");
  assert.equal(g.turn, 0);
});

for (const strategy of ["einfach", "normal"]) {
  test(strategy + " spielt gleiche Werte zusammen, aber verdeckt einzeln", () => {
    const g = setup("6D","6S","6C");
    const move = chooseMove(g, strategy);
    assert.deepEqual(move, [0,1,2]);
    play(g, move);
    assert.equal(g.pile.length, 3);
    play(g, "take");
    g.players[0].blind = cards("8C","8D");
    assert.equal(typeof chooseMove(g, strategy), "number");
  });

  test(strategy + " nimmt ein einzelnes Ass freiwillig, um die 2 zu behalten", () => {
    const g = setup("2D","4S","6C");
    g.pile = cards("AS");
    g.draw = cards("8D");
    g.players[1].hand = cards("9D");
    const move = chooseMove(g, strategy);
    assert.equal(move, "take");
    play(g, move);
    assert.deepEqual(g.players[0].hand, cards("4S","6C","AS","2D"));
    assert.equal(g.turn, 1);
  });
}

test("Alle Bot-Stufen können nach 7 und 3 erneut eine 7 legen", () => {
  for (const level of ["einfach", "normal", "schwer"]) {
    const g = setup("7S", "8C");
    g.pile = cards("7D", "3H");
    assert.equal(chooseMove(g, level), 0);
  }
});

test("Alle Bot-Stufen können eine 8 auf eine 8 legen", () => {
  for (const level of ["einfach", "normal", "schwer"]) {
    const g = setup("8S", "6C");
    g.pile = cards("8D");
    assert.equal(chooseMove(g, level), 0);
  }
});

test("Die Bot-Auswahl verändert die sechs Karten nicht", () => {
  const hand = cards("5C", "10D", "2H", "4S", "3H", "8S");
  const original = [...hand];
  assert.deepEqual(chooseOpen(hand, "einfach"), [0, 1, 2]);
  assert.deepEqual(chooseOpen(hand, "normal"), [1, 2, 4]);
  // Schwer bereitet 8 → 10 vor und behält die flexible 3 auf der Hand.
  assert.deepEqual(chooseOpen(hand, "schwer"), [1, 2, 5]);
  assert.deepEqual(hand, original);
});

test("Normal und Schwer nutzen eine mögliche Bombe vor einer einzelnen hohen Karte", () => {
  for (const level of ["normal", "schwer"]) {
    const g = setup("AS","6C","6D");
    g.pile = cards("6H","6S");
    const move = chooseMove(g, level);
    assert.deepEqual(move, [1,2]);
    assert.equal(play(g, move), "bomb");
    assert.equal(g.turn, 0);
  }
});

test("Bots legen den letzten König mit den offenen Königen zusammen ab (#54)", () => {
  for (const strategy of ["einfach", "normal", "schwer"]) {
    const g = setup("KH");
    g.players[0].open = cards("KS", "KC");
    g.players[0].blind = cards("4C", "5C", "6C");
    g.pile = cards("9D");
    const move = chooseMove(g, strategy);
    play(g, move);
    assert.deepEqual(g.players[0].hand, [], strategy);
    assert.deepEqual(g.players[0].open, [], strategy);
  }
});
