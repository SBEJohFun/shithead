import type { Reward } from "./reward.js";
import type { Card } from "./cards.js";
import { legalIndices, openExtras, type Game } from "./game.js";

// Nur öffentlich sichtbare Karten und die eigene Hand verlassen den Server.
// Der eigene Platz ist für die Darstellung immer Platz 0.
export function board(game: Game, seat: number, names: string[], avatars: string[] = []) {
  const count = game.players.length;
  const players = game.players.map((_, offset) => {
    const index = (seat + offset) % count;
    const player = game.players[index];
    return {
      name: names[index], avatar: avatars[index], hand: player.hand.length, open: player.open,
      blind: player.blind.length, place: game.finished.indexOf(index) + 1,
    };
  });
  return {
    players, hand: game.players[seat].hand, pile: game.pile, draw: game.draw.length,
    turn: (game.turn - seat + count) % count,
    choices: game.turn === seat ? legalIndices(game) : [],
    extras: game.turn === seat ? openExtras(game) : [],
    loser: game.loser === undefined ? undefined : (game.loser - seat + count) % count,
  };
}

export type Board = ReturnType<typeof board>;
// Nur die letzte Person hat keinen Eintrag in finished. Ihr Sitz ist relativ zum Betrachter.
export function revealOrder({ players, loser }: Board) {
  if (loser === undefined) return [];
  const ranked = players.map(({ name, avatar, place }, seat) => ({
    name, avatar, place: seat === loser ? players.length : place,
  }));
  const order = [3, 2, 1, 4];
  return ranked.sort((a, b) => order.indexOf(a.place) - order.indexOf(b.place));
}

export type PlayedCard = { card: Card; index: number };
export type RoomView = {
  id: string;
  revision: number;
  phase: "lobby" | "select" | "play" | "end";
  seat: number;
  names: string[];
  inviteOrigins?: string[];
  avatars: string[];
  ready: boolean[];
  message: string;
  played?: PlayedCard[];
  mirrorBomb?: boolean;
  board?: Board;
  accounts?: boolean[]; // eingeloggte Plätze (#59)
  stars?: number[]; // gewähltes Design (Sternstufe) der gezeigten Avatare (#65)
  reward?: Reward; // eigene Erfahrungspunkte nach der Partie (#63)
};

// RoomView.stars folgt der Lobby, das Spielfeld beginnt beim eigenen Sitz.
export function seatLevelsFor(room: RoomView) {
  return room.names.map((_, i) => room.stars?.[(room.seat + i) % room.names.length] ?? 0);
}

export function skipMessage(count: number) {
  return count === 1 ? " Nächster Platz setzt aus." : " Die nächsten " + count + " Plätze setzen aus.";
}
