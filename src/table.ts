import { renderCardFace } from "./cards.js";
import { chooseMove, type Strategy } from "./bot.js";
import { legalIndices, newGame, openPile, play, zone, type Game, type Move } from "./game.js";
import { effectiveRank } from "./rules.js";
import { beginDrag, clearMotion, fly } from "./motion.js";

const hand = document.querySelector<HTMLElement>("#hand")!;
const playButton = document.querySelector<HTMLButtonElement>("#play")!;
const takeButton = document.querySelector<HTMLButtonElement>("#take")!;
const pile = document.querySelector<HTMLElement>("#pile")!;
const deck = document.querySelector<HTMLButtonElement>(".deck")!;
const opponents = document.querySelector<HTMLElement>("#opponents")!;
const seat = document.querySelector<HTMLTemplateElement>("#bot-seat")!;
const status = document.querySelector<HTMLElement>("#status")!;
const message = document.querySelector<HTMLElement>("#message")!;
const areas = { hand: "Handkarten", open: "Offene Karten", blind: "Verdeckte Karten" };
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

export async function startGame(level: Strategy, count: number) {
  stopGame();
  const current = session;
  strategy = level;
  game = newGame(count);
  busy = true;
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
  playButton.disabled = takeButton.disabled = deck.disabled = true;
  let result = "";
  if (typeof move === "number") {
    const card = player[zone(player)][move];
    const source = cards.querySelectorAll<HTMLElement>(".card")[move];
    const start = from ?? source.getBoundingClientRect();
    source.style.visibility = "hidden";
    await fly(start, pile, card);
    if (session !== current) return;
    play(game, move);
    result = who + (turn ? " spielt " : " spielst ") + card.label + ".";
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
  } else {
    const start = from ?? deck.getBoundingClientRect();
    play(game, "draw");
    result = who + (turn ? " zieht nach." : " ziehst nach.");
    render(result);
    status.textContent = who + (turn ? " zieht nach" : " ziehst nach");
    const target = cardsAt(turn).querySelectorAll<HTMLElement>(".card")[player.hand.length - 1];
    target.style.visibility = "hidden";
    await fly(start, target, turn === 0 ? player.hand.at(-1) : undefined);
  }
  if (session !== current) return;
  busy = false;
  render(result);
  if (game.loser === undefined && game.turn !== 0) {
    timer = window.setTimeout(() => submit(chooseMove(game, strategy)), game.pendingDraw ? 120 : 690);
  }
}

function renderBots() {
  game.players.forEach((bot, i) => {
    if (!i) return;
    const box = opponents.children[i - 1];
    box.classList.toggle("active", game.turn === i && game.loser === undefined);
    const area = zone(bot);
    const cards = bot[area];
    const fan = cardsAt(i);
    fan.replaceChildren();
    fan.style.setProperty("--count", String(cards.length));
    const category = area === "hand" ? "Hand" : area === "open" ? "Offen" : "Verdeckt";
    box.querySelector("small")!.textContent = cards.length ? category + " · " + cards.length :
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
  hand.setAttribute("aria-label", areas[area]);
  hand.replaceChildren();
  hand.style.setProperty("--size", String(human[area].length));
  hand.classList.toggle("many", human[area].length > 7);
  hand.classList.toggle("large", human[area].length > 15);
  human[area].forEach((card, i) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "card";
    radio.value = String(i);
    radio.disabled = !choices.includes(i);
    radio.checked = choices[0] === i;
    const face = document.createElement("span");
    face.className = area === "blind" ? "card back" : "card";
    face.setAttribute("aria-hidden", "true");
    if (area !== "blind") renderCardFace(face, card);
    radio.setAttribute("aria-label", area === "blind" ? "Verdeckte Karte " + (i + 1) : card.label);
    label.onpointerdown = e => {
      if (busy || game.turn !== 0 || game.pendingDraw || game.loser !== undefined) return;
      beginDrag(e, {
        face, target: pile, card: area === "blind" ? undefined : card,
        drop: from => {
          if (choices.includes(i)) return submit(i, from);
          message.textContent = "Diese Karte passt nicht auf die Ablage.";
          void fly(from, face, card, true);
        },
        reject: () => { message.textContent = "Lass die Karte über der Ablage los."; },
      });
    };
    label.append(radio, face);
    hand.append(label);
  });
}

function render(result: string) {
  const { loser, turn, pendingDraw, finished } = game;
  const active = !busy && loser === undefined && turn === 0;
  const choices = active ? legalIndices(game) : [];
  const top = game.pile.at(-1);
  pile.className = top ? "card" : "card empty";
  pile.textContent = "";
  delete pile.dataset.rank;
  if (top) renderCardFace(pile, top);
  else pile.setAttribute("aria-label", "Leere Ablage");
  document.querySelector("#remaining")!.textContent = String(game.draw.length);
  deck.classList.toggle("empty", !game.draw.length);
  deck.disabled = !active || !pendingDraw;
  renderBots();
  renderHand(choices);

  status.textContent = turnStatus(choices);
  message.textContent = result;
  const restart = loser !== undefined || finished.includes(0);
  playButton.disabled = !restart && (!active || (!pendingDraw && !choices.length));
  playButton.querySelector("span")!.textContent = restart ? "Neue Partie" : pendingDraw && !turn ? "Nachziehen" : "Karte spielen";
  takeButton.disabled = !active || !!pendingDraw || !!choices.length;
  pile.classList.toggle("takeable", !takeButton.disabled);
}

function turnStatus(choices: number[]) {
  const { turn, loser, finished, pendingDraw } = game;
  const place = finished.indexOf(0) + 1;
  const standing = place === 1 ? "Du hast gewonnen!" : "Du bist auf Platz " + place + ".";
  if (loser === 0) return "Du hast verloren. Bot " + finished[0] + " gewinnt!";
  if (loser !== undefined) return standing + " Bot " + loser + " verliert.";
  if (turn) return (place ? standing + " " : "") + "Bot " + turn + (pendingDraw ? " zieht nach" : " ist am Zug");
  if (busy) return "Karten werden verteilt";
  if (pendingDraw) return "Ziehe eine Karte auf deine Hand";
  if (!choices.length) return "Nimm die Ablage auf";
  const rank = effectiveRank(game.pile);
  const rule = !rank || rank === "2" ? "Freie Wahl" : rank === "7" ? "Unter 7" :
    rank === "8" ? "Über 8" : "Ab " + rank;
  return "Dein Zug · " + areas[zone(game.players[0])] + " · " + rule;
}

playButton.onclick = () => {
  if (game.loser !== undefined || game.finished.includes(0)) return startGame(strategy, game.players.length - 1);
  if (game.pendingDraw) return submit("draw");
  const checked = hand.querySelector<HTMLInputElement>("input:checked");
  if (checked) submit(Number(checked.value));
};
takeButton.onclick = () => submit("take");
deck.onclick = () => submit("draw");

function toHand(e: PointerEvent, move: "draw" | "take") {
  if (busy || (move === "draw" ? deck : takeButton).disabled) return;
  beginDrag(e, {
    face: move === "draw" ? deck : pile, target: hand,
    card: move === "take" ? game.pile.at(-1) : undefined,
    drop: from => submit(move, from),
    reject: () => { message.textContent = "Lass die Karte über deiner Hand los."; },
  });
}
deck.onpointerdown = e => toHand(e, "draw");
pile.onpointerdown = e => toHand(e, "take");
