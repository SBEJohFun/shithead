import type { Card } from "./cards.js";
import { ranks } from "./cards.js";

type Rank = Card["rank"];

// Dreien ändern nur die sichtbare Karte. Aktionen gelten ausschließlich beim Legen.
export function effectiveRank(pile: readonly Card[]): Rank | undefined {
  for (let i = pile.length - 1; i >= 0; i--) {
    const rank = pile[i].rank;
    if (rank !== "3") return rank;
  }
}

// Handanzeige von schwach nach stark: Sonderkarten 2, 3 und 10 stehen ganz rechts.
const handOrder: readonly Rank[] = ["4", "5", "6", "7", "8", "9", "J", "Q", "K", "A", "2", "3", "10"];

export function sortHand(hand: Card[]) {
  hand.sort((a, b) => handOrder.indexOf(a.rank) - handOrder.indexOf(b.rank));
}

export function canPlay(rank: Rank, on: Rank | undefined): boolean {
  if (rank === "2" || rank === "3" || rank === "10") return true;
  if (!on || on === "2") return true;
  const difference = ranks.indexOf(rank) - ranks.indexOf(on);
  if (on === "7") return difference <= 0;
  return difference >= 0;
}

export function playError(card: Card, pile: readonly Card[]) {
  const on = effectiveRank(pile);
  if (!on || canPlay(card.rank, on)) return;
  const limit = on === "7" ? "höchstens 7" : "mindestens " + on;
  const reason = pile.at(-1)?.rank === "3" ? "Unter der 3 gilt " : "Hier gilt ";
  return card.label + " passt nicht. " + reason + limit + ".";
}

// Auch eine durchsichtige 3 ist für die Serie eine eigene Karte.
export function completesBomb(pile: readonly Card[], rank: Rank, count: number): boolean {
  const missing = 4 - count;
  if (missing === 0) return true;
  return pile.length >= missing && pile.slice(-missing).every(card => card.rank === rank);
}
