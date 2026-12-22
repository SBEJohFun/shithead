import { catalog, item, owns, skinSets } from "./catalog.js";
import { deck, renderCardFace } from "./cards.js";
import { decorateItem, surfaceSample } from "./cosmetics.js";
import { player, selectItem } from "./inventory.js";

const note = document.getElementById("deck-note")!;

function surfacePicker(kind: "background" | "table", key: "floor" | "table") {
  const entries = catalog.filter(entry => entry.kind === kind);
  const group = document.getElementById(key + "s")!;
  const storage = "shithead." + key;
  let guest: string | null = null;
  try { guest = localStorage.getItem(storage); } catch { /* Nur für diese Sitzung. */ }

  function render() {
    const id = player ? player.selection[kind] : guest;
    const active = entries.find(entry => entry.id === id && (!player || owns(player.unlocked, id)))?.id
      ?? entries.find(entry => entry.free)!.id;
    document.documentElement.dataset[key] = active;
    group.replaceChildren(...entries.map(entry => {
      const button = document.createElement("button");
      button.append(surfaceSample(kind, entry.id), entry.name);
      button.setAttribute("aria-pressed", String(entry.id === active));
      if (decorateItem(button, entry.id)) button.onclick = async () => {
        if (entry.id === active) return;
        if (player) {
          try { await selectItem(entry.id); }
          catch (error) {
            note.textContent = (error as Error).message;
            return;
          }
        } else {
          guest = entry.id;
          try { localStorage.setItem(storage, guest); } catch {
            note.textContent = "Die Auswahl gilt nur für diese Sitzung.";
          }
          render();
        }
        group.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
      };
      return button;
    }));
  }
  document.addEventListener("inventory", render);
  render();
}

const statusLabels = { active: "Ausgerüstet", owned: "Im Besitz", locked: "Gesperrt" };
type SetStatus = keyof typeof statusLabels;
const statusPaths = {
  active: "M5 0H11V1H13V3H15V5H16V11H15V13H13V15H11V16H5V15H3V13H1V11H0V5H1V3H3V1H5Z"
    + "M5 2H11V3H13V5H14V11H13V13H11V14H5V13H3V11H2V5H3V3H5Z"
    + "M4 7H6V9H7V8H8V7H9V6H10V5H12V8H11V9H10V10H9V11H8V12H6V11H5V10H4Z",
  owned: "M1 7H4V9H6V8H7V7H8V6H9V5H10V4H11V3H12V2H15V5H14V6H13V7H12V8H11V9H10V10H9V11H8V12H7V13H5V12H4V11H3V10H1Z",
  locked: "M5 1H11V2H13V7H15V15H1V7H3V2H5ZM5 4V7H11V4H10V3H6V4ZM7 9H9V13H7Z",
};

function statusIcon(state: SetStatus) {
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  icon.classList.add("set-status", state);
  icon.setAttribute("viewBox", "0 0 16 16");
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", statusLabels[state]);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", statusPaths[state]);
  icon.append(path);
  return icon;
}

function renderSets() {
  const gallery = document.querySelector("#sets .set-gallery")!;
  const legend = document.createElement("p");
  legend.className = "set-legend";
  const rows: { line: HTMLElement; id: string }[] = [];
  gallery.before(legend);
  gallery.replaceChildren(...skinSets.map(set => {
    const figure = document.createElement("figure");
    figure.dataset.deck = set.deck;
    const floor = surfaceSample("background", set.background);
    const table = surfaceSample("table", set.table);
    const card = document.createElement("span");
    card.className = "card back";
    const face = document.createElement("span");
    face.className = "card";
    renderCardFace(face, deck.find(card => card.id === "AS")!);
    table.append(card, face);
    floor.append(table);
    const caption = document.createElement("figcaption");
    const title = document.createElement("strong");
    title.textContent = set.name;
    caption.append(title);
    for (const [label, id] of [["Deck", set.deck], ["Boden", set.background], ["Tisch", set.table]]) {
      const line = document.createElement("small");
      line.textContent = label + " · " + item(id)!.name;
      rows.push({ line, id });
      caption.append(line);
    }
    figure.append(floor, caption);
    return figure;
  }));

  function updateStatus() {
    const states: SetStatus[] = player ? ["active", "owned", "locked"] : ["active"];
    legend.replaceChildren(...states.map(state => {
      const entry = document.createElement("span");
      const icon = statusIcon(state);
      icon.setAttribute("aria-hidden", "true");
      entry.append(icon, statusLabels[state]);
      return entry;
    }));
    for (const { line, id } of rows) {
      const kind = item(id)!.kind;
      const selected = player ? player.selection[kind]
        : document.documentElement.dataset[kind === "background" ? "floor" : kind];
      const state = player && !owns(player.unlocked, id) ? "locked"
        : selected === id ? "active" : player ? "owned" : undefined;
      line.querySelector("svg")?.remove();
      if (state) {
        line.dataset.state = state;
        line.title = statusLabels[state];
        line.prepend(statusIcon(state));
      } else {
        delete line.dataset.state;
        line.removeAttribute("title");
      }
    }
  }

  document.addEventListener("inventory", updateStatus);
  // Bei Gästen ändern sich Deck, Boden und Tisch lokal, ohne Inventar-Ereignis.
  new MutationObserver(() => { if (!player) updateStatus(); }).observe(document.documentElement, {
    attributeFilter: ["data-deck", "data-floor", "data-table"],
  });
  updateStatus();
}

surfacePicker("background", "floor");
surfacePicker("table", "table");
renderSets();
