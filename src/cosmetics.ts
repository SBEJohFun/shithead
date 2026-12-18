import { avatarId, sets } from "./avatars.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.querySelector<HTMLInputElement>("#animate-avatars")!;
const gallery = document.querySelector<HTMLElement>("#avatar-grid")!;
const note = document.querySelector<HTMLElement>("#deck-note")!;
const tabs = document.querySelectorAll<HTMLButtonElement>(".categories button");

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

export let myAvatar = avatarId(read("avatar"));
let motion = read("avatarMotion");
toggle.checked = motion === null ? !reduced.matches : motion === "on";

function refresh(img: HTMLImageElement) {
  const id = img.dataset.avatar!;
  const size = img.classList.contains("portrait") ? 240 : 96;
  img.src = "./avatars/" + (toggle.checked ? size + "/" + id + ".gif" : id + ".svg");
}

export function avatarImage(id: string, large = false) {
  const img = new Image();
  img.className = large ? "portrait" : "avatar";
  img.dataset.avatar = avatarId(id);
  img.alt = "";
  img.draggable = false;
  img.onerror = () => {
    if (img.src.endsWith(".gif")) img.src = "./avatars/" + img.dataset.avatar + ".svg";
  };
  refresh(img);
  return img;
}

function refreshMotion() {
  document.querySelectorAll<HTMLImageElement>("img[data-avatar]").forEach(refresh);
}

toggle.onchange = () => {
  motion = toggle.checked ? "on" : "off";
  save("avatarMotion", motion);
  refreshMotion();
};
reduced.addEventListener("change", () => {
  if (motion !== null) return;
  toggle.checked = !reduced.matches;
  refreshMotion();
});

export function setAvatar(id: string) {
  myAvatar = avatarId(id);
  save("avatar", myAvatar);
  const tile = gallery.querySelector<HTMLInputElement>(`input[value="${myAvatar}"]`);
  if (tile) tile.checked = true;
}

function buildGallery() {
  for (const set of sets) {
    const title = document.createElement("h2");
    title.textContent = set.title;
    const row = document.createElement("div");
    row.className = "avatar-options";
    set.names.forEach((name, i) => {
      const id = set.prefix + (i + 1);
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "avatar";
      radio.value = id;
      radio.checked = myAvatar === id;
      radio.onchange = () => setAvatar(id);
      const tile = document.createElement("span");
      tile.append(avatarImage(id, true), name);
      label.append(radio, tile);
      row.append(label);
    });
    gallery.append(title, row);
  }
}

export function showCosmetics(avatars: boolean) {
  for (const tab of tabs) {
    const active = (tab.id === "avatar-tab") === avatars;
    tab.setAttribute("aria-pressed", String(active));
    document.getElementById(tab.getAttribute("aria-controls")!)!.hidden = !active;
  }
  if (avatars && !gallery.childElementCount) buildGallery();
}

for (const tab of tabs) tab.onclick = () => {
  const avatars = tab.id === "avatar-tab";
  history.replaceState(null, "", avatars ? "#avatare" : "#kosmetika");
  showCosmetics(avatars);
};

export let myDeck = read("deck") === "aurora" ? "aurora" : "classic";
const radios = document.querySelectorAll<HTMLInputElement>('input[name="deck"]');
const previews = document.querySelectorAll<HTMLButtonElement>("#lobby-decks button");

function refreshDeck() {
  document.documentElement.dataset.deck = myDeck;
  for (const option of radios) option.checked = option.value === myDeck;
  for (const button of previews) button.setAttribute("aria-pressed", String(button.dataset.deck === myDeck));
}

function chooseDeck(value: string) {
  myDeck = value;
  save("deck", value);
  refreshDeck();
}

for (const option of radios) option.onchange = () => chooseDeck(option.value);
for (const button of previews) button.onclick = () => chooseDeck(button.dataset.deck!);
refreshDeck();
