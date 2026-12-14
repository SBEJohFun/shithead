import { deck, type Card } from "./cards.js";
import type { Game, Seat } from "./game.js";

export type Memory = {
  knownHuman: Set<string>;
  seenOpen: Set<string>;
  removed: Set<string>;
  plays: Map<string, number>;
};

export function createMemory(): Memory {
  return { knownHuman: new Set(), seenOpen: new Set(), removed: new Set(), plays: new Map() };
}

// Auch eine unpassende Blindkarte wurde aufgedeckt und zählt als Versuch.
export function recordPlay(memory: Memory, seat: Seat, cards: readonly Card[]) {
  for (const { id } of cards) {
    memory.plays.set(id, (memory.plays.get(id) ?? 0) + 1);
    if (seat === "human") memory.knownHuman.delete(id);
  }
}

export function recordTake(memory: Memory, seat: Seat, pile: readonly Card[]) {
  if (seat === "human") {
    for (const { id } of pile) memory.knownHuman.add(id);
  }
}

export function recordClear(memory: Memory, pile: readonly Card[]) {
  for (const { id } of pile) memory.removed.add(id);
}

// Bereits aufgedeckte Karten kehren nie in verdeckte Stapel zurück.
// Jede physische Karte scheidet genau einmal aus dem unbekannten Bestand aus.
export function unseenCards(memory: Memory, game: Game): Card[] {
  const known = new Set(memory.plays.keys());
  for (const id of memory.knownHuman) known.add(id);
  for (const id of memory.removed) known.add(id);
  for (const id of memory.seenOpen) known.add(id);
  for (const { id } of game.pile) known.add(id);
  for (const { id } of game.bot.hand) known.add(id);
  for (const player of [game.bot, game.human]) {
    if (!player.hand.length) {
      for (const { id } of player.open) known.add(id);
    }
  }
  return deck.filter(card => !known.has(card.id));
}
