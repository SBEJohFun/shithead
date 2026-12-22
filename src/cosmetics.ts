import { framed, refreshStars, showStars, starRow } from "./stars.js";
import { avatarId, avatarLook, sets } from "./avatars.js";
import { catalog, item, owns } from "./catalog.js";
import { player, selectItem } from "./inventory.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.querySelector<HTMLInputElement>("#animate-avatars")!;
const gallery = document.querySelector<HTMLElement>("#avatar-grid")!;
const note = document.querySelector<HTMLElement>("#deck-note")!;
const tabs = document.querySelectorAll<HTMLButtonElement>("#cosmetics .categories button");

function unavailable() {
  note.textContent = "Speichern ist blockiert. Die Auswahl gilt bis zum Neuladen.";
}

function read(key: string) {
  try {
    return localStorage.getItem("shithead." + key);
  } catch {
    unavailable();
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem("shithead." + key, value);
  } catch {
    unavailable();
  }
}

export let myAvatar = "A1";
let motion = read("avatarMotion");
toggle.checked = motion === null ? !reduced.matches : motion === "on";

function refresh(img: HTMLImageElement) {
  const id = img.dataset.avatar!;
  const level = Number(img.dataset.level);
  const design = level ? id + "-" + level : id;
  const original = "./avatars/" + id + ".svg";
  const still = "./avatars/" + design + ".svg";
  const gif = "./avatars/" + img.dataset.size + "/" + design + ".gif";
  img.onerror = () => {
    if (img.getAttribute("src") === gif) img.src = still;
    else if (img.getAttribute("src") !== original) img.src = original;
  };
  img.src = toggle.checked && !reduced.matches ? gif : still;
}

export function avatarImage(id: string, large = false, level = 0) {
  const img = new Image();
  img.className = large ? "portrait" : "avatar";
  img.dataset.avatar = avatarId(id);
  img.dataset.level = String(level);
  img.dataset.size = large ? "240" : "96";
  img.alt = "";
  img.draggable = false;
  refresh(img);
  return img;
}

export function styledAvatar(id: string, level = avatarLook(player, id), large = false) {
  return framed(avatarImage(id, large, level), level);
}

function refreshMotion() {
  refreshStars();
  document.querySelectorAll<HTMLImageElement>("img[data-avatar]").forEach(refresh);
}

toggle.onchange = () => {
  motion = toggle.checked ? "on" : "off";
  save("avatarMotion", motion);
  refreshMotion();
};
reduced.addEventListener("change", () => {
  if (motion === null) toggle.checked = !reduced.matches;
  refreshMotion();
});

// Gleiche Gruppenauswahl für Kosmetika und Lobby. Nur sichtbare Bilder laden.
export function avatarGroups(container: HTMLElement, current: string,
  render: (id: string, name: string) => HTMLElement) {
  const bar = document.createElement("nav");
  bar.className = "avatar-groups";
  bar.setAttribute("aria-label", "Avatargruppen");
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Gruppe wählen");
  for (const set of sets) select.add(new Option(set.title));
  const row = document.createElement("div");
  row.className = "avatar-options";
  function show(index: number) {
    select.selectedIndex = (index + sets.length) % sets.length;
    const set = sets[select.selectedIndex];
    row.classList.toggle("pixel", set.avatars[0].id.startsWith("B"));
    row.replaceChildren(...set.avatars.map(({ id, name }) => render(id, name)));
  }
  function arrow(step: number) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = step < 0 ? "‹" : "›";
    button.setAttribute("aria-label", step < 0 ? "Vorherige Gruppe" : "Nächste Gruppe");
    button.onclick = () => show(select.selectedIndex + step);
    return button;
  }
  select.onchange = () => show(select.selectedIndex);
  bar.append(arrow(-1), select, arrow(1));
  container.replaceChildren(bar, row);
  show(sets.findIndex(set => set.avatars.some(a => a.id === current)));
}

const unlockHint = "Gesperrt? Über Lootboxen oder mit Kristallen im Shop freischalten.";
const guestHint = note.textContent;
const avatarHint = document.createElement("p");
avatarHint.className = "note look-hint";
avatarHint.textContent = unlockHint;
document.getElementById("avatar-picker")!.append(avatarHint);

function details(id: string) {
  const entry = item(id)!;
  const meta = document.createElement("small");
  meta.className = "look-details";
  meta.dataset.rarity = entry.rarity;
  meta.textContent = entry.rarity;
  const price = document.createElement("b");
  price.textContent = entry.free ? "Gratis" : "◆ " + entry.price;
  if (!entry.free) price.title = entry.price + " Kristalle";
  meta.append(price);
  return meta;
}

export function surfaceSample(kind: "background" | "table", id: string) {
  const sample = document.createElement("span");
  sample.dataset[kind === "background" ? "floor" : "table"] = id;
  sample.className = kind === "background" ? "floor-sample" : "box-skin";
  return sample;
}

// Die Vorschau bleibt ein bedienbarer Button. Sie sendet nie einen Auswahl-Request.
export function decorateItem(button: HTMLButtonElement, id: string) {
  const entry = item(id)!;
  const locked = !!player && !owns(player.unlocked, id);
  button.type = "button";
  button.dataset.item = id;
  button.classList.add("look");
  const content = button.querySelector(".deck-tile") ?? button;
  if (player) content.append(details(id));
  if (!locked) return true;
  button.classList.add("locked");
  button.removeAttribute("aria-pressed");
  button.setAttribute("aria-label", `${entry.name}, ${entry.rarity}, ${entry.price} Kristalle, gesperrt. Vorschau anzeigen`);
  const art = button.querySelector("img, .deck-preview, .floor-sample, .box-skin")!;
  const frame = document.createElement("i");
  frame.className = "look-lock";
  art.replaceWith(frame);
  frame.append(art);
  button.onclick = () => button.classList.toggle("preview");
  button.onblur = () => button.classList.remove("preview");
  return false;
}

function buildGallery() {
  showStars(myAvatar, level => avatarImage(myAvatar, true, level));
  document.querySelector("#cosmetics-title .star-row")?.remove();
  if (player) document.querySelector("#cosmetics-title")!.prepend(starRow(myAvatar, 1, 1, 96));
  if (!player) {
    const guest = document.createElement("p");
    guest.className = "guest-look";
    guest.append(avatarImage("A1", true), "Du spielst als Fiete. Mit einem Account wählst du deinen eigenen Avatar.");
    gallery.replaceChildren(guest);
    return;
  }
  avatarGroups(gallery, myAvatar, (id, name) => {
    const button = document.createElement("button");
    button.append(styledAvatar(id, undefined, true), name);
    button.setAttribute("aria-pressed", String(myAvatar === id));
    if (decorateItem(button, id)) {
      const reached = player?.stars?.[id] ?? 0;
      const active = avatarLook(player, id);
      button.querySelector(".look-details")!.remove();
      button.append(starRow(id, reached));
      button.setAttribute("aria-label", name + ", Stufe " + reached + ", aktives Design " + active);
      button.onclick = async () => {
        if (id === myAvatar) return;
        try {
          await selectItem(id);
        } catch (error) {
          note.textContent = (error as Error).message;
        }
      };
    }
    return button;
  });
}

export function isCosmeticsPage(hash: string) {
  return Array.from(tabs).some(tab => tab.dataset.route === hash);
}

export function showCosmetics() {
  for (const tab of tabs) {
    const active = tab.dataset.route === location.hash;
    tab.setAttribute("aria-pressed", String(active));
    document.getElementById(tab.getAttribute("aria-controls")!)!.hidden = !active;
  }
  if (location.hash === "#avatare") buildGallery();
  else document.getElementById("star-wallet")!.hidden = true;
}

for (const tab of tabs) tab.onclick = () => {
  history.replaceState(null, "", tab.dataset.route!);
  showCosmetics();
};

const decks = catalog.filter(entry => entry.kind === "deck");
let guestDeck = read("deck") ?? "";
if (item(guestDeck)?.kind !== "deck") guestDeck = "classic";
export let myDeck = guestDeck;
export const deckPicker = document.querySelector<HTMLDialogElement>("#deck-picker")!;
const deckHint = deckPicker.querySelector<HTMLElement>(".note")!;
const choose = document.querySelector<HTMLButtonElement>("#choose-deck")!;
const template = document.querySelector<HTMLTemplateElement>("#deck-option")!;
const radios: HTMLInputElement[] = [];

function refreshDeck() {
  document.documentElement.dataset.deck = myDeck;
  const name = item(myDeck)!.name;
  choose.querySelector("span:nth-child(2)")!.textContent = name;
  choose.setAttribute("aria-label", "Kartendeck wählen, aktuell " + name);
  for (const option of radios) option.checked = option.value === myDeck;
}

async function changeDeck(id: string, lobby: boolean, close: boolean) {
  if (player) {
    // Bis zur Serverantwort bleibt das bisherige Deck aktiv, auch bei 403.
    refreshDeck();
    try {
      if (id !== myDeck) await selectItem(id);
    } catch (error) {
      (lobby ? deckHint : note).textContent = (error as Error).message;
      return;
    }
  } else {
    myDeck = guestDeck = id;
    save("deck", id);
    refreshDeck();
  }
  if (lobby && close) deckPicker.close();
}

// Kartenflächen nur einmal erzeugen. Das Menü bemalt sie beim Start.
const refreshOptions: (() => void)[] = [];
for (const options of document.querySelectorAll(".deck-options")) {
  const lobby = deckPicker.contains(options);
  for (const { id, name } of decks) {
    const label = template.content.firstElementChild!.cloneNode(true) as HTMLLabelElement;
    label.dataset.deck = id;
    label.querySelector("strong")!.textContent = name;
    const radio = label.querySelector("input")!;
    radio.name = lobby ? "room-deck" : "deck";
    radio.value = id;
    let pointer = false;
    radio.onchange = () => {
      void changeDeck(id, lobby, pointer);
      pointer = false;
    };
    if (lobby) {
      // Pfeiltasten wechseln das Deck, ohne den Dialog zu schließen.
      radio.onclick = event => {
        pointer = event.detail > 0;
        if (pointer && myDeck === id) deckPicker.close();
      };
      radio.onkeydown = event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          void changeDeck(id, true, true);
        }
      };
    }
    radios.push(radio);
    options.append(label);
    const tile = label.querySelector<HTMLElement>(".deck-tile")!;
    const preview = document.createElement("button");
    preview.dataset.deck = id;
    refreshOptions.push(() => {
      const locked = !!player && !owns(player.unlocked, id);
      if (locked && !preview.isConnected) {
        preview.append(tile);
        tile.querySelector(".look-details")?.remove();
        decorateItem(preview, id);
        label.replaceWith(preview);
      } else if (!locked) {
        if (preview.isConnected) {
          const frame = tile.querySelector(".look-lock")!;
          frame.replaceWith(frame.firstElementChild!);
          label.append(tile);
          preview.replaceWith(label);
        }
        tile.querySelector(".look-details")?.remove();
        if (player) tile.append(details(id));
      }
    });
  }
}
choose.onclick = () => {
  deckHint.textContent = player ? unlockHint : "Nur für deine Ansicht";
  deckPicker.showModal();
  deckPicker.querySelector<HTMLInputElement>("input:checked")?.focus();
};
deckPicker.querySelector("header button")!.addEventListener("click", () => deckPicker.close());
note.setAttribute("role", "status");
deckHint.setAttribute("role", "status");
document.addEventListener("inventory", () => {
  myAvatar = avatarId(player?.selection.avatar);
  const deck = player?.selection.deck;
  myDeck = !player ? guestDeck : deck && item(deck)?.kind === "deck" && owns(player.unlocked, deck) ? deck : "classic";
  note.textContent = player ? unlockHint : guestHint;
  for (const update of refreshOptions) update();
  refreshDeck();
  if (!document.getElementById("avatars")!.hidden) {
    const focused = gallery.querySelector<HTMLElement>(":focus")?.dataset.item;
    buildGallery();
    if (focused) gallery.querySelector<HTMLElement>(`[data-item="${focused}"]`)?.focus({ preventScroll: true });
  }
});
refreshDeck();
