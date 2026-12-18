import { hardOpening } from "./strategy.js";
import { chooseHardMove } from "./hard.js";
import { ranks, type Card } from "./cards.js";
import { afterSkips, legalIndices, nextSeat, openExtras, zone, type Game, type Move } from "./game.js";
import { canPlay, completesBomb, effectiveRank } from "./rules.js";

export type Strategy = "einfach" | "normal" | "schwer";
type Rank = Card["rank"];

// Erst niedrige Werte abwerfen, flexible Karten für später behalten.
const discardOrder: Rank[] = ["4", "5", "6", "9", "J", "Q", "K", "A", "7", "8", "3", "2", "10"];

// Normal sortiert nach Rang, Schwer vergleicht alle möglichen Aufteilungen.
export function chooseOpen(hand: readonly Card[], strategy: Strategy): number[] {
  if (strategy === "schwer") return hardOpening(hand);
  const indices = hand.map((_, i) => i);
  if (strategy !== "einfach") {
    indices.sort((a, b) => discardOrder.indexOf(hand[b].rank) - discardOrder.indexOf(hand[a].rank));
  }
  return indices.slice(0, 3);
}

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
      const afterSkip = afterSkips(game, cards.filter(c => c.rank === "8").length);
      if (afterSkip !== turn) return replies("8", players[afterSkip]);
    }
    if (rank !== "8" && rank !== "10") {
      return replies(rank === "3" ? previous : rank);
    }

    // Extrazüge nur mit bekannten eigenen Folgekarten planen.
    const on = rank === "8" ? "8" : undefined;
    const remaining = cards.filter(c => c.rank !== rank);
    const follow = remaining.length || game.draw.length ? remaining : bot.open;
    const playable = follow.filter(c => canPlay(c.rank, on));
    if (!playable.length) {
      // Keine passende Folgekarte nach einer 8 würde zur Aufnahme zwingen.
      return follow.length && !game.draw.length ? Infinity : replies(on);
    }
    const left = remaining.length + (cards === bot.hand ? bot.open.length : 0) + bot.blind.length;
    if (!game.draw.length && left === 1) return -1;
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

// Spielt ein Zug die ganze Hand aus, gleiche offene Karten mitnehmen.
function withOpen(game: Game, move: Move): Move {
  const extras = openExtras(game);
  const indices = typeof move === "number" ? [move] : move;
  const { hand } = game.players[game.turn];
  if (!extras.length || typeof indices === "string" || indices.length !== hand.length) return move;
  if (hand[0].rank === "2" || hand[0].rank === "10") return move;
  return [...indices, ...extras];
}

export function chooseMove(game: Game, strategy: Strategy = "einfach"): Move {
  if (game.pendingDraw) return "draw";
  if (strategy === "schwer") return chooseHardMove(game);
  return withOpen(game, chooseSimpleMove(game, strategy));
}

function chooseSimpleMove(game: Game, strategy: Strategy): Move {
  const options = legalIndices(game);
  if (!options.length) return "take";
  const area = zone(game.players[game.turn]);
  const randomIndex = () => options[Math.floor(Math.random() * options.length)];
  if (area === "blind") return randomIndex();

  const cards = game.players[game.turn][area];
  if (strategy !== "einfach") {
    for (const rank of new Set(options.map(i => cards[i].rank))) {
      const group = options.filter(i => cards[i].rank === rank);
      if (completesBomb(game.pile, rank, group.length)) return group.length === 1 ? group[0] : group;
    }
  }
  const { hand, open, blind } = game.players[nextSeat(game)];
  const endgame = hand.length + open.length + blind.length <= 6;

  // Ein einzelnes Ass mitnehmen, wenn sonst eine wertvolle Sonderkarte nötig wäre.
  if (!endgame && area === "hand" && game.draw.length && game.pile.length === 1 &&
      game.pile[0].rank === "A" && options.every(i => cards[i].rank !== "A")) {
    return "take";
  }

  let index: number;
  if (strategy === "einfach") {
    index = randomIndex();
  } else {
    options.sort((a, b) => discardOrder.indexOf(cards[a].rank) - discardOrder.indexOf(cards[b].rank));
    index = endgame ? bestBlock(game, cards, options) : options[0];
  }
  const group = options.filter(i => cards[i].rank === cards[index].rank);
  return group.length > 1 ? group : index;
}
