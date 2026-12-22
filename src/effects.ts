import { renderCardFace, type Card } from "./cards.js";
import { wind } from "./wind.js";
import { tsunami } from "./nature.js";
import { nebula } from "./nebula.js";
import { jewels } from "./jewels.js";
import { drawBurst } from "./burst.js";

const pile = document.querySelector<HTMLElement>("#pile")!;
const round = document.querySelector<HTMLElement>("#round")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;
let shake: Animation | undefined;
const layers: HTMLElement[] = [];

export function clearEffects() {
  cancelAnimationFrame(frame);
  shake?.cancel();
  for (const layer of layers) layer.remove();
  layers.length = 0;
  pile.style.removeProperty("opacity");
}

function place(element: HTMLElement, target: HTMLElement, size: number) {
  const rect = target.getBoundingClientRect();
  element.setAttribute("aria-hidden", "true");
  element.style.left = rect.left + rect.width / 2 + "px";
  element.style.top = rect.top + rect.height / 2 + "px";
  element.style.setProperty("--width", size + "px");
  element.classList.add("play-effect");
  document.body.append(element);
  layers.push(element);
}

// Each row is a bitmap, most significant pixel on the left.
const limit = [0x063f,0x1e3f,0x7803,0x6006,0x780c,0x1e0c,0x0618,0x0018,0x7e18];
const skip = [0x07e0,0x1ff8,0x381c,0x700e,0x6e06,0xc703,0xc383,0xc1c3,
  0xc0e3,0xc073,0xc03b,0x6006,0x700e,0x381c,0x1ff8,0x07e0];
const ghost = [0x0ff0,0x3ffc,0x7ffe,0xffff,0xe7e7,0xe7e7,0xe7e7,0xffff,
  0xffff,0xffff,0xffff,0xe7e7,0xc3c3];

function stamp(g: CanvasRenderingContext2D, rows: number[], y: number, scale: number, color: string) {
  g.fillStyle = color;
  rows.forEach((bits, row) => {
    for (let x = 0; x < 16; x++) if (bits & (0x8000 >> x))
      g.fillRect(48 + (x-8)*scale, y + row*scale, scale, scale);
  });
}

// Zeitpunkt des Treffers innerhalb der Szene. Die Spiellogik wartet nicht darauf.
const impacts = new Map([
  ["Verdant", .50], ["Frostborn", .50], ["Aquaria", .50],
  ["Thunder", .28], ["Inferno", .48], ["Void", .20],
]);

export function showEffect(rank: string, skipped: number[], element?: string, previous?: Card, bombCard?: Card, fromRight = false) {
  clearEffects();
  if (round.hidden || !pile.offsetWidth) return;
  const quiet = reduced.matches;
  const impact = impacts.get(element ?? "");
  const duration = impact ? 980 : 850;
  const sweep = element === "Aquaria" || element === "Verdant" || element === "Frostborn";
  let origin = 0;
  let originY = 0;
  const style = getComputedStyle(document.documentElement);
  const [ink, light, accent] = ["--ui-ink", "--primary", "--accent"].map(k => style.getPropertyValue(k));
  const width = pile.offsetWidth;
  // Bis zum Einschlag bleibt die bestätigte Karte als rein visuelle Kopie liegen.
  let face: HTMLElement | undefined;
  if (impact && bombCard && !quiet) {
    face = document.createElement("span");
    face.className = "card";
    renderCardFace(face, bombCard);
    place(face, pile, width);
  }
  let under: HTMLElement | undefined;
  if (rank === "3" && previous && !quiet) {
    under = document.createElement("span");
    under.className = "card prior-card";
    renderCardFace(under, previous);
    place(under, pile, width);
  }
  const targets = rank === "8" ? [...new Set(skipped)].map(seat => seat
    ? document.querySelector<HTMLElement>(`#opponents .opponent:nth-child(${seat}) .fan`)
    : document.querySelector<HTMLElement>("#my-seat")) : [pile];
  const contexts: CanvasRenderingContext2D[] = [];
  for (const target of targets) {
    if (!target) continue;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = rank === "bomb" ? 160 : 96;
    canvas.dataset.fx = rank;
    if (element) canvas.dataset.element = element;
    const g = canvas.getContext("2d");
    if (!g) continue;
    let size = width * 3;
    if (rank === "8") size = Math.min(104, width * 1.25);
    if (!quiet && (rank === "bomb" || rank === "10")) {
      const span = rank === "bomb" ? 6.8 : 4.25;
      const rect = target.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      size = Math.min(width * span, 2 * Math.min(x, innerWidth - x, y, innerHeight - y));
    }
    place(canvas, target, size);
    // Die drei seitlichen Effekte brauchen Platz bis zum Bildschirmrand.
    if (sweep && !quiet && size > 0) {
      const rect = target.getBoundingClientRect();
      const scale = 160 / size;
      canvas.width = Math.ceil(innerWidth * scale);
      canvas.style.width = "100vw";
      canvas.style.left = "50%";
      origin = Math.round((rect.left + rect.width / 2) * scale) - 80;
      if (fromRight) {
        // Die Ablage liegt auf dem Handy links der Mitte. Beim Spiegeln ihr Zentrum beibehalten.
        canvas.style.scale = "-1 1";
        origin = canvas.width - 160 - origin;
      }
    }
    // Die kleinen Meteore fliegen über den Tisch hinaus bis unter den Bildschirm.
    if (element === "Inferno" && !quiet && size > 0) {
      const rect = target.getBoundingClientRect();
      canvas.height = Math.ceil(innerHeight * 160 / size);
      canvas.style.height = "100dvh";
      canvas.style.top = "50%";
      originY = Math.round((rect.top + rect.height / 2) * canvas.height / innerHeight) - 80;
    }
    contexts.push(g);
  }
  if (rank === "bomb" && !quiet) {
    shake = round.animate(["0", "-2px 1px", "2px -1px", "-1px", "1px", "0"].map(translate => ({translate})),
      { duration: 190, delay: impact ? duration * impact : 145 });
  }

  const start = performance.now();
  function draw(now: number) {
    const elapsed = now - start;
    if (elapsed >= (quiet ? 440 : duration) || !pile.offsetWidth) return clearEffects();
    const t = quiet ? (impact ? .52 : .43) : Math.floor(elapsed / 40) / (impact ? 25 : 22);
    if (face && impact && t >= impact) {
      face.remove();
      face = undefined;
    }
    const fade = Math.min(1, (1-t)*5);
    if (under) {
      const reveal = Math.min(1, t*6, (1-t)*4);
      under.style.opacity = String(reveal * .88);
      pile.style.opacity = String(1 - reveal * .75);
    }
    for (const g of contexts) {
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.globalAlpha = fade;
      g.translate(origin, originY);
      if (rank === "10" || rank === "bomb") {
        switch (element) {
          case "Verdant": case "Frostborn":
            wind(g, element, t, origin);
            break;
          case "Aquaria":
            tsunami(g, t, origin);
            break;
          case "Void": case "Spuknacht": case "Myzel":
            nebula(g, element, t);
            break;
          case "Crystal": case "Inferno": case "Relikte":
            jewels(g, element, t, originY);
            break;
          default:
            drawBurst(g, rank === "bomb", element === "Thunder", t);
        }
        g.resetTransform();
      } else if (rank === "8") {
        const rise = Math.round(9*Math.min(1,t*5));
        g.fillStyle = ink;
        g.beginPath();
        g.arc(48, 55-rise, 29, 0, 2*Math.PI);
        g.fill();
        stamp(g, skip, 26-rise, 4, ink);
        stamp(g, skip, 23-rise, 4, accent);
      } else if (rank === "7") {
        const y = 44 + Math.round(8*Math.min(1,t*5));
        g.fillStyle = ink;
        g.fillRect(26,y-3,44,24);
        g.fillRect(23,y,50,18);
        g.fillStyle = accent;
        g.fillRect(24,y+6,2,6);
        g.fillRect(70,y+6,2,6);
        g.fillStyle = light;
        g.fillRect(27,y-3,42,2);
        g.fillRect(27,y+19,42,2);
        stamp(g, limit, y, 2, accent);
      } else {
        if (rank === "3") {
          const y = Math.round(31 - t*24);
          stamp(g, ghost, y+2, 1, ink);
          stamp(g, ghost, y, 1, light);
        }
        // Two opposing trails sweep the pile clean. The three leaves a trail above it.
        for (let i=0; i<2; i++) for (let j=0; j<12; j++) {
          const a = i*Math.PI + t*6 - j*.085;
          const x = 48 + Math.round(Math.cos(a)*23);
          const y = 48 + Math.round(Math.sin(a)*24);
          g.fillStyle = j<2 ? "white" : i ? accent : light;
          g.fillRect(x-1,y-1,j<6 ? 3 : 2,j<6 ? 3 : 2);
          if (!j) { g.fillRect(x-4,y,9,1); g.fillRect(x,y-4,1,9); }
        }
        if (rank === "2") {
          const y = 68-Math.round(41*t);
          g.fillStyle = light;
          g.fillRect(33,y,30,2);
          g.fillStyle = "white";
          g.fillRect(36,y,24,1);
        }
      }
    }
    frame = requestAnimationFrame(draw);
  }
  draw(start);
}
