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

function renderSets() {
  const gallery = document.querySelector("#sets .set-gallery")!;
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
      const description = label + " · " + item(id)!.name;
      line.textContent = description;
      if (player) {
        const owned = owns(player.unlocked, id);
        const state = !owned ? "locked" : player.selection[item(id)!.kind] === id ? "active" : "owned";
        line.dataset.state = state;
        line.title = state === "active" ? "Ausgerüstet" : owned ? "Im Besitz" : "Gesperrt";
        line.setAttribute("aria-label", description + ", " + line.title);
      }
      caption.append(line);
    }
    figure.append(floor, caption);
    return figure;
  }));
}

surfacePicker("background", "floor");
surfacePicker("table", "table");
document.addEventListener("inventory", renderSets);
renderSets();
