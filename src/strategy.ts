import { ranks, type Card } from "./cards.js";
import { canPlay } from "./rules.js";

type Rank = Card["rank"];
export const weights = { reserve: 1, pressure: 1, pickup: 1, transition: 1 };
export const value: Record<Rank, number> = {
  "4": 0, "5": 1, "6": 2, "9": 3, J: 4, Q: 5, K: 6, A: 8,
  "7": 7, "8": 11, "3": 12, "2": 14, "10": 22,
};

export function groups(cards: readonly Card[]) {
  return new Set(cards.map(c => c.rank)).size;
}

// Auf dem Tisch sind hohe Anschlusskarten besonders wertvoll. Die Sieben
// kann hier den Übergang zur verdeckten Reihe erschweren.
const tableValue: Record<Rank, number> = {
  "4": 0, "5": 0.4, "6": 0.9, "7": 1, "9": 2, J: 3, Q: 4, K: 5,
  "8": 7, A: 8, "3": 9.5, "2": 10, "10": 16,
};

export function hardOpening(cards: readonly Card[]) {
  let best = -Infinity;
  let choice: number[] = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      for (let k = j + 1; k < cards.length; k++) {
        const indices = [i, j, k];
        const open = indices.map(n => cards[n]);
        const hand = cards.filter((_, n) => !indices.includes(n));
        const blocked = ranks.filter(on => !hand.some(c => canPlay(c.rank, on))).length;
        const pairs = 6 - groups(hand) - groups(open);
        const reserve = open.reduce((sum, c) => sum + tableValue[c.rank], 0);
        const chain = open.some(c => c.rank === "8") && open.some(c => c.rank === "10");
        const score = reserve + 0.45 * pairs - (blocked >= 6 ? 9 : 0.2 * blocked) + (chain ? 3 : 0);
        if (score > best) {
          best = score;
          choice = indices;
        }
      }
    }
  }
  return choice.sort((a, b) => value[cards[b].rank] - value[cards[a].rank]);
}

// Die Hand und die verbleibende Zeit bestimmen die Eröffnung nach jedem Zug neu.
export function style(cards: Card[], draw: number, threat: number) {
  if (!draw || threat <= 6) return "block";
  if (groups(cards) < cards.length) return "combine";
  if (cards.filter(c => value[c.rank] >= 7).length >= 2) return "attack";
  if (draw >= 10 && cards.some(c => value[c.rank] >= 12)) return "collect";
  return cards.some(c => c.rank === "9" || c.rank === "J") ? "probe" : "low";
}

// Gleiche sichtbare Information ergibt dieselben Stichproben. Kein Zugriff auf den Mischzustand.
export function randomFor(key: string) {
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
