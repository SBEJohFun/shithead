import test from "node:test";
import assert from "node:assert/strict";
import { handle, expireRooms, activeGames } from "../rooms.mjs";
import { livePlay, playEffect } from "../dist/src/play-effect.js";

function create(count) {
  const host = handle({ action: "create", name: "Rene" });
  const id = host.room.id;
  const tokens = [host.token];
  for (let i = 1; i < count; i++) {
    tokens.push(handle({ action: "join", id, name: "Gast " + i }).token);
  }
  const state = seat => handle({ id, action: "state" }, tokens[seat]).room;
  const send = (seat, action, extra = {}) => handle({
    id, action, revision: state(seat).revision, ...extra,
  }, tokens[seat]).room;
  return { id, tokens, state, send };
}

test("Raumlink gibt keinen Zugriff auf einen Platz, maximal vier Namen, nur Gastgeber startet", () => {
  const { id, send, state, tokens } = create(1);
  assert.throws(() => handle({ action: "state", id }, id));
  assert.throws(() => send(0, "start"));
  assert.throws(() => handle({ action: "join", id, name: "rene" }));
  const other = create(4);
  assert.throws(() => handle({ action: "state", id }, other.tokens[0]));
  assert.throws(() => handle({ action: "join", id: other.id, name: "Fünfter" }));
  assert.throws(() => other.send(1, "start"));
  assert.ok(!JSON.stringify(state(0)).includes(tokens[0]));
  other.send(0, "start");
  assert.throws(() => other.send(0, "start"));
});

test("Auswahl bleibt bis zur letzten Bestätigung geheim, jeder erhält nur seine Hand", () => {
  const { id, send, state } = create(3);
  send(0, "start");
  assert.throws(() => handle({ action: "join", id, name: "Spät" }));
  const hands = [0,1,2].map(i => state(i).board.hand);
  assert.equal(new Set(hands.flat().map(c => c.id)).size, 18);
  assert.throws(() => send(0, "select", { indices: [1,1,2] }));
  assert.throws(() => send(0, "select", { indices: [0,1,6] }));
  const pick = i => send(i, "select", { indices: [1,3,5] });
  pick(0);
  assert.throws(() => pick(0));
  pick(1);
  assert.equal(state(2).phase, "select");
  assert.ok(state(2).board.players.every(p => p.open.length === 0));
  pick(2);
  for (let seat = 0; seat < 3; seat++) {
    const { board, phase } = state(seat);
    assert.equal(phase, "play");
    assert.equal(board.draw, 24);
    assert.equal(board.turn, (3-seat)%3);
    assert.deepEqual(board.hand, [hands[seat][0], hands[seat][2], hands[seat][4]]);
    assert.ok(board.players.every(p => p.open.length === 3 && p.hand === 3 && p.blind === 3));
    assert.deepEqual(board.players[0].open, [hands[seat][1], hands[seat][3], hands[seat][5]]);
    assert.equal(board.memory, undefined);
    for (let i = 0; i < 3; i++) {
      if (i === seat) continue;
      for (const k of [0,2,4]) assert.ok(!JSON.stringify(board).includes('"id":"' + hands[i][k].id + '"'));
    }
  }
});

test("Zugrecht, ungültige Befehle und doppelt gesendete Züge", () => {
  const { send, state } = create(2);
  send(0, "start");
  for (const i of [0,1]) send(i, "select", { indices: [0,1,2] });
  const before = state(0);
  assert.throws(() => send(1, "move", { move: [0] }));
  for (const move of ["draw", [], [1,1], [-1], [3], [0.1], null]) {
    assert.throws(() => send(0, "move", { move }));
  }
  assert.deepEqual(state(0), before);
  const move = before.board.choices.length ? [before.board.choices[0]] : "take";
  send(0, "move", { move });
  const after = state(0);
  assert.throws(() => send(0, "move", { move, revision: before.revision }));
  assert.deepEqual(state(0), after);
});

test("Lobby wechselt Gastgeber und inaktive Räume laufen ab", () => {
  const { send, state } = create(3);
  send(0, "leave");
  assert.equal(state(1).seat, 0);
  assert.throws(() => state(0));
  send(1, "start");
  expireRooms(Date.now() + 7200001);
  assert.throws(() => state(1));
});

test("Vollständige Partie mit verdeckten Karten, Platzierung und Revanche", () => {
  const old = Math.random;
  let seed = 41;
  Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  try {
    const { send, state } = create(2);
    send(0, "start");
    for (const i of [0,1]) send(i, "select", { indices: [0,2,4] });
    let blind = false;
    for (let i = 0; i < 2000 && state(0).phase !== "end"; i++) {
      const seat = state(0).board.turn;
      const { players, hand, choices } = state(seat).board;
      if (!hand.length && !players[0].open.length) {
        blind = true;
        assert.equal(typeof players[0].blind, "number");
        assert.equal(choices.length, players[0].blind);
      }
      const move = choices.length ? [choices[Math.floor(Math.random() * choices.length)]] : "take";
      send(seat, "move", { move });
    }
    assert.ok(blind);
    assert.equal(state(0).phase, "end");
    assert.equal(state(0).board.loser + state(1).board.loser, 1);
    assert.throws(() => send(1, "start"));
    const next = send(0, "start");
    assert.equal(next.phase, "select");
    assert.equal(next.played, undefined);
    assert.deepEqual(next.ready, [false,false]);
    assert.equal(next.board.hand.length, 6);
  } finally {
    Math.random = old;
  }
});

function startWithSwaps(send, swaps) {
  const random = Math.random;
  let i = 51;
  try {
    Math.random = () => {
      const pos = i--;
      return ((swaps.get(pos) ?? pos) + 0.5) / (pos + 1);
    };
    send(0, "start");
  } finally {
    Math.random = random;
  }
}

test("Online sehen beide nach einer Bombe die leere Ablage und den Extrazug", () => {
  const { send, state } = create(2);
  // Beim Mischen drei Sechsen in die Starthand und eine auf die Ablage setzen.
  const swaps = new Map([[51, 43], [50, 30], [49, 17], [33, 4]]);
  startWithSwaps(send, swaps);
  for (const seat of [0, 1]) send(seat, "select", { indices: [0, 1, 2] });
  const before = structuredClone(state(1));
  const hand = [...state(0).board.hand];
  const result = send(0, "move", { move: [2, 0, 1] });
  assert.equal(playEffect(before.board, livePlay(before, state(1), false)).rank, "bomb");
  assert.deepEqual(result.played.map(p => p.index), [2, 0, 1]);
  assert.deepEqual(state(1).played.map(p => p.index), [0, 1, 2]);
  assert.deepEqual(state(1).played.map(p => p.card), [hand[2], hand[0], hand[1]]);
  assert.equal(typeof result.mirrorBomb, "boolean");
  assert.equal(state(1).mirrorBomb, result.mirrorBomb);
  assert.equal(state(0).mirrorBomb, result.mirrorBomb);
  assert.match(result.message, /Bombe/);
  assert.equal(result.board.hand.length, 3);
  assert.equal(result.board.draw, 30);
  for (const room of [result, state(1)]) {
    assert.equal(room.message, result.message);
    assert.deepEqual(room.board.pile, []);
  }
  // Jeder sieht sich selbst auf Platz 0.
  assert.equal(result.board.turn, 0);
  assert.equal(state(1).board.turn, 1);
  send(0, "move", { move: [0] });
});

test("Online darf nach zwei Achten nur der vierte Platz spielen", () => {
  const { send, state } = create(4);
  // Zwei Achten in der Hand, eine Vier auf der Ablage.
  startWithSwaps(send, new Map([[51, 45], [50, 32], [15, 2]]));
  for (const seat of [0, 1, 2, 3]) send(seat, "select", { indices: [0, 1, 2] });
  const before = [0, 1, 2, 3].map(seat => structuredClone(state(seat)));
  const result = send(0, "move", { move: [1, 2] });
  for (const room of before) {
    const played = livePlay(room, state(room.seat), false);
    const effect = playEffect(room.board, played);
    assert.deepEqual(effect.skipped, [(5 - room.seat) % 4, (6 - room.seat) % 4]);
  }
  assert.match(result.message, /2 Plätze setzen aus/);
  assert.equal(result.board.turn, 3);
  assert.equal(result.board.hand.length, 3);
  for (const seat of [0, 1, 2]) {
    assert.throws(() => send(seat, "move", { move: "take" }));
  }
  send(3, "move", { move: "take" });
});

test("Deploys warten auf laufende Partien, nicht auf Lobbys oder verlassene Räume (#58)", () => {
  const before = activeGames();
  const { send } = create(2);
  assert.equal(activeGames(), before);
  send(0, "start");
  assert.equal(activeGames(), before + 1);
  assert.equal(activeGames(Date.now() + 11 * 60 * 1000), 0);
});
