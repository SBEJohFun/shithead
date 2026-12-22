import { randomBytes } from "node:crypto";
import { avatarId } from "./dist/src/avatars.js";
import { allowedAvatar, avatarLook } from "./accounts.mjs";
import { board, skipMessage } from "./dist/src/board.js";
import { blockedOpen, moveCards, newGame, openPile, placeOpen, play, zone } from "./dist/src/game.js";

const key = () => randomBytes(24).toString("base64url");
const rooms = new Map();
const ttl = 2 * 60 * 60 * 1000;
let rewarder; // vergibt Punkte an eingeloggte Spieler (#63), vom Server gesetzt

export function setRewarder(fn) {
  rewarder = fn;
}

export class RoomError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Gäste spielen immer mit dem ersten Waldclub-Avatar (#62). Eingeloggte Spieler brauchen einen
// Startavatar und zeigen nur freigeschaltete Avatare, ohne Angabe ihre Auswahl am Account (#61).
// Fehler nie mit 403, sonst verlässt der Browser den Raum.
export const guestAvatar = "A1";

function checkedAvatar(value, user) {
  if (value !== undefined && value !== avatarId(value)) throw new RoomError("Ungültiger Avatar.");
  if (!user) return guestAvatar;
  if (!user.starter) throw new RoomError("Wähle zuerst deinen Startavatar.");
  value ??= allowedAvatar(user, user.selection.avatar) ? user.selection.avatar : user.starter;
  if (!allowedAvatar(user, value)) throw new RoomError("Dieser Avatar ist noch nicht freigeschaltet.");
  return value;
}

// Eingeloggte Spieler (#59) treten immer unter ihrem Benutzernamen an.
function nameFor(name, players, user) {
  const value = user ? user.name : typeof name === "string" ? name.trim() : "";
  if (!value || value.length > 20 || /[\x00-\x1f]/.test(value)) {
    throw new RoomError("Wähle einen Namen mit 1 bis 20 Zeichen.");
  }
  if (players.some(p => p.name.toLowerCase() === value.toLowerCase())) {
    throw new RoomError("Dieser Name ist schon vergeben.");
  }
  return value;
}

// Mitgespielte offene Karten (Index ab handSize) sind öffentlich, Handpositionen nicht.
function hidePositions(room, seat) {
  let hidden = 0;
  return room.played?.map(({ card, index }) => ({
    card, index: seat === room.actor || room.openPlay || index >= room.handSize ? index : hidden++,
  }));
}

function view(room, seat) {
  const { id, revision, players, game, message } = room;
  const names = players.map(p => p.name);
  const avatars = players.map(p => p.avatar);
  const accounts = players.map(p => Boolean(p.user));
  // Gewähltes Design (Sternstufe) des gezeigten Avatars (#65), für Gäste 0.
  const stars = players.map(p => avatarLook(p.user, p.avatar));
  return {
    id, revision, seat, names, avatars, accounts, stars, message,
    reward: room.rewards?.[seat],
    // Verdeckte Hände verraten auch nach dem Zug keine Kartenpositionen.
    played: hidePositions(room, seat),
    mirrorBomb: room.mirrorBomb,
    ready: players.map(p => !!p.selection),
    phase: !game ? "lobby" : game.choosing ? "select" : game.loser === undefined ? "play" : "end",
    board: game ? board(game, seat, names, avatars) : undefined,
  };
}

function submit(room, seat, request) {
  const { game, players } = room;
  const person = players[seat];
  if (request.action === "avatar") {
    if (game) throw new RoomError("Ab Spielbeginn bleibt dein Avatar fest.", 409);
    if (request.avatar !== avatarId(request.avatar)) throw new RoomError("Ungültiger Avatar.");
    if (!person.user) throw new RoomError("Avatare wählen kannst du mit einem Account.");
    person.avatar = checkedAvatar(request.avatar, person.user);
    return;
  }
  if (request.action === "select") {
    const pick = request.indices;
    if (!game?.choosing || person.selection || !Array.isArray(pick) || pick.length !== 3 ||
        new Set(pick).size !== 3 || !pick.every(i => Number.isInteger(i) && i >= 0 && i < 6)) {
      throw new RoomError("Wähle drei verschiedene Startkarten.");
    }
    person.selection = pick;
    if (players.every(p => p.selection)) {
      placeOpen(game, players.map(p => p.selection));
      openPile(game);
      room.message = "Alle Tischkarten sind aufgedeckt.";
    }
    return;
  }
  if (request.revision !== room.revision) throw new RoomError("Der Spielstand hat sich geändert.", 409);
  if (request.action === "start") {
    if (seat !== 0 || players.length < 2 || (game && game.loser === undefined)) {
      throw new RoomError("Nur der Gastgeber kann mit mindestens zwei Personen starten.");
    }
    room.game = newGame(players.length - 1);
    for (const p of players) delete p.selection;
    room.message = "";
    delete room.played;
    delete room.mirrorBomb;
    delete room.rewards;
    return;
  }
  if (request.action !== "move" || !game || game.choosing ||
      game.loser !== undefined || game.turn !== seat) {
    throw new RoomError("Du bist nicht am Zug.", 409);
  }
  const move = request.move;
  const player = game.players[seat];
  const area = zone(player);
  const size = player[area].length + (area === "hand" ? player.open.length : 0);
  if (move !== "take" && (!Array.isArray(move) || !move.length || move.length > 4 ||
      !move.every(i => Number.isInteger(i) && i >= 0 && i < size))) {
    throw new RoomError("Ungültige Kartenauswahl.");
  }
  const openPlay = zone(player) === "open";
  const handSize = player.hand.length;
  const withOpen = move === "take" && blockedOpen(player, game.pile);
  const played = move === "take" ? [] : moveCards(player, move);
  let effect;
  try {
    effect = play(game, move);
  } catch (error) {
    throw new RoomError(error.message);
  }
  // Ein Wurf pro bestätigter Bombe, identisch für alle Plätze und spätere Abfragen.
  room.mirrorBomb = effect === "bomb" ? Math.random() < .5 : undefined;
  room.actor = seat;
  room.openPlay = openPlay;
  room.handSize = handSize;
  room.played = played.map((card, i) => ({ card, index: move[i] }));
  while (game.pendingDraw) play(game, "draw");
  if (game.loser !== undefined && rewarder) {
    const order = [...game.finished, game.loser];
    room.rewards = players.map((p, i) => p.user ? rewarder(p.user, order.indexOf(i) + 1, players.length) : undefined);
  }
  room.message = person.name + (played.length
    ? " spielt " + played.map(c => c.label).join(", ") + "." : " nimmt den Stapel auf.");
  if (withOpen) room.message = person.name + " nimmt die Ablage und alle offenen Karten auf.";
  else if (effect === "bomb") room.message += " Bombe! Ablage entfernt.";
  else if (played[0]?.rank === "10") room.message += " Ablage entfernt.";
  else if (played.length && !game.pile.length) room.message += " Karte passt nicht. Stapel aufgenommen.";
  else if (effect) room.message += skipMessage(effect.skips);
}

// Laufende Partien mit Aktivität in den letzten zehn Minuten. Die Deploy-Action wartet,
// bis keine mehr läuft, damit ein Neustart niemandem die Runde abbricht.
export function activeGames(now = Date.now()) {
  let count = 0;
  for (const room of rooms.values()) {
    if (room.game && room.game.loser === undefined && now - room.updated < 10 * 60 * 1000) count++;
  }
  return count;
}

export function expireRooms(now = Date.now()) {
  for (const [id, room] of rooms) if (now - room.updated >= ttl) rooms.delete(id);
}

// Pro Aktion synchron validieren und anwenden. Kein Client liefert einen Spielstand.
// user ist der angemeldete Account (#59) oder undefined.
export function handle(request, token, user) {
  if (!request || typeof request !== "object") throw new RoomError("Ungültige Anfrage.");
  const { action, id, name } = request;
  if (action === "create") {
    if (rooms.size >= 500) throw new RoomError("Der Server ist ausgelastet.", 503);
    const host = { name: nameFor(name, [], user), user, avatar: checkedAvatar(request.avatar, user), token: key() };
    const room = { id: key(), players: [host], revision: 1, updated: Date.now(), message: "" };
    rooms.set(room.id, room);
    return { token: host.token, room: view(room, 0) };
  }
  const room = rooms.get(id);
  if (!room) throw new RoomError("Raum nicht gefunden oder abgelaufen.", 404);
  if (action === "join") {
    if (room.game || room.players.length >= 4) throw new RoomError("Der Raum ist voll oder die Partie läuft bereits.");
    const player = { name: nameFor(name, room.players, user), user, avatar: checkedAvatar(request.avatar, user), token: key() };
    room.players.push(player);
    room.updated = Date.now();
    room.revision++;
    return { token: player.token, room: view(room, room.players.length - 1) };
  }
  const seat = room.players.findIndex(p => p.token === token);
  if (seat < 0) throw new RoomError("Bitte tritt dem Raum erneut bei.", 403);
  if (action === "leave" && !room.game) {
    room.players.splice(seat, 1);
    if (!room.players.length) rooms.delete(id);
  } else if (action !== "state") {
    submit(room, seat, request);
  }
  room.updated = Date.now();
  if (action !== "state") room.revision++;
  if (action === "leave") return {};
  return { room: view(room, seat) };
}
