import { deck, type Card } from "./cards.js";
import type { Game } from "./game.js";

type Rank = Card["rank"];
export type Memory = {
  visits: Map<string, Map<string, number>>;
  responses: Map<number, Map<Rank, { takes: number; plays: number; tens: number }>>;
  knownHands: Map<number, Set<string>>;
  seenOpen: Set<string>;
  removed: Set<string>;
  plays: Map<string, number>;
};

export function createMemory(): Memory {
  return { visits: new Map(), responses: new Map(), knownHands: new Map(), seenOpen: new Set(), removed: new Set(), plays: new Map() };
}

// Auch eine unpassende Blindkarte wurde aufgedeckt und zählt als Versuch.
export function recordPlay(memory: Memory, seat: number, cards: readonly Card[]) {
  for (const { id } of cards) {
    memory.plays.set(id, (memory.plays.get(id) ?? 0) + 1);
    memory.knownHands.get(seat)?.delete(id);
  }
}

export function recordTake(memory: Memory, seat: number, pile: readonly Card[]) {
  const hand = memory.knownHands.get(seat) ?? new Set<string>();
  for (const { id } of pile) hand.add(id);
  memory.knownHands.set(seat, hand);
}

export function recordClear(memory: Memory, pile: readonly Card[]) {
  for (const { id } of pile) memory.removed.add(id);
}

// Bereits aufgedeckte Karten kehren nie in verdeckte Stapel zurück.
// Jede physische Karte scheidet genau einmal aus dem unbekannten Bestand aus.
export function unseenCards(memory: Memory, game: Game): Card[] {
  const known = new Set(memory.plays.keys());
  for (const hand of memory.knownHands.values()) {
    for (const id of hand) known.add(id);
  }
  for (const id of memory.removed) known.add(id);
  for (const id of memory.seenOpen) known.add(id);
  for (const { id } of game.pile) known.add(id);
  for (const { id } of game.players[game.turn].hand) known.add(id);
  for (const player of game.players) {
    for (const { id } of player.open) known.add(id);
  }
  return deck.filter(card => !known.has(card.id));
}

// Nur beobachtbare Merkmale. Ein Tausch der Farben gleichwertiger Karten
// oder eine andere Handreihenfolge darf eine Schleife nicht verschleiern.
export function position(game: Game) {
  return [game.turn, game.draw.length, game.pile.map(c => c.rank).join(","),
    ...game.players.map((p, seat) => [
      p.hand.length, p.blind.length, p.open.map(c => c.rank).sort().join(","),
      [...(game.memory.knownHands.get(seat) ?? [])].map(id => id.slice(0, -1)).sort().join(","),
    ].join("/"))].join("|");
}

export function observe(game: Game, on: Rank | undefined, cards: Card[]) {
  const { turn, memory } = game;
  if (!game.draw.length) {
    const key = position(game);
    const moves = memory.visits.get(key) ?? new Map<string, number>();
    const action = cards.length ? cards[0].rank + ":" + cards.length : "take";
    moves.set(action, (moves.get(action) ?? 0) + 1);
    memory.visits.set(key, moves);
  }
  if (!on || !game.players[turn].hand.length) return;
  const stats = memory.responses.get(turn) ?? new Map();
  const entry = stats.get(on) ?? { takes: 0, plays: 0, tens: 0 };
  if (!cards.length) entry.takes++;
  else entry.plays++;
  if (cards[0]?.rank === "10") entry.tens++;
  stats.set(on, entry);
  memory.responses.set(turn, stats);
}
