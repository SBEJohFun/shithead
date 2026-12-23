import { avatarLook, tableAvatars } from "./avatars.js";
import { player as account } from "./inventory.js";
import { styledAvatar, myAvatar } from "./cosmetics.js";
import { board, revealOrder, skipMessage, type Board, type PlayedCard } from "./board.js";
import { showOpening } from "./opening.js";
import { renderCardFace } from "./cards.js";
import { chooseOpen, chooseMove, type Strategy } from "./bot.js";
import { layoutHand } from "./hand.js";
import { focusCards } from "./keyboard.js";
import { blockedOpen, legalIndices, moveCards, newGame, openPile, placeOpen, play, zone, type Game, type Move } from "./game.js";
import { effectiveRank, playError } from "./rules.js";
import { beginDrag, clearMotion, fly } from "./motion.js";
import { clearEffects, showEffect } from "./effects.js";
import { playEffect } from "./play-effect.js";
import { levelMeter, showReward } from "./level.js";
import { announceReward, rewardFinish, rewardStart, type Reward } from "./reward.js";

const hand = document.querySelector<HTMLElement>("#hand")!;
const handCount = document.querySelector<HTMLElement>("#hand-count")!;
const playButton = document.querySelector<HTMLButtonElement>("#play")!;
const takeButton = document.querySelector<HTMLButtonElement>("#take")!;
const pile = document.querySelector<HTMLElement>("#pile")!;
const deck = document.querySelector<HTMLElement>(".deck")!;
const opponents = document.querySelector<HTMLElement>("#opponents")!;
const seat = document.querySelector<HTMLTemplateElement>("#bot-seat")!;
const status = document.querySelector<HTMLElement>("#status")!;
const message = document.querySelector<HTMLElement>("#message")!;
const areas = { hand: "Handkarten", open: "Offene Karten", blind: "Verdeckte Karten" };
const shortAreas = { hand: "Hand", open: "Offen", blind: "Verdeckt" };

function cardCount(area: keyof typeof areas, count: number) {
  return shortAreas[area] + " · " + count;
}

const results = document.querySelector<HTMLElement>("#results")!;
const podium = document.querySelector<HTMLOListElement>("#podium")!;
const rematch = document.querySelector<HTMLButtonElement>("#rematch")!;
const waitHost = document.querySelector<HTMLElement>("#wait-host")!;
let revealTimer: number | undefined;
let localAvatars: string[];
let game: Game;
let view: Board;
let remote: ((move: Move | "restart") => void) | undefined;
let host = false;
let strategy: Strategy;
let timer: number | undefined;
let busy = false;
let session = 0;
let remoteDrop: DOMRect[] | undefined;

export function stopGame() {
  hideResults();
  session++;
  remote = undefined;
  remoteDrop = undefined;
  window.clearTimeout(timer);
  clearMotion();
  clearEffects();
}

export function showRound(visible: boolean) {
  if (!visible) clearEffects();
  hideResults();
  for (const element of document.querySelectorAll<HTMLElement>("#round, #game .actions, #message")) {
    element.hidden = !visible;
  }
}

export function startGame(level: Strategy, count: number) {
  stopGame();
  const current = session;
  strategy = level;
  game = newGame(count);
  rewardStart(level, count);
  busy = true;
  showRound(false);
  const botChoices = game.players.slice(1).map(p => chooseOpen(p.hand, level));
  showOpening(game.players[0].hand, indices => {
    if (current !== session) return;
    placeOpen(game, [indices, ...botChoices]);
    showRound(true);
    void beginRound(current);
  });
}

let seatLevels: number[] = [];
function seats(names: string[], avatars: string[], levels: number[]) {
  seatLevels = levels;
  const mine = document.querySelector<HTMLElement>("#my-seat")!;
  mine.querySelector(".avatar")?.remove();
  mine.prepend(styledAvatar(avatars[0], levels[0]));
  mine.querySelector("b")!.textContent = names[0];
  opponents.replaceChildren();
  for (let i = 1; i < names.length; i++) {
    const bot = seat.content.firstElementChild!.cloneNode(true) as HTMLElement;
    bot.querySelector("b")!.textContent = names[i];
    bot.querySelector(".name")!.prepend(styledAvatar(avatars[i], levels[i] ?? 0));
    opponents.append(bot);
  }
}

function localNames() {
  return game.players.map((_, i) => i ? "Bot " + i : "Du");
}

export async function showRemote(
  state: Board, isHost: boolean, result: string, send: typeof remote, levels: number[], played?: PlayedCard[], mirrorBomb = false,
) {
  const effect = played?.length ? playEffect(view, played, mirrorBomb) : undefined;
  if (played?.length) {
    const current = session;
    busy = true;
    await animatePlay(view.turn, played, view.turn === 0 ? remoteDrop : undefined);
    if (session !== current) return;
  } else clearEffects();
  remoteDrop = undefined;
  const firstView = !remote;
  remote = send;
  host = isHost;
  busy = false;
  if (state.loser === undefined) showRound(true);
  if (firstView || levels.some((level, i) => level !== seatLevels[i])) {
    seats(state.players.map(p => p.name), state.players.map(p => p.avatar), levels);
  }
  paint(state, result, effect);
}

async function beginRound(current: number) {
  localAvatars = tableAvatars(myAvatar, game.players.length - 1);
  seats(localNames(), localAvatars, [avatarLook(account, myAvatar)]);
  render("Die erste Karte wird aufgedeckt.");
  const card = openPile(game);
  await fly(deck.getBoundingClientRect(), pile, card);
  if (current !== session) return;
  busy = false;
  render(!legalIndices(game).length ? "Ziehe die Ablage auf deine Hand." :
    card.rank === "10" ? "Die erste 10 räumt ab." : "Doppeltippen oder auswählen und auf die Ablage tippen.");
}

function cardsAt(index: number) {
  return index === 0 ? hand : opponents.children[index - 1].querySelector<HTMLElement>(".fan")!;
}

async function animatePlay(turn: number, played: PlayedCard[], from?: DOMRect[]) {
  clearEffects();
  const hidden = cardsAt(turn).querySelectorAll<HTMLElement>(".card");
  // play() hat die lokale Hand bereits verkürzt. Der gespeicherte Zähler entspricht noch der Anzeige.
  const handSize = view.players[turn].hand;
  const box = turn ? opponents.children[turn - 1] : hand.closest(".player")!;
  const openFaces = box.querySelectorAll<HTMLElement>(".open-row .card");
  const faces = played.map(({ index }) => currentArea(view.players[turn]) === "hand" && index >= handSize
    ? openFaces[index - handSize] : hidden[index]);
  // Alle Positionen vor den DOM-Änderungen messen.
  const starts = played.map(({ index }, k) => {
    const face = faces[k];
    const pageButton = face.parentElement?.hidden ? document.querySelector<HTMLElement>(
      index < Number(hand.dataset.first) ? "#prev-cards" : "#next-cards") : null;
    return from?.[k] ?? (pageButton ?? face).getBoundingClientRect();
  });
  await Promise.all(played.map(({ card }, k) => {
    const face = faces[k];
    face.style.visibility = "hidden";
    return fly(starts[k], pile, card, false, k * 65);
  }));
}

async function submit(move: Move, from?: DOMRect[]) {
  if (busy || view.loser !== undefined) return;
  if (remote) {
    if (view.turn !== 0) return;
    busy = true;
    playButton.disabled = takeButton.disabled = true;
    remoteDrop = from;
    remote(typeof move === "number" ? [move] : move);
    return;
  }
  const current = session;
  const { players, turn } = game;
  const player = players[turn];
  const who = turn === 0 ? "Du" : "Bot " + turn;
  const cards = cardsAt(turn);
  busy = true;
  playButton.disabled = takeButton.disabled = true;
  let result = "";
  let animation: ReturnType<typeof playEffect>;
  if (typeof move !== "string") {
    const indices = typeof move === "number" ? [move] : move;
    const played = moveCards(player, indices).map((card, k) => ({ card, index: indices[k] }));
    const card = played[0].card;
    const source = cards.querySelectorAll<HTMLElement>(".card")[indices[0]];
    animation = playEffect(view, played);
    const effect = play(game, move);
    await animatePlay(turn, played, from);
    if (session !== current) return;
    result = who + (turn ? " spielt " : " spielst ") + played.map(({ card }) => card.label).join(", ") + ".";
    if (effect === "bomb") result += " Bombe! Ablage entfernt.";
    else if (!game.pile.length && card.rank !== "10") {
      renderCardFace(pile, card);
      result = card.label + " passt nicht. " + who + (turn ? " nimmt auf." : " nimmst auf.");
      await fly(pile.getBoundingClientRect(), source);
    } else if (card.rank === "10") result += " Ablage entfernt.";
    else if (effect) result += skipMessage(effect.skips);
  } else if (move === "take") {
    clearEffects();
    const target = cards.querySelector<HTMLElement>("label:not([hidden]) .card") ?? cards.querySelector<HTMLElement>(".card")!;
    await fly(from?.[0] ?? pile.getBoundingClientRect(), target);
    if (session !== current) return;
    const withOpen = blockedOpen(player, game.pile);
    play(game, move);
    result = who + (turn ? " nimmt " : " nimmst ") +
      (withOpen ? "die Ablage und alle offenen Karten auf." : "die Ablage auf.");
  }
  if (session !== current) return;

  // Auch bei einem Extrazug erst vollständig nachziehen und die Animation abwarten.
  while (game.pendingDraw) {
    const start = deck.getBoundingClientRect();
    play(game, "draw");
    render(result, animation);
    animation = undefined;
    status.textContent = who + (turn ? " zieht nach" : " ziehst nach");
    const target = cardsAt(turn).querySelectorAll<HTMLElement>(".card")[player.hand.length - 1];
    target.style.visibility = "hidden";
    await fly(start, target, turn === 0 ? player.hand.at(-1) : undefined);
    if (session !== current) return;
  }
  busy = false;
  render(result, animation);
  if (game.loser === undefined && game.turn !== 0) {
    timer = window.setTimeout(() => submit(chooseMove(game, strategy)), 690);
  }
}

type Seat = Board["players"][number];

// Freiliegende Rückseiten folgen den offenen Karten, damit die Spielindizes gleich bleiben.
function completeRow(row: HTMLElement, player: Seat) {
  for (let i = player.open.length; i < player.blind; i++) {
    const back = document.createElement("span");
    back.className = "card back";
    back.setAttribute("aria-label", "Verdeckte Tischkarte");
    back.setAttribute("role", "img");
    row.append(back);
  }
}

// extras: offene Karten, die mit den letzten Handkarten zusammen spielbar sind (#54).
function showTableCards(row: HTMLElement, player: Seat, extras: readonly number[] = []) {
  row.replaceChildren();
  player.open.forEach((card, k) => {
    const pair = document.createElement("span");
    pair.className = "table-pair";
    const front = document.createElement("span");
    front.className = "card";
    renderCardFace(front, card);
    const value = view.hand.length + k;
    if (!extras.includes(value)) {
      front.setAttribute("role", "img");
      pair.append(front);
      row.append(pair);
      return;
    }
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "card";
    input.value = String(value);
    input.setAttribute("aria-label", card.label + " aus der offenen Reihe dazulegen");
    front.setAttribute("aria-hidden", "true");
    label.className = "extra";
    label.title = "Zusammen mit deinen letzten Handkarten ablegen";
    input.onchange = () => {
      // Offene Karten gehen nur zusammen mit der ganzen restlichen Hand.
      if (input.checked) for (const c of hand.querySelectorAll<HTMLInputElement>("input")) c.checked = true;
      updatePlayButton();
    };
    label.ondblclick = () => {
      if (busy) return;
      input.checked = true;
      void submit(selected().map(c => Number(c.value)));
    };
    label.append(input, front);
    pair.append(label);
    row.append(pair);
  });
  completeRow(row, player);
}

// Ohne Handkarten wird die Reihe im spielbaren Bereich angezeigt.
function renderOpen(box: Element, index: number) {
  const row = box.querySelector<HTMLElement>(".open-row")!;
  const player = view.players[index];
  if (player.hand) showTableCards(row, player, index ? [] : view.extras ?? []);
  else row.replaceChildren();
}

function currentArea(p: Board["players"][number]) {
  return p.hand ? "hand" : p.open.length ? "open" : "blind";
}

function renderOpponents() {
  view.players.forEach((bot, i) => {
    if (!i) return;
    const box = opponents.children[i - 1];
    renderOpen(box, i);
    box.classList.toggle("active", view.turn === i && view.loser === undefined);
    const area = currentArea(bot);
    const count = area === "open" ? bot.open.length : bot[area];
    const fan = cardsAt(i);
    fan.style.setProperty("--count", String(count));
    fan.setAttribute("aria-hidden", String(area !== "open"));
    box.querySelector(".card-count")!.textContent = count ? cardCount(area, count) : "Platz " + bot.place;

    // Rückseiten wiederverwenden. Bei einem Bereichswechsel keine offenen Werte behalten.
    if (fan.dataset.area !== area) {
      fan.replaceChildren();
      fan.dataset.area = area;
    }
    if (area === "open") return showTableCards(fan, bot);
    while (fan.childElementCount > count) fan.lastElementChild!.remove();
    for (let k = 0; k < count; k++) {
      let face = fan.children[k] as HTMLElement | undefined;
      if (!face) {
        face = document.createElement("div");
        face.className = "card back";
        fan.append(face);
      }
      face.style.visibility = "";
    }
  });
}

function renderHand(choices: number[]) {
  const human = view.players[0];
  const area = currentArea(human);
  const cards = area === "blind" ? Array<null>(human.blind).fill(null) :
    area === "hand" ? view.hand : human.open;
  handCount.hidden = !cards.length;
  handCount.textContent = cardCount(area, cards.length);
  hand.setAttribute("aria-label", areas[area] + " (" + cards.length + ")");
  hand.replaceChildren();
  hand.classList.toggle("many", cards.length > 7);
  // Nur aufeinanderfolgende Zeigerklicks derselben Hand zählen. Tastaturklicks haben detail 0.
  let last: { index: number; time: number } | undefined;
  cards.forEach((card, i) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "card";
    input.value = String(i);
    input.disabled = !choices.includes(i);
    input.onchange = () => {
      if (status.classList.contains("invalid")) {
        status.classList.remove("invalid");
        status.textContent = turnStatus(choices);
      }
      if (input.checked) {
        for (const other of selected()) {
          if (other !== input && (!card || (cards[Number(other.value)] ?? view.players[0].open[Number(other.value) - cards.length])?.rank !== card.rank)) {
            other.checked = false;
          }
        }
      } else for (const extra of mySeat().querySelectorAll<HTMLInputElement>(".extra input")) extra.checked = false;
      updatePlayButton();
    };
    const face = document.createElement("span");
    face.className = area === "blind" ? "card back" : "card";
    face.setAttribute("aria-hidden", "true");
    if (card) renderCardFace(face, card);
    input.setAttribute("aria-label", card?.label ?? "Verdeckte Karte " + (i + 1));
    const explain = () => {
      if (!card || busy || view.turn !== 0 || view.loser !== undefined) return;
      const error = playError(card, view.pile);
      if (!error) return;
      status.classList.add("invalid");
      status.textContent = error + (choices.length ? "" : " " + turnStatus(choices));
    };
    if (input.disabled) label.onclick = explain;
    input.onclick = event => {
      if (!event.detail || busy) {
        last = undefined;
        return;
      }
      if (last?.index === i && event.timeStamp - last.time <= 400) {
        last = undefined;
        // Der zweite Klick schaltet das Kontrollkästchen erneut um.
        const group = selected().filter(c => c !== input && card && cards[Number(c.value)]?.rank === card.rank);
        void submit([i, ...group.map(c => Number(c.value))]);
      } else {
        last = { index: i, time: event.timeStamp };
      }
    };
    label.onpointerdown = e => {
      if (busy || view.turn !== 0 || view.loser !== undefined) return;
      if (last?.index !== i) last = undefined;
      const others = input.checked ? selected().filter(c => c !== input) : [];
      const indices = [i, ...others.map(c => Number(c.value))];
      beginDrag(e, {
        face, target: pile, card: card ?? undefined,
        group: others.map(c => ({
          face: c.nextElementSibling as HTMLElement, card: cards[Number(c.value)] ?? undefined,
        })),
        drop: (from, starts) => {
          last = undefined;
          if (choices.includes(i)) return submit(indices, starts);
          explain();
          void fly(from, face, card ?? undefined, true);
        },
        reject: () => {
          last = undefined;
          message.textContent = "Lass die Karte über der Ablage los.";
        },
      });
    };
    if (area === "open") label.className = "table-pair";
    label.append(input, face);
    hand.append(label);
  });
  if (area === "open") completeRow(hand, human);
  layoutHand(choices[0] ?? 0);
}

function render(result: string, animation?: ReturnType<typeof playEffect>) {
  paint(board(game, 0, localNames(), localAvatars), result, animation);
}

function pileHint(cards: Board["pile"]) {
  const top = cards.at(-1)?.rank;
  if (top !== "3" && top !== "7" && top !== "8") return "";
  const rank = effectiveRank(cards);
  if (!rank) return "Freie Wahl";
  if (rank === "2") return "2 gilt weiter\nFreie Wahl";
  const limit = rank === "7" ? "Höchstens 7" : "Mindestens " + rank;
  return top === "3" ? rank + " gilt weiter\n" + limit : limit;
}

const rewardBox = results.querySelector<HTMLElement>(".reward")!;
let pendingReward: Reward | undefined;

// Punkte erst nach dem letzten Platz zeigen, damit sie den Ausgang nicht verraten.
document.addEventListener("reward", event => {
  if (results.hidden) return;
  const reward = (event as CustomEvent<Reward>).detail;
  if (rematch.disabled) pendingReward = reward;
  else showReward(rewardBox, reward);
});

function hideResults() {
  pendingReward = undefined;
  rewardBox.hidden = true;
  rewardBox.replaceChildren();
  window.clearTimeout(revealTimer);
  results.hidden = true;
  podium.replaceChildren();
}

function showResults() {
  if (!results.hidden) return; // Wiederverbinden darf die laufende Ehrung nicht neu starten.
  showRound(false);
  results.hidden = false;
  results.querySelector("h2")!.focus({ preventScroll: true });
  const spectator = !!remote && !host;
  const current = session;
  let revealed = false;
  let waiting = !remote;
  let note = "Wertung wird geladen …";
  function displayResult() {
    if (!revealed || session !== current || results.hidden) return;
    rematch.disabled = waiting;
    if (pendingReward) showReward(rewardBox, pendingReward);
    else if (!remote) {
      rewardBox.replaceChildren(note);
      if (account) rewardBox.append(levelMeter(account.level, account.xp));
      rewardBox.hidden = false;
    }
  }
  if (!remote) void rewardFinish([...game.finished, game.loser!].indexOf(0) + 1).then(result => {
    if (session !== current || results.hidden) return;
    waiting = false;
    if (typeof result === "string") note = result;
    else announceReward(result);
    displayResult();
  });
  rematch.hidden = spectator;
  rematch.disabled = true;
  waitHost.hidden = !spectator;
  const entries = revealOrder(view).map(({ name, avatar, place }) => {
    const entry = document.createElement("li");
    entry.dataset.place = String(place);
    const rank = document.createElement("strong");
    rank.textContent = String(place);
    rank.setAttribute("aria-label", "Platz " + place);
    const label = document.createElement("bdi");
    label.textContent = name;
    const seat = view.players.findIndex(p => (p.place || view.players.length) === place);
    entry.append(rank, styledAvatar(avatar, seatLevels[seat] ?? 0, true), label);
    podium.append(entry);
    return entry;
  });

  function reveal(index: number) {
    entries[index].classList.add("revealed");
    if (index + 1 < entries.length) {
      revealTimer = window.setTimeout(() => reveal(index + 1), 1050);
    } else {
      revealed = true;
      displayResult();
    }
  }
  revealTimer = window.setTimeout(() => reveal(0), 300);
}

function paint(state: Board, result: string, animation?: ReturnType<typeof playEffect>) {
  view = state;
  if (view.loser !== undefined) return showResults();
  const active = !busy && view.turn === 0;
  const choices = active ? view.choices : [];
  document.querySelector("#pile-count")!.textContent = String(view.pile.length);
  document.querySelector("#pile-rule")!.textContent = pileHint(view.pile);
  const top = view.pile.at(-1);
  pile.className = top ? "card" : "card empty";
  pile.textContent = "";
  delete pile.dataset.rank;
  delete pile.dataset.suit;
  if (top) renderCardFace(pile, top);
  else pile.setAttribute("aria-label", "Leere Ablage");
  document.querySelector("#remaining")!.textContent = String(view.draw);
  deck.classList.toggle("empty", !view.draw);
  document.querySelector("#my-seat")!.classList.toggle("active", active);
  renderOpponents();
  renderOpen(hand.closest(".player")!, 0);
  renderHand(choices);

  status.classList.remove("invalid");
  status.textContent = turnStatus(choices);
  message.textContent = result;
  updatePlayButton();
  takeButton.disabled = !active || !view.pile.length;
  const required = !takeButton.disabled && !choices.length;
  takeButton.classList.toggle("required", required);
  takeButton.querySelector("span")!.textContent = required ? "Jetzt aufnehmen" : "Stapel aufnehmen";
  pile.classList.toggle("takeable", !takeButton.disabled);
  if (active || canRestart()) focusCards();
  if (animation) showEffect(animation.rank, animation.skipped, animation.element, animation.previous, animation.bombCard, animation.fromRight);
}

function mySeat() {
  return hand.closest(".player")!;
}

function selected() {
  return Array.from(mySeat().querySelectorAll<HTMLInputElement>("input[name=card]:checked"));
}

function canRestart() {
  return !remote && view.players[0].place > 0;
}

function updatePlayButton() {
  const count = selected().length;
  const restart = canRestart();
  playButton.disabled = busy || (!restart && !count);
  pile.classList.toggle("ready", count > 0 && !busy);
  pile.title = count ? "Auswahl hier ablegen" : "Ablagestapel";
  playButton.querySelector("span")!.textContent = restart ? "Neue Partie" :
    count > 1 ? count + " Karten spielen" : "Karte spielen";
}

function turnStatus(choices: number[]) {
  const { turn, players } = view;
  const place = players[0].place;
  const standing = place === 1 ? "Du hast gewonnen!" : "Du bist auf Platz " + place + ".";
  if (turn) return (place ? standing + " " : "") + players[turn].name + " ist am Zug";
  if (busy) return "Karten werden verteilt";
  if (!choices.length && currentArea(players[0]) === "open") return "Nimm die Ablage und alle offenen Karten auf.";
  if (!choices.length) return "Nimm die Ablage auf";
  const rank = effectiveRank(view.pile);
  const rule = !rank || rank === "2" ? "Freie Wahl" : rank === "7" ? "Bis einschließlich 7" : "Ab " + rank;
  return "Dein Zug · " + rule;
}

function restart() {
  if (remote) return remote("restart");
  startGame(strategy, view.players.length - 1);
}

rematch.onclick = restart;
playButton.onclick = () => canRestart() ? restart() : playSelection();
function playSelection() {
  if (busy || view.turn !== 0) return;
  const indices = selected().map(c => Number(c.value));
  if (indices.length) void submit(indices);
}
pile.onclick = playSelection;
takeButton.onclick = () => submit("take");

pile.onpointerdown = e => {
  if (busy || takeButton.disabled) return;
  beginDrag(e, {
    face: pile, target: hand, card: view.pile.at(-1),
    drop: from => submit("take", [from]),
    reject: () => { message.textContent = "Lass die Ablage über deiner Hand los."; },
  });
};
