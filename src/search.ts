import { deck, type Card } from "./cards.js";
import { afterSkips, openExtras, simulate, zone, type Game, type Player } from "./game.js";
import { canPlay, completesBomb, effectiveRank } from "./rules.js";
import { unseenCards } from "./memory.js";
import { groups } from "./strategy.js";

export type Action = number[] | "take";
export const left = (p: Player) => p.hand.length + p.open.length + p.blind.length;

export function actions(g: Game): Action[] {
  const p = g.players[g.turn];
  const area = zone(p);
  const moves: Action[] = [];
  if (area === "blind") moves.push([0]); // Alle Positionen sind gleich unbekannt.
  else {
    const on = effectiveRank(g.pile);
    const byRank = new Map<string, number[]>();
    p[area].forEach((card, i) => {
      if (!canPlay(card.rank, on)) return;
      const indices = byRank.get(card.rank) ?? [];
      indices.push(i);
      byRank.set(card.rank, indices);
    });
    for (const indices of byRank.values()) {
      for (let n = indices.length; n > 0; n--) moves.push(indices.slice(0, n));
    }
    const extras = openExtras(g);
    if (extras.length) moves.unshift([...p.hand.keys(), ...extras]);
  }
  if (g.pile.length) moves.push("take");
  return moves;
}

// Nur die eigene Hand und offen sichtbare bzw. aufgenommene Karten übernehmen.
// Für sämtliche Optionen eines Durchgangs gilt dieselbe zufällige Verteilung.
export function information(g: Game) {
  const pool = unseenCards(g.memory, g);
  const hands = g.players.map((p, i) => {
    if (i === g.turn) return p.hand;
    const ids = g.memory.knownHands.get(i);
    return ids ? deck.filter(c => ids.has(c.id)) : [];
  });
  const known = !g.draw.length && g.players.every((p, i) =>
    !p.blind.length && hands[i].length === p.hand.length);
  function sample(random: () => number): Game {
    const bag = pool.slice();
    function draw(count: number) {
      const result: Card[] = [];
      while (count-- > 0) {
        const i = Math.floor(random() * bag.length);
        const card = bag[i];
        bag[i] = bag[bag.length - 1];
        bag.pop();
        result.push(card);
      }
      return result;
    }
    const players = g.players.map((p, i) => ({
      hand: hands[i].concat(draw(p.hand.length - hands[i].length)),
      open: p.open.slice(), blind: draw(p.blind.length),
    }));
    return { choosing: false, players, turn: g.turn, draw: draw(g.draw.length),
      pile: g.pile.slice(), finished: g.finished.slice(), memory: g.memory };
  }
  return { hands, pool, known, sample };
}

export function branch(g: Game, action: Action) {
  const next = { ...g, players: g.players.slice(), draw: g.draw.slice(),
    finished: g.finished.slice(), pile: g.pile.slice() };
  const p = g.players[g.turn];
  next.players[g.turn] = { hand: p.hand.slice(), open: p.open.slice(), blind: p.blind.slice() };
  simulate(next, action);
  return next;
}

// Ohne Nachziehstapel lassen sich eigene Extrazüge auch bei unbekannter
// Gegnerhand beweisen. Bei der letzten Blindkarte genügt eine freie Ablage.
export function winningChain(g: Game, budget = { left: 100 }): Action | undefined {
  if (g.draw.length || --budget.left < 0) return;
  const p = g.players[g.turn];
  const area = zone(p);
  if (area === "blind") {
    const on = effectiveRank(g.pile);
    return p.blind.length === 1 && (!on || on === "2") ? [0] : undefined;
  }
  for (const move of actions(g)) {
    if (move === "take") continue;
    if (move.length === left(p)) return move;
    const rank = p[area][move[0]].rank;
    if (rank !== "10" && !(rank === "8" && afterSkips(g, move.length) === g.turn)
        && !completesBomb(g.pile, rank, move.length)) continue;
    if (winningChain(branch(g, move), budget)) return move;
  }
}

// Minimax im Duell mit bekannten Händen. Unvollständige Suchtiefen verwerfen,
// damit die Reihenfolge der Optionen beim Erreichen des Budgets keinen Zug bevorzugt.
export function solve(g: Game, moves: Action[], blind: Card[] = []) {
  const me = g.turn;
  const other = g.players.findIndex((p, i) => i !== me && left(p));
  let budget = 600;
  // Sind nur noch verdeckte Tischkarten unbekannt, sind alle restlichen
  // Positionen austauschbar. Erst nach der Zugentscheidung über Werte mitteln.
  function outcome(s: Game, move: Action, pool: Card[], depth: number, alpha: number, beta: number) {
    const p = s.players[s.turn];
    if (move === "take" || zone(p) !== "blind") {
      return search(branch(s, move), pool, depth, alpha, beta);
    }
    let sum = 0;
    for (let i = 0; i < pool.length; i++) {
      const current = { ...s, players: s.players.slice() };
      const cards = p.blind.slice();
      cards[move[0]] = pool[i];
      current.players[s.turn] = { ...p, blind: cards };
      // Keine Alpha-Beta-Schranke zwischen unabhängigen Zufallszweigen.
      sum += search(branch(current, move), pool.filter((_, n) => n !== i), depth, -Infinity, Infinity);
      if (budget < 0) return 0;
    }
    return sum / pool.length;
  }
  function search(s: Game, pool: Card[], depth: number, alpha: number, beta: number): number {
    if (--budget < 0) return 0;
    if (s.loser !== undefined) return (s.loser === me ? -1 : 1) * (10000 + depth);
    if (!depth) {
      const cost = (p: Player) => groups(p.hand) + groups(p.open) + p.blind.length;
      return (cost(s.players[other]) - cost(s.players[me])) * 10 + (s.turn === me ? 3 : -3);
    }
    const max = s.turn === me;
    let best = max ? -Infinity : Infinity;
    for (const move of actions(s)) {
      const v = outcome(s, move, pool, depth - 1, alpha, beta);
      best = max ? Math.max(best, v) : Math.min(best, v);
      if (max) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (alpha >= beta || budget < 0) break;
    }
    return best;
  }
  let scores = moves.map(() => 0);
  for (let depth = 1; depth <= 9; depth++) {
    const next = moves.map(m => outcome(g, m, blind, depth, -Infinity, Infinity));
    if (budget < 0) break;
    scores = next;
    if (Math.max(...scores) >= 10000 || Math.max(...scores) <= -10000) break;
  }
  return scores;
}
