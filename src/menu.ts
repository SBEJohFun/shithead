import { enterRoom, stopOnline } from "./online.js";
import { startGame, stopGame } from "./table.js";
import { deck, renderCardFace } from "./cards.js";

const home = document.querySelector<HTMLElement>("#home")!;
const difficulty = document.querySelector<HTMLElement>("#difficulty")!;
const game = document.querySelector<HTMLElement>("#game")!;
const form = document.querySelector<HTMLFormElement>("#setup")!;
const level = form.elements.namedItem("level") as RadioNodeList;
const bots = form.elements.namedItem("bots") as RadioNodeList;

function updateHint() {
  document.querySelector("#hint")!.textContent = level.value === "normal"
    ? "Spielt niedrige Karten und blockiert im Endspiel."
    : level.value === "schwer" ? "Zählt Karten, plant Extrazüge und blockiert Gegner im Endspiel."
    : "Wählt zufällig eine passende Karte.";
}

form.onchange = updateHint;
form.onsubmit = event => {
  event.preventDefault();
  location.hash = level.value + "-" + bots.value;
};

// Alte Links wie #normal starten weiterhin eine Partie mit einem Bot.
function showPage() {
  stopOnline();
  stopGame();
  document.querySelectorAll<HTMLElement>("[popover]").forEach(box => box.hidePopover?.());
  const match = /^#(einfach|normal|schwer)(?:-([123]))?$/.exec(location.hash);
  const room = /^#raum(?:\/([A-Za-z0-9_-]{32}))?$/.exec(location.hash);
  const page = room ? document.querySelector<HTMLElement>("#lobby")! : match ? game : location.hash === "#bot" ? difficulty : home;
  home.hidden = page !== home;
  difficulty.hidden = page !== difficulty;
  game.hidden = page !== game;
  document.title = "Shithead – " + (match ? "Kartentisch" : page === difficulty ? "Partie einrichten" : "Hauptmenü");
  if (location.hash) page.querySelector<HTMLElement>("a, input:checked")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);

  if (room) {
    document.title = "Shithead – Mit Freunden";
    enterRoom(room[1] ?? "");
  } else if (match) {
    level.value = match[1];
    bots.value = match[2] ?? "1";
    document.querySelector("#bot-level")!.textContent = { einfach: "Einfach", normal: "Normal", schwer: "Schwer" }[level.value]!;
    startGame(level.value === "schwer" ? "schwer" : level.value === "normal" ? "normal" : "einfach", Number(bots.value));
  }
  updateHint();
}

// Karten im Menü-Emblem.
const cardsById = new Map(deck.map(card => [card.id, card]));

document.querySelectorAll<HTMLElement>("[data-card]").forEach(face => {
  const card = cardsById.get(face.dataset.card ?? "");
  if (card) renderCardFace(face, card);
});

window.addEventListener("hashchange", showPage);
showPage();
