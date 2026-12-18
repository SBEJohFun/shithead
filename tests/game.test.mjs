import { board, revealOrder } from "../dist/src/board.js";
import { createMemory } from "../dist/src/memory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { deck, ranks } from "../dist/src/cards.js";
import { effectiveRank, canPlay } from "../dist/src/rules.js";
import { newGame, openPile, placeOpen, play, legalIndices, openExtras } from "../dist/src/game.js";

const cards = (...ids) => ids.map(id => {
  const card = deck.find(c => c.id === id);
  assert.ok(card);
  return card;
});
const player = (...ids) => ({ hand: cards(...ids), open: [], blind: [] });
const setup = (...ids) => ({
  players: [player(...ids), player("4H", "5H")], pile: [], draw: [], turn: 0, finished: [], memory: createMemory(),
});

test("52 eindeutige Karten, je 3 pro Bereich, 34 zum Ziehen", () => {
  const game = newGame();
  placeOpen(game, [[0, 1, 2], [3, 4, 5]]);
  const { players: [human, bot], draw } = game;
  const zones = [...Object.values(human), ...Object.values(bot)];
  assert.ok(zones.every(z => z.length === 3));
  assert.equal(draw.length, 34);
  assert.equal(new Set([...zones.flat(), ...draw]).size, 52);
});

test("Sonderkarten, strenge Grenzen und normale Gleichstände", () => {
  for (const on of [undefined, ...ranks]) {
    for (const rank of ["2", "3", "10"]) assert.ok(canPlay(rank, on));
    assert.equal(canPlay("7", on), !on || ["2","3","4","5","6","7"].includes(on));
    assert.equal(canPlay("8", on), !on || ["2","3","4","5","6","8"].includes(on));
  }
  assert.ok(canPlay("9", "9"));
  assert.ok(!canPlay("Q", "K"));
  assert.ok(canPlay("A", "K"));
  assert.equal(effectiveRank(cards("3S","3D")), undefined);
});

test("7 bleibt durch mehrere Dreien wirksam, ungültige Züge ändern nichts", () => {
  const g = setup("3D","6C","9C");
  g.pile = cards("7S");
  g.players[1] = player("3H","KC");
  play(g, 0);
  play(g, 0);
  assert.equal(effectiveRank(g.pile), "7");
  assert.deepEqual(legalIndices(g), [0]);
  const before = structuredClone(g);
  assert.throws(() => play(g, 1), /Kreuz 9 passt nicht.*Unter der 3 gilt höchstens 7/);
  assert.throws(() => play(g, [0,1]));
  assert.deepEqual(g, before);
});

test("8 überspringt genau einmal, nach 3 gilt weiterhin ab 8", () => {
  const g = setup("8C","3S","5S");
  g.players[1] = player("8D","9H","4S");
  play(g, 0);
  assert.equal(g.turn, 0);
  play(g, 0);
  assert.equal(g.turn, 1);
  assert.deepEqual(legalIndices(g), [0,1]);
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
  assert.equal(g.turn, 0);
  assert.throws(() => play(g, 1));
  play(g, "draw");
  assert.deepEqual(g.players[0].hand, cards("7C","9D","8D"));
  play(g, 2);
  play(g, "draw");
  assert.equal(g.turn, 0);
  assert.equal(g.draw.length, 0);
});

test("Aufnehmen, offene und blinde Karten, Sieg mit letzter 10", () => {
  const g = setup();
  g.pile = cards("AS");
  g.players[0].open = cards("5S");
  g.players[0].blind = cards("4S");
  play(g, "take");
  assert.deepEqual(g.players[0].hand, cards("5S","AS"));
  assert.deepEqual(g.players[0].open, []);
  play(g, 0); // Bot 4
  play(g, 1); // Ass
  play(g, "take");
  play(g, 0); // aufgenommene 5
  play(g, 1); // Bot 5 (Hand jetzt 4H, 5H, AS)
  play(g, 0); // verdeckte 4 passt nicht
  assert.deepEqual(g.players[0].hand, cards("4S","5S","5H"));
  const last = setup("10S");
  play(last, 0);
  assert.equal(last.loser, 1);
  assert.throws(() => play(last, 0));
});

test("Ein bis drei Bots teilen sich ein Deck. Die Startkarte löst keinen Zug aus.", () => {
  for (const count of [1, 2, 3]) {
    const g = newGame(count);
    placeOpen(g, g.players.map(() => [0, 1, 2]));
    const first = openPile(g);
    assert.equal(g.turn, 0);
    assert.equal(g.players.length, count + 1);
    assert.equal(g.draw.length, 51 - 9 * (count + 1));
    assert.deepEqual(g.pile, first.rank === "10" ? [] : [first]);
    assert.equal(new Set([first, ...g.draw, ...g.players.flatMap(p => Object.values(p).flat())]).size, 52);
    assert.throws(() => play(g, "draw"));
  }
  for (const count of [0, 1.5, 4]) assert.throws(() => newGame(count));
});

test("Eine 8 überspringt nur den nächsten aktiven Platz. Wer fertig ist, scheidet aus.", () => {
  const g = setup("8C", "KD");
  g.players.push(player("10S"), player("AH"));
  play(g, 0);
  assert.equal(g.turn, 2);
  play(g, 0);
  assert.equal(g.turn, 3);
  play(g, 0);
  assert.equal(g.turn, 0);
  play(g, "take");
  play(g, 0);
  assert.equal(g.turn, 0);
  play(g, 0);
  play(g, "take");
  play(g, 0);
  assert.equal(g.loser, 1);
  assert.deepEqual(g.finished, [2, 3, 0]);
});

test("Ein Zug endet erst nach dem Nachziehen und eine 3 wiederholt keine 8", () => {
  const g = setup("3S","4D","6H");
  g.pile = cards("8D");
  g.draw = cards("AS");
  play(g, 0);
  assert.equal(g.turn, 0);
  assert.deepEqual(legalIndices(g), []);
  assert.throws(() => play(g, "take"));
  play(g, "draw");
  assert.equal(g.turn, 1);
  assert.equal(g.players[0].hand.at(-1).id, "AS");
  assert.throws(() => play(g, "draw"));
});

test("Zwei Sechsen gemeinsam ablegen und erst danach auf drei nachziehen", () => {
  const g = setup("6S","4S","6H");
  g.draw = cards("8D","2C","AH");
  play(g, [2,0]);
  play(g, "draw");
  play(g, "draw");
  assert.deepEqual(g.pile, cards("6H","6S"));
  assert.deepEqual(g.players[0].hand, cards("4S","AH","2C"));
  assert.equal(g.turn, 1);
});

test("Gemischte, doppelte, leere und verdeckte Mehrfachauswahl bleibt ohne Folgen", () => {
  const g = setup("6S","4S","6H");
  const before = structuredClone(g);
  for (const move of [[], [0,0], [1,2], [0,3], "take"]) {
    assert.throws(() => play(g, move));
    assert.deepEqual(g, before);
  }
  g.players[0].blind = cards("5S","5H");
  g.players[0].hand = [];
  assert.throws(() => play(g, [0,1]));
  assert.equal(g.players[0].blind.length, 2);
});

test("Nach dem Aufnehmen ist die Hand von schwach nach stark sortiert (#46)", () => {
  const g = setup("KS", "4C", "10D", "7H");
  g.pile = cards("2C", "AH", "3S", "9D", "QH", "5S", "7D");
  play(g, "take");
  assert.deepEqual(g.players[0].hand.map(c => c.rank),
    ["4", "5", "7", "7", "9", "Q", "K", "A", "2", "3", "10"]);
});

test("Freiwillig aufnehmen trotz passender Karte wechselt den Zug", () => {
  const g = setup("6S");
  g.pile = cards("4S","5S");
  assert.deepEqual(legalIndices(g), [0]);
  play(g, "take");
  assert.deepEqual(g.players[0].hand, cards("4S","5S","6S"));
  assert.deepEqual(g.pile, []);
  assert.equal(g.turn, 1);
});

test("Gleiche offene Karten können gemeinsam die Partie beenden", () => {
  const g = setup();
  g.players[0].open = cards("7H","7S");
  g.pile = cards("6D");
  play(g, [0,1]);
  assert.equal(g.loser, 1);
  assert.equal(g.pile.length, 3);
});

test("Zwei Zehnen räumen gemeinsam ab und geben einen Extrazug", () => {
  const g = setup("10D","10C","4S");
  g.pile = cards("AH");
  g.draw = cards("7D","9H");
  play(g, [0,1]);
  play(g, "draw");
  play(g, "draw");
  assert.equal(g.pile.length, 0);
  assert.equal(g.players[0].hand.length, 3);
  assert.equal(g.turn, 0);
  play(g, 0);
  assert.equal(g.turn, 1);
});

test("7 auf 7 ist direkt und nach einer oder mehreren Dreien erlaubt", () => {
  for (const threes of [[], ["3S"], ["3S", "3H"]]) {
    const g = setup("7H", "8S", "9C");
    g.pile = cards("7D", ...threes);
    assert.deepEqual(legalIndices(g), [0]);
    play(g, 0);
    assert.equal(g.pile.at(-1).id, "7H");
    assert.equal(effectiveRank(g.pile), "7");
    assert.equal(g.turn, 1);
  }
});

test("Nachgezogene 8 ist im Extrazug spielbar und lässt erneut aussetzen", () => {
  const g = setup("8C", "4S", "6H");
  g.draw = cards("9D", "8D");
  play(g, 0);
  assert.deepEqual(g.pendingDraw, { rank: "8", skips: 1 });
  play(g, "draw");
  assert.equal(g.turn, 0);
  assert.deepEqual(legalIndices(g), [2]);
  play(g, 2);
  assert.deepEqual(g.pile, cards("8C", "8D"));
  play(g, "draw");
  assert.equal(g.turn, 0);
  assert.deepEqual(g.players[0].hand, cards("4S", "6H", "9D"));
});

test("Aus sechs Karten genau drei frei wählen, ohne Blindkarten oder Stapel zu verändern", () => {
  for (const n of [1, 2, 3]) {
    const g = newGame(n);
    const before = structuredClone(g);
    assert.deepEqual(legalIndices(g), []);
    assert.throws(() => openPile(g));
    assert.throws(() => play(g, 0));
    assert.throws(() => play(g, "take"));
    assert.throws(() => placeOpen(g, []));
    for (const invalid of [[0,1], [1,1,2], [-1,0,1], [0,1,6], [0,1,2,3], [0,1,2.5]]) {
      const bad = g.players.map(() => [0, 1, 2]);
      bad[n] = invalid;
      assert.throws(() => placeOpen(g, bad));
      assert.deepEqual(g, before);
    }
    const picks = g.players.map(() => [5, 0, 3]);
    placeOpen(g, picks);
    assert.throws(() => placeOpen(g, picks));
    assert.deepEqual(g.draw, before.draw);
    assert.equal(g.memory.seenOpen.size, 3 * (n + 1));
    g.players.forEach((player, i) => {
      const { hand, blind, open } = before.players[i];
      assert.deepEqual([hand.length, blind.length, open.length], [6, 3, 0]);
      assert.deepEqual(player.open, [hand[5], hand[0], hand[3]]);
      assert.deepEqual(player.hand, [hand[1], hand[2], hand[4]]);
      assert.deepEqual(player.blind, blind);
    });
  }
});

test("Bombe mit vier Sechsen in einem Zug, 1+3, 2+2, 3+1 oder vier einzelnen Zügen", () => {
  for (const sizes of [[4], [1,3], [2,2], [3,1], [1,1,1,1]]) {
    const g = setup();
    g.pile = cards("4D");
    const sixes = cards("6C","6S","6H","6D");
    g.players = sizes.map((n, i) => ({ hand: [...sixes.splice(0,n), ...cards(["5C","5S","5H","5D"][i])], open: [], blind: [] }));
    if (sizes.length === 1) g.players.push(player("9S"));
    for (const [seat, n] of sizes.entries()) {
      assert.equal(g.turn, seat);
      const result = play(g, Array.from({length: n}, (_, i) => i));
      if (seat < sizes.length - 1) assert.ok(g.pile.length > 0);
      else assert.equal(result, "bomb");
    }
    assert.equal(g.turn, sizes.length - 1);
    assert.deepEqual(g.pile, []);
    assert.deepEqual(g.memory.removed, new Set(["4D","6C","6S","6H","6D"]));
    assert.deepEqual(legalIndices(g), [0]);
  }
});

test("Eine durchsichtige 3 trennt zwei Paare desselben Werts", () => {
  const g = setup("6D","6H","9C");
  g.pile = cards("6S","6C","3H");
  play(g, [0,1]);
  assert.equal(g.pile.length, 5);
  assert.equal(g.turn, 1);
});

test("Vier Achten räumen ab, Nachziehen kommt vor dem freien Extrazug", () => {
  const g = setup("8C","8D","8H");
  g.players.push(player("KS"));
  g.pile = cards("8S");
  g.draw = cards("2C","5D","6H");
  play(g, [0,1,2]);
  assert.equal(g.pile.length, 0);
  for (let i=0; i<3; i++) {
    assert.throws(() => play(g, 0));
    play(g, "draw");
  }
  assert.equal(g.turn, 0);
  assert.deepEqual(legalIndices(g), [0,1,2]);
});

test("Die vierte 7 als letzte Blindkarte beendet den Platz und gibt die Runde frei", () => {
  const g = setup();
  g.players.push(player("JC"));
  g.players[0].blind = cards("7S");
  g.pile = cards("7C","7D","7H");
  assert.equal(play(g, 0), "bomb");
  assert.deepEqual(g.finished, [0]);
  assert.equal(g.turn, 1);
  assert.equal(g.pile.length, 0);
});

test("Vier unpassende Sechsen dürfen eine 9 nicht umgehen", () => {
  const g = setup("6S","6D","6H","6C");
  g.pile = cards("9S");
  assert.throws(() => play(g, [0,1,2,3]));
  assert.deepEqual(g.pile, cards("9S"));
});

test("Jede neu gespielte Acht überspringt einen anderen aktiven Gegner", () => {
  for (const [players, count, expected] of [[4,2,3], [4,3,0], [3,2,0], [2,2,0]]) {
    const g = setup("8S", "8H", "8D", "9C");
    if (players >= 3) g.players.push(player("JD"));
    if (players === 4) g.players.push(player("KC"));
    play(g, [0,1,2].slice(0, count));
    assert.equal(g.turn, expected);
    assert.equal(g.pile.length, count);
  }
});

test("Alte Achten und ausgeschiedene Plätze zählen bei zwei neuen Achten nicht mit", () => {
  const g = setup("8S", "8H", "9C");
  g.players.push(player("JD"), player("KC"));
  g.pile = cards("8D");
  play(g, [0,1]);
  assert.equal(g.turn, 3);

  const h = setup("8S", "8H", "9C");
  h.players.push(player(), player("KC"));
  h.finished.push(2);
  play(h, [0,1]);
  assert.equal(h.turn, 0);
});

test("Mit zwei letzten offenen Achten ausscheiden und zwei aktive Plätze überspringen", () => {
  const g = setup();
  g.players[0].open = cards("8S", "8H");
  g.players.push(player("JD"), player("KC"));
  play(g, [0,1]);
  assert.deepEqual(g.finished, [0]);
  assert.equal(g.turn, 3);
});

test("Unpassende Hand- und Tischkarten erklären die Untergrenze ohne Zustandsänderung", () => {
  for (const area of ["hand", "open"]) {
    const g = setup();
    g.players[0][area] = cards("6D", "2S");
    g.pile = cards("8H");
    const before = structuredClone(g);
    assert.throws(() => play(g, 0), /Karo 6 passt nicht.*mindestens 8/);
    assert.deepEqual(g, before);
    play(g, 1);
    assert.equal(g.pile.at(-1).rank, "2");
  }
});

test("König blockiert beide Damen – die offene Reihe kommt mit auf die Hand", () => {
  const g = setup();
  const p = g.players[0];
  p.open = cards("QD", "QC");
  p.blind = cards("2S", "6C", "7D");
  g.pile = cards("4S", "KH", "KS", "KC");
  assert.deepEqual(legalIndices(g), []);
  play(g, "take");
  assert.deepEqual(p.hand, cards("4S", "QD", "QC", "KH", "KS", "KC"));
  assert.deepEqual(p.open, []);
  assert.deepEqual(p.blind, cards("2S", "6C", "7D"));
  assert.deepEqual(g.pile, []);
  assert.equal(g.turn, 1);
  assert.deepEqual(g.memory.knownHands.get(0), new Set(p.hand.map(c => c.id)));
  assert.equal(g.memory.plays.size, 0);
});

test("Auch verschiedene blockierte Werte kommen mit, die 3 lässt die 7 gelten", () => {
  const g = setup();
  g.pile = cards("7S", "3D");
  g.players[0].open = cards("8D", "9C", "QD");
  play(g, "take");
  assert.deepEqual(g.players[0].hand, cards("7S", "8D", "9C", "QD", "3D"));
  assert.equal(g.turn, 1);
  assert.equal(g.loser, undefined);
});

test("Freiwillige Aufnahme bei spielbarer offener Karte lässt die Reihe liegen", () => {
  const g = setup();
  g.pile = cards("KS");
  g.players[0].open = cards("QD", "2C");
  play(g, "take");
  assert.deepEqual(g.players[0].hand, cards("KS"));
  assert.deepEqual(g.players[0].open, cards("QD", "2C"));
});

test("Bube zuerst, danach König aus der Hand mit beiden offenen Königen zusammen (#54)", () => {
  const g = setup("JS", "KH");
  const p = g.players[0];
  p.open = cards("KS", "4D", "KC");
  p.blind = cards("5C", "6C", "7C");
  g.pile = cards("9D");
  assert.deepEqual(openExtras(g), []); // Bube noch auf der Hand.
  assert.throws(() => play(g, [1, 2]), /letzten Handkarten/);
  play(g, 0); // Bube
  play(g, "take"); // Bot nimmt den Buben auf
  assert.deepEqual(openExtras(g), [1, 3]);
  assert.throws(() => play(g, [0, 2]), /denselben Wert/);
  play(g, [0, 1, 3]);
  assert.deepEqual(p.hand, []);
  assert.deepEqual(p.open, cards("4D"));
  assert.deepEqual(g.pile.slice(-3), cards("KH", "KS", "KC"));
  assert.equal(g.turn, 1);
});

test("Offene Karten nur mit leerem Nachziehstapel, passendem Wert und der ganzen Hand (#54)", () => {
  const g = setup("KH", "KD");
  g.players[0].open = cards("KS");
  g.pile = cards("9D");
  assert.throws(() => play(g, [0, 2]), /letzten Handkarten/);
  assert.deepEqual(openExtras(g), [2]);
  g.draw = cards("5S");
  assert.deepEqual(openExtras(g), []);
  assert.throws(() => play(g, [0, 1, 2]), /Nachziehstapel/);
  g.draw = [];
  g.pile = cards("AS");
  assert.deepEqual(openExtras(g), []);
  assert.throws(() => play(g, [0, 1, 2]));
  assert.throws(() => play(g, [0, 1, 3]), /Ungültige/);
});

test("Hand und offene Karten zählen gemeinsam für die Bombe (#54)", () => {
  const g = setup("KH");
  g.players[0].open = cards("KS", "KC");
  g.players[0].blind = cards("4C");
  g.pile = cards("KD");
  assert.equal(play(g, [0, 1, 2]), "bomb");
  assert.deepEqual(g.pile, []);
  assert.equal(g.turn, 0); // Extrazug wie nach einer 10.
});

test("Siegerehrung zeigt aus jeder Sitzposition dieselben Plätze und Avatare", () => {
  const names = ["Anna", "Ben", "Chi", "Dara"];
  const avatars = ["B1", "B2", "B3", "B4"];
  for (const count of [2, 3, 4]) {
    const game = newGame(count - 1);
    const seats = [2, 0, 3, 1].filter(seat => seat < count);
    game.finished = seats.slice(0, -1);
    assert.deepEqual(revealOrder(board(game, 0, names, avatars)), []);
    game.loser = seats.at(-1);
    const expected = [3, 2, 1, 4].filter(place => place <= count).map(place => ({
      place, name: names[seats[place - 1]], avatar: avatars[seats[place - 1]],
    }));
    for (const seat of seats) {
      assert.deepEqual(revealOrder(board(game, seat, names, avatars)), expected);
    }
  }
});
