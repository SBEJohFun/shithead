import { deck, renderCardFace } from "./cards.js";

const home = document.querySelector<HTMLElement>("#home")!;
const difficulty = document.querySelector<HTMLElement>("#difficulty")!;
const game = document.querySelector<HTMLElement>("#game")!;
const botLevel = document.querySelector<HTMLElement>("#bot-level")!;
const levels = Array.from(document.querySelectorAll<HTMLAnchorElement>(".levels a"));

// Die URL merkt sich die Ansicht, damit auch die Zurück-Taste funktioniert.
function showPage() {
  document.querySelectorAll<HTMLElement>("[popover]").forEach(box => box.hidePopover?.());
  const level = levels.find(link => link.hash === location.hash);
  const page = level ? game : location.hash === "#bot" ? difficulty : home;

  home.hidden = page !== home;
  difficulty.hidden = page !== difficulty;
  game.hidden = page !== game;
  botLevel.textContent = level?.textContent ?? "";

  const title = level ? "Kartentisch" : page === difficulty ? "Bot-Schwierigkeit" : "Hauptmenü";
  document.title = "Shithead – " + title;
  if (location.hash) page.querySelector("a")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// Das Frontend zeigt feste Beispielkarten aus dem vollständigen Deck.
const cardsById = new Map(deck.map(card => [card.id, card]));

document.querySelectorAll<HTMLElement>("[data-card]").forEach(face => {
  const card = cardsById.get(face.dataset.card ?? "");
  if (card) renderCardFace(face, card);
});

document.querySelectorAll<HTMLInputElement>("#hand input").forEach(input => {
  const card = cardsById.get(input.value);
  const face = input.nextElementSibling;
  if (card && face instanceof HTMLElement) {
    renderCardFace(face, card);
    input.setAttribute("aria-label", card.label);
  }
});

window.addEventListener("hashchange", showPage);
showPage();
