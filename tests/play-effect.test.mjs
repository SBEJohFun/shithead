import test from "node:test";
import assert from "node:assert/strict";
import { sets } from "../dist/src/avatars.js";
import { deck } from "../dist/src/cards.js";
import { livePlay, playEffect } from "../dist/src/play-effect.js";

const cards = (...ids) => ids.map(id => {
  const card = deck.find(c => c.id === id);
  assert.ok(card);
  return card;
});
const played = (...ids) => cards(...ids).map((card, index) => ({ card, index }));
const view = (...ids) => ({ pile: cards(...ids), turn: 0, players: [{ avatar: "A1" }, { avatar: "B5" }] });

test("Sonderkarten lösen je einen Effekt aus, eine 3 merkt sich die zuvor sichtbare Karte", () => {
  for (const rank of ["2", "7", "8", "10"]) {
    assert.equal(playEffect(view("4S"), played(rank + "H")).rank, rank);
  }
  const state = view("7S", "3H");
  const effect = playEffect(state, played("3S", "3D"));
  state.pile.push(...cards("3S", "3D"));
  assert.equal(effect.rank, "3");
  assert.equal(effect.previous.id, "3H");
  assert.equal(playEffect(view(), played("3S")).previous, undefined);
});

test("Keine Effekte für Aufnahme, normale Karten oder unpassende verdeckte Sonderkarten", () => {
  assert.equal(playEffect(view("4H"), []), undefined);
  assert.equal(playEffect(view("4H"), played("5S")), undefined);
  assert.equal(playEffect(view("AS"), played("7S")), undefined);
  assert.equal(playEffect(view("7H", "3D"), played("8S")), undefined);
});

test("Vier gleiche Karten lösen nur die Bombe aus, auch bei Achten und Zehnen", () => {
  for (const rank of ["4", "8", "10"]) {
    const effect = playEffect(view(), played(...["S", "H", "D", "C"].map(s => rank + s)));
    assert.equal(effect.rank, "bomb");
    assert.equal(effect.bombCard.id, rank + "C");
    assert.deepEqual(effect.skipped, []);
  }
  assert.equal(playEffect(view("8D", "8C"), played("8S", "8H")).rank, "bomb");
  assert.equal(playEffect(view("8D", "3C"), played("8S", "8H")).rank, "8");
});

test("Achten überspringen aktive Plätze in Sitzreihenfolge, auch über Platz null hinweg", () => {
  const state = view();
  state.players.push({ avatar: "B5c" }, { place: 1 });
  state.turn = 2;
  assert.deepEqual(playEffect(state, played("8S", "8H")).skipped, [0, 1]);
  state.players[0].place = 2;
  assert.deepEqual(playEffect(state, played("8S", "8H")).skipped, [1]);
});

test("Vierer-Bomben folgen der Avatargruppe des Ausspielenden, auch bei fremden Zügen", () => {
  const state = view("9H", "9C", "9D");
  state.turn = 1;
  for (const {title, avatars} of sets) {
    for (const {id} of avatars) {
      state.players[1].avatar = id;
      assert.equal(playEffect(state, played("9S")).element, title, id);
      assert.equal(playEffect(state, played("10S")).element, undefined);
    }
  }
  state.players[1].avatar = "unbekannt";
  assert.equal(playEffect(state, played("9S")).element, "Waldclub");
});

test("Online nur einen lückenlos bestätigten Zug animieren", () => {
  const before = { phase: "play", revision: 12 };
  const next = { phase: "play", revision: 13, played: played("8D") };
  assert.equal(livePlay(before, next, false), next.played);
  assert.equal(livePlay(undefined, next, false), undefined);
  assert.equal(livePlay(before, next, true), undefined);
  assert.equal(livePlay(next, next, false), undefined);
  assert.equal(livePlay(before, { ...next, revision: 14 }, false), undefined);
  assert.equal(livePlay({ ...before, phase: "select" }, next, false), undefined);
});

test("Nur Verdant spiegelt die Bombe, lokal mit 50 Prozent und online nach Raumvorgabe", t => {
  const state = view("9H", "9C", "9D");
  const cards = played("9S");
  state.players[0].avatar = "B3b";
  const roll = t.mock.method(Math, "random", () => .4999);
  assert.equal(playEffect(state, cards).fromRight, true);
  roll.mock.mockImplementation(() => .5);
  assert.equal(playEffect(state, cards).fromRight, false);
  assert.equal(playEffect(state, cards, true).fromRight, true);
  assert.equal(playEffect(state, cards, false).fromRight, false);
  state.players[0].avatar = "B4";
  assert.equal(playEffect(state, cards, true).fromRight, false);
  assert.equal(roll.mock.callCount(), 2);
});
