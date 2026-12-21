import { catalog, owns } from "./catalog.js";
import { decorateItem } from "./cosmetics.js";
import { player, selectItem } from "./inventory.js";

const floors = catalog.filter(entry => entry.kind === "background");
const group = document.getElementById("floors")!;
const note = document.getElementById("floor-status")!;
let guestFloor: string | null = null;
try { guestFloor = localStorage.getItem("shithead.floor"); } catch { /* Nur für diese Sitzung. */ }

function renderFloors() {
  const id = player ? player.selection.background : guestFloor;
  const active = floors.find(f => f.id === id && (!player || owns(player.unlocked, f.id)))?.id ?? "anthrazit";
  document.documentElement.dataset.floor = active;
  group.replaceChildren(...floors.map(entry => {
    const button = document.createElement("button");
    const swatch = document.createElement("span");
    swatch.className = "floor-sample";
    swatch.dataset.floor = entry.id;
    button.append(swatch, entry.name);
    button.setAttribute("aria-pressed", String(entry.id === active));
    if (decorateItem(button, entry.id)) button.onclick = async () => {
      note.hidden = true;
      if (player) {
        try { await selectItem(entry.id); }
        catch (error) {
          note.textContent = (error as Error).message;
          note.hidden = false;
          return;
        }
      } else {
        guestFloor = entry.id;
        try { localStorage.setItem("shithead.floor", entry.id); } catch {
          note.textContent = "Der Boden gilt nur für diese Sitzung.";
          note.hidden = false;
        }
        renderFloors();
      }
      group.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    };
    return button;
  }));
}

document.addEventListener("inventory", renderFloors);
renderFloors();
