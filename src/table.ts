import { renderCardFace } from "./cards.js";
import { chooseMove, type Strategy } from "./bot.js";
import { legalIndices, newGame, play, zone, type Game, type Move } from "./game.js";
import { effectiveRank } from "./rules.js";

const hand = document.querySelector<HTMLElement>("#hand")!;
const playButton = document.querySelector<HTMLButtonElement>("#play")!;
const takeButton = document.querySelector<HTMLButtonElement>("#take")!;
const pile = document.querySelector<HTMLElement>("#pile")!;
const fan = document.querySelector<HTMLElement>(".fan")!;
const status = document.querySelector<HTMLElement>("#status")!;
const message = document.querySelector<HTMLElement>("#message")!;
const areas = { hand: "Handkarten", open: "Offene Karten", blind: "Verdeckte Karten" };
let game: Game;
let strategy: Strategy;
let timer: number | undefined;

export function stopGame() {
  window.clearTimeout(timer);
}

export function startGame(level: Strategy) {
  stopGame();
  strategy = level;
  game = newGame();
  render(strategy === "schwer" ? "Der Bot merkt sich gespielte Karten und plant seine nächsten Züge." :
    strategy === "normal" ? "Der Bot blockiert ab sechs übrigen Karten." : "Wähle eine oder mehrere Karten mit gleichem Wert.");
}

function submit(move: Move) {
  const result = play(game, move);
  render(result);
  if (!game.winner && game.turn === "bot") {
    timer = window.setTimeout(() => submit(chooseMove(game, strategy)), 1100);
  }
}

function render(result: string) {
  const { human, bot, winner, turn } = game;
  const active = !winner && turn === "human";
  const choices = active ? legalIndices(game) : [];
  document.querySelector("#pile-count")!.textContent = String(game.pile.length);
  const top = game.pile.at(-1);
  pile.className = top ? "card" : "card empty";
  pile.textContent = "";
  delete pile.dataset.rank;
  if (top) renderCardFace(pile, top);
  else pile.setAttribute("aria-label", "Leere Ablage");
  document.querySelector("#remaining")!.textContent = String(game.draw.length);
  document.querySelector(".deck")!.classList.toggle("empty", !game.draw.length);

  const botArea = zone(bot);
  const cards = bot[botArea];
  document.querySelector("#opponent-count")!.textContent = areas[botArea] + " · " + cards.length;
  fan.replaceChildren();
  for (const card of cards.slice(0, 3)) {
    const face = document.createElement("div");
    face.className = botArea === "open" ? "card" : "card back";
    face.setAttribute("role", "img");
    face.setAttribute("aria-label", "Verdeckte Karte");
    if (botArea === "open") renderCardFace(face, card);
    fan.append(face);
  }

  const area = zone(human);
  hand.setAttribute("aria-label", areas[area]);
  hand.replaceChildren();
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
    label.append(input, face);
    hand.append(label);
  });

  const rank = effectiveRank(game.pile);
  const rule = !rank || rank === "2" ? "Freie Wahl" : rank === "7" ? "Unter 7" :
    rank === "8" ? "Über 8" : "Ab " + rank;
  status.textContent = winner ? (winner === "human" ? "Du hast gewonnen!" : "Der Bot gewinnt!") :
    !active ? "Der Bot ist am Zug" : !choices.length ? "Nimm die Ablage auf" :
    "Dein Zug · " + areas[area] + " · " + rule;
  message.textContent = result;
  updatePlayButton();
  takeButton.disabled = !active || !game.pile.length;
}

function selected() {
  return Array.from(hand.querySelectorAll<HTMLInputElement>("input:checked"));
}

function updatePlayButton() {
  const count = selected().length;
  playButton.disabled = !game.winner && count === 0;
  playButton.querySelector("span")!.textContent = game.winner ? "Neue Partie" :
    count > 1 ? count + " Karten spielen" : "Karte spielen";
}

playButton.onclick = () => {
  if (game.winner) return startGame(strategy);
  const indices = selected().map(input => Number(input.value));
  if (indices.length) submit(indices);
};
takeButton.onclick = () => submit("take");
