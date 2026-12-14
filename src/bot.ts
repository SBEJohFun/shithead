import { ranks, type Card } from "./cards.js";
import { legalIndices, nextSeat, zone, type Game, type Move } from "./game.js";
import { canPlay, effectiveRank } from "./rules.js";

export type Strategy = "einfach" | "normal";
type Rank = Card["rank"];

// Erst niedrige Werte abwerfen, flexible Karten für später behalten.
const discardOrder: Rank[] = ["4", "5", "6", "9", "J", "Q", "K", "A", "7", "8", "3", "2", "10"];

function bestBlock(game: Game, cards: Card[], options: number[]): number {
  const { players, turn, pile } = game;
  const bot = players[turn];
  const opponent = players[nextSeat(game)];
  const previous = effectiveRank(pile);

  // Bei verdeckten Karten sind alle Ränge gleich wahrscheinlich.
  // Bei offenen Karten entscheidet zuerst die Zahl der konkreten Antworten.
  function replies(on: Rank | undefined, target = opponent) {
    const visible = zone(target) === "open" ? target.open : [];
    const possible = ranks.filter(rank => canPlay(rank, on)).length;
    const known = visible.filter(card => canPlay(card.rank, on)).length;
    return known * (ranks.length + 1) + possible;
  }

  function score(index: number) {
    const rank = cards[index].rank;
    if (rank === "8") {
      const afterSkip = nextSeat(game, nextSeat(game));
      if (afterSkip !== turn) return replies("8", players[afterSkip]);
    }
    if (rank !== "8" && rank !== "10") {
      return replies(rank === "3" ? previous : rank);
    }

    // Extrazüge nur mit bekannten eigenen Folgekarten planen.
    const on = rank === "8" ? "8" : undefined;
    const remaining = cards.filter((_, i) => i !== index);
    const follow = remaining.length || game.draw.length ? remaining : bot.open;
    const playable = follow.filter(c => canPlay(c.rank, on));
    if (!playable.length) {
      // Keine passende Folgekarte nach einer 8 würde zur Aufnahme zwingen.
      return follow.length && !game.draw.length ? Infinity : replies(on);
    }
    if (!game.draw.length && bot.hand.length + bot.open.length + bot.blind.length === 2) return -1;
    return Math.min(...playable.map(c => {
      if (c.rank === "10") return replies(undefined);
      return replies(c.rank === "3" ? on : c.rank);
    }));
  }

  // Bei Gleichstand direkt blockieren, statt die Ablage mit einer 10 zu löschen.
  const sorted = options.map(index => ({ index, score: score(index) }));
  sorted.sort((a, b) => a.score - b.score);
  return sorted[0].index;
}

export function chooseMove(game: Game, strategy: Strategy = "einfach"): Move {
  if (game.pendingDraw) return "draw";
  const options = legalIndices(game);
  if (!options.length) return "take";
  const area = zone(game.players[game.turn]);
  if (strategy === "einfach" || area === "blind") {
    return options[Math.floor(Math.random() * options.length)];
  }
  const cards = game.players[game.turn][area];
  options.sort((a, b) => discardOrder.indexOf(cards[a].rank) - discardOrder.indexOf(cards[b].rank));
  const { hand, open, blind } = game.players[nextSeat(game)];
  return hand.length + open.length + blind.length <= 6
    ? bestBlock(game, cards, options)
    : options[0];
}
