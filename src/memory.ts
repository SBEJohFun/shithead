import { deck, type Card } from "./cards.js";
import type { Game } from "./game.js";

export type Memory = {
  knownHands: Map<number, Set<string>>;
  seenOpen: Set<string>;
  removed: Set<string>;
  plays: Map<string, number>;
};

export function createMemory(): Memory {
  return { knownHands: new Map(), seenOpen: new Set(), removed: new Set(), plays: new Map() };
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
    if (!player.hand.length) {
      for (const { id } of player.open) known.add(id);
    }
  }
  return deck.filter(card => !known.has(card.id));
}
