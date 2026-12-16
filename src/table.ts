import { showOpening } from "./opening.js";
import { renderCardFace } from "./cards.js";
import { chooseOpen, chooseMove, type Strategy } from "./bot.js";
import { legalIndices, newGame, openPile, placeOpen, play, zone, type Game, type Move } from "./game.js";
import { effectiveRank } from "./rules.js";
import { beginDrag, clearMotion, fly } from "./motion.js";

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
let game: Game;
let strategy: Strategy;
let timer: number | undefined;
let busy = false;
let session = 0;

export function stopGame() {
  session++;
  window.clearTimeout(timer);
  clearMotion();
}

function showRound(visible: boolean) {
  for (const element of document.querySelectorAll<HTMLElement>("#round, #game .actions, #message")) {
    element.hidden = !visible;
  }
}

export function startGame(level: Strategy, count: number) {
  stopGame();
  const current = session;
  strategy = level;
  game = newGame(count);
  busy = true;
  showRound(false);
  const botChoices = game.players.slice(1).map(p => chooseOpen(p.hand, level));
  showOpening(game.players[0].hand, indices => {
    if (current !== session) return;
    placeOpen(game, [indices, ...botChoices]);
    showRound(true);
    void beginRound(current, count);
  });
}

async function beginRound(current: number, count: number) {
  opponents.replaceChildren();
  for (let i = 1; i <= count; i++) {
    const bot = seat.content.firstElementChild!.cloneNode(true) as HTMLElement;
    bot.querySelector("b")!.textContent = "Bot " + i;
    opponents.append(bot);
  }
  render("Die erste Karte wird aufgedeckt.");
  const card = openPile(game);
  await fly(deck.getBoundingClientRect(), pile, card);
  if (current !== session) return;
  busy = false;
  render(!legalIndices(game).length ? "Ziehe die Ablage auf deine Hand." :
    card.rank === "10" ? "Die erste 10 räumt ab." : "Ziehe eine passende Karte auf die Ablage.");
}

function cardsAt(index: number) {
  return index === 0 ? hand : opponents.children[index - 1].querySelector<HTMLElement>(".fan")!;
}

async function submit(move: Move, from?: DOMRect) {
  if (busy || game.loser !== undefined) return;
  const current = session;
  const { players, turn } = game;
  const player = players[turn];
  const who = turn === 0 ? "Du" : "Bot " + turn;
  const cards = cardsAt(turn);
  busy = true;
  playButton.disabled = takeButton.disabled = true;
  let result = "";
  if (typeof move !== "string") {
    const indices = typeof move === "number" ? [move] : move;
    const played = indices.map(i => player[zone(player)][i]);
    const [card] = played;
    const faces = cards.querySelectorAll<HTMLElement>(".card");
    const source = faces[indices[0]];
    await Promise.all(indices.map((i, k) => {
      const start = k === 0 && from ? from : faces[i].getBoundingClientRect();
      faces[i].style.visibility = "hidden";
      return fly(start, pile, played[k]);
    }));
    if (session !== current) return;
    play(game, move);
    result = who + (turn ? " spielt " : " spielst ") + played.map(c => c.label).join(", ") + ".";
    if (!game.pile.length && card.rank !== "10") {
      renderCardFace(pile, card);
      result = card.label + " passt nicht. " + who + (turn ? " nimmt auf." : " nimmst auf.");
      await fly(pile.getBoundingClientRect(), source);
    } else if (card.rank === "10") result += " Ablage entfernt.";
    else if (card.rank === "8") result += " Nächster Platz setzt aus.";
  } else if (move === "take") {
    await fly(from ?? pile.getBoundingClientRect(), cards.querySelector(".card")!);
    if (session !== current) return;
    play(game, move);
    result = who + (turn ? " nimmt auf." : " nimmst auf.");
  }
  if (session !== current) return;

  // Auch bei einem Extrazug erst vollständig nachziehen und die Animation abwarten.
  while (game.pendingDraw) {
    const start = deck.getBoundingClientRect();
    play(game, "draw");
    render(result);
    status.textContent = who + (turn ? " zieht nach" : " ziehst nach");
    const target = cardsAt(turn).querySelectorAll<HTMLElement>(".card")[player.hand.length - 1];
    target.style.visibility = "hidden";
    await fly(start, target, turn === 0 ? player.hand.at(-1) : undefined);
    if (session !== current) return;
  }
  busy = false;
  render(result);
  if (game.loser === undefined && game.turn !== 0) {
    timer = window.setTimeout(() => submit(chooseMove(game, strategy)), 690);
  }
}

// Sobald die Hand leer ist, erscheint die offene Reihe im spielbaren Kartenbereich.
function renderOpen(box: Element, index: number) {
  const row = box.querySelector<HTMLElement>(".open-row")!;
  const player = game.players[index];
  row.replaceChildren();
  if (!player.hand.length) return;
  for (const card of player.open) {
    const front = document.createElement("span");
    front.className = "card";
    front.setAttribute("role", "img");
    renderCardFace(front, card);
    row.append(front);
  }
}

function cardCount(area: keyof typeof areas, count: number) {
  return shortAreas[area] + " · " + count;
}

function renderBots() {
  game.players.forEach((bot, i) => {
    if (!i) return;
    const box = opponents.children[i - 1];
    renderOpen(box, i);
    box.classList.toggle("active", game.turn === i && game.loser === undefined);
    const area = zone(bot);
    const cards = bot[area];
    const fan = cardsAt(i);
    fan.replaceChildren();
    fan.style.setProperty("--count", String(cards.length));
    fan.setAttribute("aria-hidden", String(area !== "open"));
    box.querySelector(".card-count")!.textContent = cards.length ? cardCount(area, cards.length) :
      "Platz " + (game.finished.indexOf(i) + 1);
    for (const card of cards) {
      const face = document.createElement("div");
      face.className = area === "open" ? "card" : "card back";
      face.setAttribute("role", "img");
      face.setAttribute("aria-label", "Verdeckte Karte");
      if (area === "open") renderCardFace(face, card);
      fan.append(face);
    }
  });
}

function renderHand(choices: number[]) {
  const human = game.players[0];
  const area = zone(human);
  const count = human[area].length;
  handCount.hidden = count === 0;
  handCount.textContent = cardCount(area, count);
  hand.setAttribute("aria-label", areas[area] + " (" + count + ")");
  hand.replaceChildren();
  hand.style.setProperty("--size", String(count));
  hand.classList.toggle("many", count > 7);
  hand.classList.toggle("large", count > 15);
  human[area].forEach((card, i) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "card";
    input.value = String(i);
    input.disabled = !choices.includes(i);
    input.onchange = () => {
      if (input.checked) {
        for (const other of selected()) {
          if (other !== input && (area === "blind" || human[area][Number(other.value)].rank !== card.rank)) {
            other.checked = false;
          }
        }
      }
      updatePlayButton();
    };
    const face = document.createElement("span");
    face.className = area === "blind" ? "card back" : "card";
    face.setAttribute("aria-hidden", "true");
    if (area !== "blind") renderCardFace(face, card);
    input.setAttribute("aria-label", area === "blind" ? "Verdeckte Karte " + (i + 1) : card.label);
    label.onpointerdown = e => {
      if (busy || game.turn !== 0 || game.pendingDraw || game.loser !== undefined) return;
      beginDrag(e, {
        face, target: pile, card: area === "blind" ? undefined : card,
        drop: from => {
          if (choices.includes(i)) {
            const others = selected().filter(c => c !== input).map(c => Number(c.value));
            return submit(input.checked ? [i, ...others] : i, from);
          }
          message.textContent = "Diese Karte passt nicht auf die Ablage.";
          void fly(from, face, card, true);
        },
        reject: () => { message.textContent = "Lass die Karte über der Ablage los."; },
      });
    };
    label.append(input, face);
    hand.append(label);
  });
}

function render(result: string) {
  const { loser, turn, finished } = game;
  const active = !busy && loser === undefined && turn === 0;
  const choices = active ? legalIndices(game) : [];
  document.querySelector("#pile-count")!.textContent = String(game.pile.length);
  const top = game.pile.at(-1);
  pile.className = top ? "card" : "card empty";
  pile.textContent = "";
  delete pile.dataset.rank;
  if (top) renderCardFace(pile, top);
  else pile.setAttribute("aria-label", "Leere Ablage");
  document.querySelector("#remaining")!.textContent = String(game.draw.length);
  deck.classList.toggle("empty", !game.draw.length);
  renderBots();
  renderOpen(hand.parentElement!, 0);
  renderHand(choices);

  status.textContent = turnStatus(choices);
  message.textContent = result;
  updatePlayButton();
  takeButton.disabled = !active || !game.pile.length;
  pile.classList.toggle("takeable", !takeButton.disabled);
}

function selected() {
  return Array.from(hand.querySelectorAll<HTMLInputElement>("input:checked"));
}

function updatePlayButton() {
  const count = selected().length;
  const restart = game.loser !== undefined || game.finished.includes(0);
  playButton.disabled = busy || (!restart && !count);
  playButton.querySelector("span")!.textContent = restart ? "Neue Partie" :
    count > 1 ? count + " Karten spielen" : "Karte spielen";
}

function turnStatus(choices: number[]) {
  const { turn, loser, finished } = game;
  const place = finished.indexOf(0) + 1;
  const standing = place === 1 ? "Du hast gewonnen!" : "Du bist auf Platz " + place + ".";
  if (loser === 0) return "Du hast verloren. Bot " + finished[0] + " gewinnt!";
  if (loser !== undefined) return standing + " Bot " + loser + " verliert.";
  if (turn) return (place ? standing + " " : "") + "Bot " + turn + " ist am Zug";
  if (busy) return "Karten werden verteilt";
  if (!choices.length) return "Nimm die Ablage auf";
  const rank = effectiveRank(game.pile);
  const rule = !rank || rank === "2" ? "Freie Wahl" : rank === "7" ? "Bis einschließlich 7" : "Ab " + rank;
  return "Dein Zug · " + rule;
}

playButton.onclick = () => {
  if (game.loser !== undefined || game.finished.includes(0)) return startGame(strategy, game.players.length - 1);
  const indices = selected().map(c => Number(c.value));
  if (indices.length) submit(indices);
};
takeButton.onclick = () => submit("take");

pile.onpointerdown = e => {
  if (busy || takeButton.disabled) return;
  beginDrag(e, {
    face: pile, target: hand, card: game.pile.at(-1),
    drop: from => submit("take", from),
    reject: () => { message.textContent = "Lass die Ablage über deiner Hand los."; },
  });
};
