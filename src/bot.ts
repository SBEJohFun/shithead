import { chooseHardMove } from "./hard.js";
import { ranks, type Card } from "./cards.js";
import { legalIndices, zone, type Game, type Move } from "./game.js";
import { canPlay, effectiveRank } from "./rules.js";

export type Strategy = "einfach" | "normal" | "schwer";
type Rank = Card["rank"];

// Erst niedrige Werte abwerfen, flexible Karten für später behalten.
const discardOrder: Rank[] = ["4", "5", "6", "9", "J", "Q", "K", "A", "7", "8", "3", "2", "10"];

function bestBlock(game: Game, cards: Card[], options: number[]): number {
  const { human, bot, pile } = game;
  const visible = zone(human) === "open" ? human.open : [];
  const previous = effectiveRank(pile);

  // Bei verdeckten Karten sind alle Ränge gleich wahrscheinlich.
  // Bei offenen Karten entscheidet zuerst die Zahl der konkreten Antworten.
  function replies(on: Rank | undefined) {
    const possible = ranks.filter(rank => canPlay(rank, on)).length;
    const known = visible.filter(card => canPlay(card.rank, on)).length;
    return known * (ranks.length + 1) + possible;
  }

  function score(index: number) {
    const rank = cards[index].rank;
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

export function chooseMove(game: Game, strategy: Strategy = "einfach"): Move {
  const options = legalIndices(game);
  if (!options.length) return "take";
  const area = zone(game.bot);
  const randomIndex = () => options[Math.floor(Math.random() * options.length)];
  if (strategy === "schwer") return chooseHardMove(game, options);
  if (area === "blind") return randomIndex();

  const cards = game.bot[area];
  const { hand, open, blind } = game.human;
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
