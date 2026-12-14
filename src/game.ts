import { createMemory, recordClear, recordPlay, recordTake, type Memory } from "./memory.js";
import { deck, type Card } from "./cards.js";
import { canPlay, effectiveRank } from "./rules.js";

export type Player = { hand: Card[]; open: Card[]; blind: Card[] };
export type Seat = "human" | "bot";
export type Game = {
  memory: Memory;
  human: Player;
  bot: Player;
  draw: Card[];
  pile: Card[];
  turn: Seat;
  winner?: Seat;
};

export function newGame(): Game {
  const draw = [...deck];
  for (let i = draw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [draw[i], draw[j]] = [draw[j], draw[i]];
  }
  const deal = (): Player => ({
    hand: draw.splice(-3), open: draw.splice(-3), blind: draw.splice(-3),
  });
  return { memory: createMemory(), human: deal(), bot: deal(), draw, pile: [], turn: "human" };
}

export function zone(p: Player) {
  return p.hand.length ? "hand" : p.open.length ? "open" : "blind";
}

export function legalIndices(game: Game): number[] {
  if (game.winner) return [];
  const player = game[game.turn];
  const area = zone(player);
  const on = effectiveRank(game.pile);
  return player[area].flatMap((card, index) =>
    area === "blind" || canPlay(card.rank, on) ? [index] : []);
}

export type Move = number | readonly number[] | "take";

export function play(game: Game, move: Move): string {
  const { turn, pile, draw } = game;
  const player = game[turn];
  const next = turn === "human" ? "bot" : "human";
  if (game.winner) throw new Error("Die Partie ist beendet.");

  function take() {
    if (zone(player) === "open") {
      for (const card of player.open) game.memory.seenOpen.add(card.id);
    }
    recordTake(game.memory, turn, pile);
    player.hand.push(...pile.splice(0));
    game.turn = next;
    return turn === "human" ? "Du nimmst auf." : "Der Bot nimmt auf.";
  }

  if (move === "take") {
    if (!pile.length) throw new Error("Die Ablage ist leer.");
    return take();
  }

  const area = zone(player);
  const indices = typeof move === "number" ? [move] : [...move];
  const choices = legalIndices(game);
  if (!indices.length || new Set(indices).size !== indices.length ||
      (area === "blind" && indices.length !== 1) ||
      !indices.every(i => choices.includes(i))) {
    throw new Error("Ungültige Kartenauswahl.");
  }
  const cards = indices.map(i => player[area][i]);
  const [card] = cards;
  if (!cards.every(c => c.rank === card.rank)) {
    throw new Error("Alle Karten müssen denselben Wert haben.");
  }

  // Erst vollständig prüfen, dann von hinten entfernen, damit die Indizes stimmen.
  const valid = canPlay(card.rank, effectiveRank(pile));
  for (const i of indices.sort((a, b) => b - a)) player[area].splice(i, 1);
  recordPlay(game.memory, turn, cards);
  pile.push(...cards);
  if (!valid) return card.label + " passt nicht. " + take();

  const rank = card.rank;
  if (rank === "10") {
    recordClear(game.memory, pile);
    pile.length = 0;
  }
  while (player.hand.length < 3 && draw.length) player.hand.push(draw.pop()!);

  if (!player.hand.length && !player.open.length && !player.blind.length) {
    game.winner = turn;
  } else if (rank !== "8" && rank !== "10") {
    game.turn = next;
  }
  const action = turn === "human" ? "Du spielst " : "Der Bot spielt ";
  const effect = rank === "10" ? " Ablage entfernt." :
    rank === "8" ? (next === "human" ? " Du setzt aus." : " Der Bot setzt aus.") : "";
  return action + cards.map(c => c.label).join(", ") + "." + (game.winner ? "" : effect);
}
