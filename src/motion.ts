import { renderCardFace, type Card } from "./cards.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function floating(rect: DOMRect, card?: Card) {
  const face = document.createElement("div");
  face.className = "card floating" + (card ? "" : " back");
  face.setAttribute("aria-hidden", "true");
  if (card) renderCardFace(face, card);
  face.style.left = rect.left + "px";
  face.style.top = rect.top + "px";
  face.style.setProperty("--width", rect.width + "px");
  document.body.append(face);
  return face;
}

export async function fly(from: DOMRect, to: HTMLElement, card?: Card, returning = false, delay = 0) {
  if (reduced.matches || !from.width) return;
  const end = to.getBoundingClientRect();
  const dx = end.left + end.width / 2 - from.left - from.width / 2;
  const dy = end.top + end.height / 2 - from.top - from.height / 2;
  const placing = to.id === "pile";
  // Die gedrehte Ablage hat ein größeres Begrenzungsrechteck als die Karte.
  const scale = to.offsetWidth / from.width;
  const target = `translate(${dx}px, ${dy}px) scale(${scale})`;
  const frames = placing ? [
    { transform: "none" },
    { transform: `translate(${dx * .6}px, ${dy * .6 - 12}px) scale(${(1 + scale) * .55}) rotate(-3deg)`, offset: .55 },
    { transform: target + " rotate(-6deg)" },
  ] : [{ transform: "none" }, { transform: target }];
  const face = floating(from, card);
  const animation = face.animate(frames, {
    delay, fill: "both", duration: returning ? 390 : placing ? 310 : 265,
    easing: "cubic-bezier(.22,.65,.28,1)",
  });
  try {
    await animation.finished;
  } catch {
    // Ein Seitenwechsel bricht laufende Animationen ab.
  } finally {
    face.remove();
  }
}

type DragCard = { face: HTMLElement; card?: Card };
type Drag = DragCard & {
  target: HTMLElement;
  group?: DragCard[];
  drop: (from: DOMRect, starts: DOMRect[]) => void;
  reject: () => void;
};
let cancelDrag: (() => void) | undefined;
export function clearMotion() {
  cancelDrag?.();
  document.querySelectorAll(".floating").forEach(el => {
    el.getAnimations().forEach(a => a.cancel());
    el.remove();
  });
}

export function beginDrag(event: PointerEvent, drag: Drag) {
  if (!event.isPrimary || event.button !== 0 || cancelDrag) return;
  const { face, target, card } = drag;
  const handle = event.target as HTMLElement;
  const start = face.getBoundingClientRect();
  const cards = [{ face, card }, ...(drag.group ?? [])];
  let ghosts: HTMLElement[] = [];
  handle.setPointerCapture(event.pointerId);

  function onTarget(e: PointerEvent) {
    const r = target.getBoundingClientRect();
    return e.clientX >= r.left - 10 && e.clientX <= r.right + 10 &&
      e.clientY >= r.top - 10 && e.clientY <= r.bottom + 10;
  }

  function move(e: PointerEvent) {
    if (e.pointerId !== event.pointerId) return;
    const x = e.clientX - event.clientX;
    const y = e.clientY - event.clientY;
    if (!ghosts.length) {
      if (Math.hypot(x, y) < 6) return;
      ghosts = cards.map(({ face, card }) => {
        face.classList.add("dragging");
        return floating(start, card);
      });
    }
    ghosts.forEach((ghost, i) => {
      const offset = (i - (cards.length - 1) / 2) * start.width * .42;
      ghost.style.transform = `translate(${x + offset}px, ${y}px)`;
    });
    target.classList.toggle("over", onTarget(e));
  }

  function cleanup() {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", end);
    handle.removeEventListener("pointercancel", end);
    handle.removeEventListener("lostpointercapture", end);
    target.classList.remove("over");
    cards.forEach(({ face }) => face.classList.remove("dragging"));
    ghosts.forEach(ghost => ghost.remove());
    cancelDrag = undefined;
  }

  function end(e: PointerEvent) {
    if (e.pointerId !== event.pointerId) return;
    const starts = ghosts.map(ghost => ghost.getBoundingClientRect());
    cleanup();
    if (!starts.length) return; // Antippen und Tastatur bleiben möglich.
    if (e.type === "pointerup") {
      const suppress = (click: MouseEvent) => { click.preventDefault(); click.stopImmediatePropagation(); };
      handle.addEventListener("click", suppress, { once: true, capture: true });
      window.setTimeout(() => handle.removeEventListener("click", suppress, true), 0);
      if (onTarget(e)) return drag.drop(starts[0], starts);
    }
    drag.reject();
    cards.forEach(({ face, card }, i) => void fly(starts[i], face, card, true));
  }

  cancelDrag = cleanup;
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
  handle.addEventListener("lostpointercapture", end);
}
