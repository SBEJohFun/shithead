import { sets } from "./avatars.js";
import type { Board, PlayedCard, RoomView } from "./board.js";
import { completesBomb, playError } from "./rules.js";

// Beide Kristall-Sternmotive gehören zur selben Avatargruppe.
const elements = new Map(sets.flatMap(({title, avatars}) =>
  avatars.map(({id}) => [id, title] as const)));

// Nur den gerade bestätigten Zug animieren, nie einen alten Stand nach Verbindungsabbruch.
export function livePlay(before: RoomView | undefined, next: RoomView, recovering: boolean) {
  if (!recovering && before?.phase === "play" && next.revision === before.revision + 1) {
    return next.played;
  }
}

// Vor play() auswerten: Die lokale Ansicht teilt sich die Ablage mit dem Spiel.
export function playEffect({ turn, players, pile }: Board, played: PlayedCard[], mirrorBomb?: boolean) {
  const card = played[0]?.card;
  if (!card || playError(card, pile)) return;
  const rank = completesBomb(pile, card.rank, played.length) ? "bomb" : card.rank;
  if (!["2", "3", "7", "8", "10", "bomb"].includes(rank)) return;

  const skipped: number[] = [];
  if (rank === "8") {
    // Plätze sind bereits relativ zum Betrachter. Jeden aktiven Gegner höchstens einmal treffen.
    for (let offset = 1; offset < players.length && skipped.length < played.length; offset++) {
      const seat = (turn + offset) % players.length;
      if (!players[seat].place) skipped.push(seat);
    }
  }
  const element = rank === "bomb" ? elements.get(players[turn].avatar) ?? "Waldclub" : undefined;
  const fromRight = element === "Verdant" && (mirrorBomb ?? Math.random() < .5);
  return { rank, skipped, element, fromRight, previous: rank === "3" ? pile.at(-1) : undefined,
    bombCard: element ? played.at(-1)?.card : undefined };
}
