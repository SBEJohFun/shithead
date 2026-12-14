import { deck, type Card } from "./cards.js";
import { canPlay, effectiveRank } from "./rules.js";

export type Player = { hand: Card[]; open: Card[]; blind: Card[] };
export type Game = {
  players: Player[]; // Platz 0 ist der Mensch, danach folgen die Bots in Zugreihenfolge.
  draw: Card[];
  pile: Card[];
  turn: number;
  finished: number[];
  pendingDraw?: Card["rank"]; // Effekt der gespielten Karte erst nach dem Nachziehen ausführen.
  loser?: number;
};
export type Move = number | "take" | "draw";

export function newGame(botCount = 1): Game {
  if (!Number.isInteger(botCount) || botCount < 1 || botCount > 3) {
    throw new Error("Wähle ein bis drei Bots.");
  }
  const draw = [...deck];
  for (let i = draw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [draw[i], draw[j]] = [draw[j], draw[i]];
  }
  const players = Array.from({ length: botCount + 1 }, () => ({
    hand: draw.splice(-3), open: draw.splice(-3), blind: draw.splice(-3),
  }));
  return { players, draw, pile: [], turn: 0, finished: [] };
}

// Die Startkarte gibt nur den Wert vor. Niemand überspringt den ersten Zug.
export function openPile(game: Game) {
  const card = game.draw.pop()!;
  if (card.rank !== "10") game.pile.push(card);
  return card;
}

export function zone(p: Player) {
  return p.hand.length ? "hand" : p.open.length ? "open" : "blind";
}

export function nextSeat(game: Game, seat = game.turn) {
  do {
    seat = (seat + 1) % game.players.length;
  } while (game.finished.includes(seat));
  return seat;
}

export function legalIndices(game: Game): number[] {
  if (game.loser !== undefined || game.pendingDraw) return [];
  const player = game.players[game.turn];
  const area = zone(player);
  const on = effectiveRank(game.pile);
  return player[area].flatMap((card, index) =>
    area === "blind" || canPlay(card.rank, on) ? [index] : []);
}

function finishTurn(game: Game, rank?: Card["rank"]) {
  const { turn, players, finished } = game;
  const player = players[turn];
  const out = !player.hand.length && !player.open.length && !player.blind.length;
  if (out) finished.push(turn);
  const next = nextSeat(game);
  if (finished.length === players.length - 1) {
    game.loser = next;
  } else if (rank === "8") {
    game.turn = nextSeat(game, next);
  } else if (rank !== "10" || out) {
    game.turn = next;
  }
}

export function play(game: Game, move: Move) {
  const { turn, pile, draw, players } = game;
  const player = players[turn];
  if (game.loser !== undefined) throw new Error("Die Partie ist beendet.");
  if (game.pendingDraw) {
    if (move !== "draw") throw new Error("Ziehe zuerst nach.");
    player.hand.push(draw.pop()!);
    if (player.hand.length >= 3 || !draw.length) {
      finishTurn(game, game.pendingDraw);
      delete game.pendingDraw;
    }
    return;
  }

  const choices = legalIndices(game);
  if (move === "take" && !choices.length && pile.length) {
    player.hand.push(...pile.splice(0));
    finishTurn(game);
    return;
  }
  if (typeof move !== "number" || !choices.includes(move)) {
    throw new Error("Dieser Zug ist nicht erlaubt.");
  }
  const [card] = player[zone(player)].splice(move, 1);
  const valid = canPlay(card.rank, effectiveRank(pile));
  pile.push(card);
  if (!valid) {
    // Eine verdeckte Karte lässt sich erst nach dem Aufdecken prüfen.
    player.hand.push(...pile.splice(0));
    finishTurn(game);
    return;
  }

  if (card.rank === "10") pile.length = 0;
  if (player.hand.length < 3 && draw.length) game.pendingDraw = card.rank;
  else finishTurn(game, card.rank);
}
