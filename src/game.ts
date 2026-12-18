import { observe, createMemory, recordClear, recordPlay, recordTake, type Memory } from "./memory.js";
import { deck, type Card } from "./cards.js";
import { canPlay, completesBomb, effectiveRank, playError, sortHand } from "./rules.js";

export type Player = { hand: Card[]; open: Card[]; blind: Card[] };
type TurnEffect = { rank: Card["rank"]; skips: number };
export type Game = {
  choosing: boolean;
  memory: Memory;
  players: Player[]; // Platz 0 ist der Mensch, danach folgen die Bots in Zugreihenfolge.
  draw: Card[];
  pile: Card[];
  turn: number;
  finished: number[];
  pendingDraw?: TurnEffect; // Effekt der gespielten Karte erst nach dem Nachziehen ausführen.
  loser?: number;
};
export type Move = number | readonly number[] | "take" | "draw";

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
    hand: draw.splice(-6), open: [], blind: draw.splice(-3),
  }));
  return { choosing: true, memory: createMemory(), players, draw, pile: [], turn: 0, finished: [] };
}

// Alle wählen gleichzeitig. Erst nach vollständiger Prüfung werden die Karten sichtbar.
export function placeOpen(game: Game, selections: readonly (readonly number[])[]) {
  if (!game.choosing || selections.length !== game.players.length) {
    throw new Error("Für jeden Platz ist genau eine Auswahl erforderlich.");
  }
  const choices = game.players.map((player, seat) => {
    const indices = selections[seat];
    if (!indices || indices.length !== 3 || new Set(indices).size !== 3 ||
        !indices.every(i => Number.isInteger(i) && i >= 0 && i < player.hand.length)) {
      throw new Error("Wähle drei unterschiedliche Karten aus deiner Hand.");
    }
    return indices.map(i => player.hand[i]);
  });
  game.players.forEach((player, seat) => {
    player.open = choices[seat];
    player.hand = player.hand.filter(card => !player.open.includes(card));
    for (const card of player.open) game.memory.seenOpen.add(card.id);
  });
  game.choosing = false;
}

// Die Startkarte gibt nur den Wert vor. Niemand überspringt den ersten Zug.
export function openPile(game: Game) {
  if (game.choosing) throw new Error("Wähle zuerst die Tischkarten.");
  const card = game.draw.pop()!;
  if (card.rank === "10") recordClear(game.memory, [card]);
  else game.pile.push(card);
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

// Jeder aktive Gegner setzt höchstens einmal aus. Fertige Plätze zählen nicht.
export function afterSkips(game: Game, skips: number) {
  let seat = nextSeat(game);
  for (let i = 0; i < skips && seat !== game.turn; i++) seat = nextSeat(game, seat);
  return seat;
}

// Nur eine erzwungene Aufnahme räumt die blockierte offene Reihe ab.
export function blockedOpen(player: Player, pile: readonly Card[]) {
  if (zone(player) !== "open") return false;
  const on = effectiveRank(pile);
  return !player.open.some(card => canPlay(card.rank, on));
}

export function legalIndices(game: Game): number[] {
  if (game.choosing || game.loser !== undefined || game.pendingDraw) return [];
  const player = game.players[game.turn];
  const area = zone(player);
  if (area === "blind") return Array.from({ length: player.blind.length }, (_, i) => i);
  const on = effectiveRank(game.pile);
  return player[area].flatMap((card, index) =>
    canPlay(card.rank, on) ? [index] : []);
}

// Ohne Nachziehstapel dürfen die letzten Handkarten offene Karten desselben Werts
// mitnehmen. Diese stehen im Zug hinter der Hand: Index hand.length + offene Position.
export function openExtras(game: Game): number[] {
  if (game.choosing || game.loser !== undefined || game.pendingDraw || game.draw.length) return [];
  const { hand, open } = game.players[game.turn];
  const rank = hand[0]?.rank;
  if (!rank || hand.some(c => c.rank !== rank) || !canPlay(rank, effectiveRank(game.pile))) return [];
  return open.flatMap((card, i) => card.rank === rank ? [hand.length + i] : []);
}

// Karten eines Zugs in Zugreihenfolge, auch mit mitgespielten offenen Karten.
export function moveCards(player: Player, indices: readonly number[]) {
  const area = zone(player);
  return indices.map(i => area === "hand" && i >= player.hand.length
    ? player.open[i - player.hand.length] : player[area][i]);
}

function finishTurn(game: Game, effect?: TurnEffect) {
  const { turn, players, finished } = game;
  const player = players[turn];
  const out = !player.hand.length && !player.open.length && !player.blind.length;
  if (out) finished.push(turn);
  if (finished.length === players.length - 1) {
    game.loser = nextSeat(game);
  } else if (effect?.rank !== "10" || out) {
    game.turn = afterSkips(game, effect?.skips ?? 0);
  }
}

export function play(game: Game, move: Move) {
  return applyMove(game, move, true);
}

// Nur für die Suche auf einer eigenen, aus sichtbaren Informationen erzeugten Kopie.
// Dieselben Regeln wie am Tisch, ohne die Beobachtungen der echten Partie zu verändern.
export function simulate(game: Game, move: Move) {
  applyMove(game, move, false);
  while (game.pendingDraw) applyMove(game, "draw", false);
}

function applyMove(game: Game, move: Move, remember: boolean) {
  const { turn, pile, draw, players } = game;
  const player = players[turn];
  if (game.choosing) throw new Error("Wähle zuerst die Tischkarten.");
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

  function take() {
    if (remember && zone(player) === "open") {
      for (const card of player.open) game.memory.seenOpen.add(card.id);
    }
    if (blockedOpen(player, pile)) pile.push(...player.open.splice(0));
    if (remember) recordTake(game.memory, turn, pile);
    player.hand.push(...pile.splice(0));
    sortHand(player.hand);
    finishTurn(game);
  }

  if (move === "take") {
    if (!pile.length) throw new Error("Die Ablage ist leer.");
    if (remember) observe(game, effectiveRank(pile), []);
    return take();
  }

  if (move === "draw") throw new Error("Kein Nachziehen ausstehend.");
  const area = zone(player);
  const indices = typeof move === "number" ? [move] : [...move];
  const extra = area === "hand" ? player.open.length : 0;
  if (!indices.length || new Set(indices).size !== indices.length ||
      (area === "blind" && indices.length !== 1) ||
      !indices.every(i => Number.isInteger(i) && i >= 0 && i < player[area].length + extra)) {
    throw new Error("Ungültige Kartenauswahl.");
  }
  const fromOpen = indices.filter(i => area === "hand" && i >= player.hand.length);
  if (fromOpen.length && (draw.length || player.hand.some((_, i) => !indices.includes(i)))) {
    throw new Error("Offene Karten erst mit den letzten Handkarten und leerem Nachziehstapel.");
  }
  const cards = moveCards(player, indices);
  const [card] = cards;
  if (!cards.every(c => c.rank === card.rank)) {
    throw new Error("Alle Karten müssen denselben Wert haben.");
  }

  const error = playError(card, pile);
  if (area !== "blind" && error) throw new Error(error);

  // Erst vollständig prüfen, dann von hinten entfernen, damit die Indizes stimmen.
  const valid = !error;
  if (remember) observe(game, effectiveRank(pile), cards);
  for (const i of fromOpen.sort((a, b) => b - a)) player.open.splice(i - player.hand.length, 1);
  for (const i of indices.filter(i => !fromOpen.includes(i)).sort((a, b) => b - a)) player[area].splice(i, 1);
  if (remember) recordPlay(game.memory, turn, cards);
  const bomb = valid && completesBomb(pile, card.rank, cards.length);
  pile.push(...cards);
  if (!valid) return take();

  // Eine Bombe übernimmt den Effekt der 10, auch bei vier Achten.
  const rank = bomb ? "10" : card.rank;
  const skips = rank === "8" ? Math.min(cards.length, players.length - game.finished.length - 1) : 0;
  const effect = { rank, skips };
  if (rank === "10") {
    if (remember) recordClear(game.memory, pile);
    pile.length = 0;
  }
  if (player.hand.length < 3 && draw.length) game.pendingDraw = effect;
  else finishTurn(game, effect);
  if (bomb) return "bomb" as const;
  if (skips && game.loser === undefined) return { skips };
}
