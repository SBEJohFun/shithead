// Alle Eingaben bleiben im DOM, damit die Auswahl über Seitengrenzen erhalten bleibt.
const hand = document.querySelector<HTMLElement>("#hand")!;
const bar = hand.parentElement!;
const prev = document.querySelector<HTMLButtonElement>("#prev-cards")!;
const next = document.querySelector<HTMLButtonElement>("#next-cards")!;
let first = 0;
let capacity = 1;

export function layoutHand(index: number) {
  const size = hand.childElementCount;
  if (!bar.clientWidth) return;
  const paged = size * 44 > bar.clientWidth;
  capacity = paged ? Math.max(1, Math.floor((bar.clientWidth - 88) / 44)) : Math.max(1, size);
  first = Math.floor(Math.min(Math.max(0, index), Math.max(0, size - 1)) / capacity) * capacity;
  const end = Math.min(size, first + capacity);
  prev.hidden = next.hidden = !paged;
  prev.disabled = first === 0;
  next.disabled = end === size;
  hand.dataset.first = String(first);
  hand.style.setProperty("--size", String(Math.max(1, end - first)));
  Array.from(hand.children).forEach((label, i) => {
    (label as HTMLElement).hidden = i < first || i >= end;
  });
  if (size > 3) {
    const range = paged ? `${first + 1}–${end} / ${size}` : String(size);
    document.querySelector("#hand-count")!.textContent = paged ? range : "Hand · " + range;
    hand.setAttribute("aria-label", "Handkarten " + range);
  }
}

prev.onclick = () => layoutHand(first - capacity);
next.onclick = () => layoutHand(first + capacity);
new ResizeObserver(() => {
  const active = document.activeElement;
  layoutHand(active instanceof HTMLInputElement && hand.contains(active) ? Number(active.value) : first);
}).observe(bar);

export function focusHandCard(input: HTMLInputElement | null) {
  if (!input) return;
  if (input.parentElement?.hidden) layoutHand(Number(input.value));
  input.focus();
}
