import { renderCardFace, type Card } from "./cards.js";
import { beginDrag } from "./motion.js";
import { focusCards } from "./keyboard.js";

const opening = document.querySelector<HTMLElement>("#opening")!;
const six = document.querySelector<HTMLElement>("#six")!;
const slots = document.querySelector<HTMLElement>("#slots")!;
const progress = document.querySelector<HTMLElement>("#chosen-count")!;
const confirm = document.querySelector<HTMLButtonElement>("#confirm-choice")!;
const reset = document.querySelector<HTMLButtonElement>("#reset-choice")!;

function face(card: Card) {
  const element = document.createElement("span");
  element.className = "card";
  element.setAttribute("role", "img");
  renderCardFace(element, card);
  return element;
}

export function showOpening(cards: readonly Card[], ready: (indices: number[]) => void) {
  opening.hidden = false;
  const chosen: number[] = [];
  const buttons = cards.map((card, i) => {
    const button = document.createElement("button");
    const front = face(card);
    button.append(front);
    button.onclick = () => toggle(i);
    button.onpointerdown = e => {
      if (button.disabled || chosen.includes(i)) return;
      beginDrag(e, { face: front, card, target: slots, drop: () => toggle(i), reject: () => {} });
    };
    return button;
  });

  function toggle(index: number) {
    const pos = chosen.indexOf(index);
    if (pos >= 0) chosen.splice(pos, 1);
    else if (chosen.length < 3) chosen.push(index);
    refresh();
  }

  function refresh() {
    confirm.disabled = chosen.length !== 3;
    reset.disabled = !chosen.length;
    progress.textContent = chosen.length === 3 ? "3 gewählt · Die übrigen 3 bleiben auf der Hand" :
      chosen.length + " von 3 gewählt · Klicke oder ziehe Karten nach oben";
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(chosen.includes(i)));
      button.disabled = chosen.length === 3 && !chosen.includes(i);
    });

    slots.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const slot = document.createElement("button");
      const back = document.createElement("span");
      back.className = "card back";
      back.setAttribute("aria-hidden", "true");
      slot.append(back);
      const index = chosen[i];
      slot.disabled = index === undefined;
      if (slot.disabled) {
        slot.setAttribute("aria-label", "Verdeckte Karte " + (i + 1));
      } else {
        slot.append(face(cards[index]));
        slot.setAttribute("aria-label", cards[index].label + " zurücknehmen");
        slot.onclick = () => {
          toggle(index);
          buttons[index].focus();
        };
      }
      slots.append(slot);
    }
  }

  reset.onclick = () => {
    chosen.length = 0;
    refresh();
    buttons[0].focus();
  };
  confirm.onclick = () => {
    if (chosen.length !== 3 || opening.hidden) return;
    opening.hidden = true;
    six.replaceChildren();
    slots.replaceChildren();
    ready([...chosen]);
  };
  six.replaceChildren(...buttons);
  refresh();
  focusCards();
}
