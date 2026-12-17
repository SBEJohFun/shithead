import { focusHandCard } from "./hand.js";

const game = document.querySelector<HTMLElement>("#game")!;
const rules = document.querySelector<HTMLElement>("#rules")!;
const hand = document.querySelector<HTMLElement>("#hand")!;
const play = document.querySelector<HTMLButtonElement>("#play")!;
const take = document.querySelector<HTMLButtonElement>("#take")!;

let keyboard = false;
document.addEventListener("pointerdown", () => { keyboard = false; }, true);
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  keyboard = true;
  if (game.hidden) return;
  if (event.key === "?") {
    event.preventDefault();
    if (!event.repeat) rules.togglePopover();
    return;
  }
  if (rules.matches(":popover-open")) return;
  const target = document.activeElement;
  // Nach Touch- oder Mausbedienung kann der Fokus noch auf der Seite liegen.
  if (target === document.body && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
    event.preventDefault();
    focusCards();
    return;
  }
  if (event.repeat && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    return;
  }
  if (target instanceof HTMLInputElement && hand.contains(target)) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (!hand.querySelector("input:checked")) target.click();
      play.click();
      return;
    }
    if (event.key === "ArrowDown" && !take.disabled) {
      event.preventDefault();
      take.focus();
      return;
    }
  }
  if (event.key === "ArrowUp" && (target === take || target === play)) {
    event.preventDefault();
    focusHandCard(hand.querySelector<HTMLInputElement>("input:enabled"));
    return;
  }
  if (event.key === "ArrowDown" && target?.closest("#six")) {
    event.preventDefault();
    document.querySelector<HTMLElement>("#confirm-choice:enabled")?.focus();
    return;
  }
  const group = target?.closest("#six, #slots, #hand");
  if (!group || !(target instanceof HTMLElement) || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const cards = Array.from(group.querySelectorAll<HTMLElement>("button:enabled, input:enabled"));
  const step = event.key === "ArrowRight" ? 1 : -1;
  const next = cards[(cards.indexOf(target) + step + cards.length) % cards.length];
  if (next instanceof HTMLInputElement) focusHandCard(next);
  else next?.focus();
});

// Während eines Bot-Zugs oder beim Lesen der Regeln den Fokus nicht verschieben.
export function focusCards() {
  if (!keyboard || game.hidden || rules.matches(":popover-open")) return;
  const opening = document.querySelector<HTMLElement>("#opening")!;
  if (!opening.hidden) {
    opening.querySelector<HTMLElement>("#six button:enabled")?.focus();
    return;
  }
  if (document.activeElement?.closest("header")) return;
  const card = hand.querySelector<HTMLInputElement>("input:enabled");
  if (card) focusHandCard(card);
  else (take.disabled ? play : take).focus();
}

rules.addEventListener("toggle", () => {
  if (!rules.matches(":popover-open") && document.activeElement === document.body) focusCards();
});
