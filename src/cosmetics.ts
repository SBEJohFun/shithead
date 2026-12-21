import { avatarId, sets } from "./avatars.js";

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

function buildGallery() {
  avatarGroups(gallery, myAvatar, (id, name) => {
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
    return label;
  });
}

export function showCosmetics(avatars: boolean) {
  for (const tab of tabs) {
    const active = (tab.id === "avatar-tab") === avatars;
    tab.setAttribute("aria-pressed", String(active));
    document.getElementById(tab.getAttribute("aria-controls")!)!.hidden = !active;
  }
  if (avatars) buildGallery();
}

for (const tab of tabs) tab.onclick = () => {
  const avatars = tab.id === "avatar-tab";
  history.replaceState(null, "", avatars ? "#avatare" : "#kosmetika");
  showCosmetics(avatars);
};

const decks = new Map([
  ["classic", "Klassik"], ["aurora", "Nordlicht"], ["obsidian", "Obsidian"],
  ["emerald", "Emerald"], ["ancient", "Ancient"], ["sakura", "Sakura"],
]);

const saved = read("deck") ?? "";
export let myDeck = decks.has(saved) ? saved : "classic";
export const deckPicker = document.querySelector<HTMLDialogElement>("#deck-picker")!;
const choose = document.querySelector<HTMLButtonElement>("#choose-deck")!;
const template = document.querySelector<HTMLTemplateElement>("#deck-option")!;
const radios: HTMLInputElement[] = [];

function refreshDeck() {
  document.documentElement.dataset.deck = myDeck;
  const name = decks.get(myDeck)!;
  choose.querySelector("span:nth-child(2)")!.textContent = name;
  choose.setAttribute("aria-label", "Kartendeck wählen, aktuell " + name);
  for (const option of radios) option.checked = option.value === myDeck;
}

// Beide Auswahlen nutzen dieselbe Vorlage, aber getrennte Radiogruppen.
for (const options of document.querySelectorAll(".deck-options")) {
  const lobby = deckPicker.contains(options);
  for (const [id, name] of decks) {
    const label = template.content.firstElementChild!.cloneNode(true) as HTMLLabelElement;
    label.dataset.deck = id;
    label.querySelector("strong")!.textContent = name;
    const radio = label.querySelector("input")!;
    radio.name = lobby ? "room-deck" : "deck";
    radio.value = id;
    radio.onchange = () => {
      myDeck = id;
      save("deck", id);
      refreshDeck();
    };
    if (lobby) {
      // Pfeiltasten wechseln das Deck, ohne den Dialog zu schließen.
      radio.onclick = event => { if (event.detail) deckPicker.close(); };
      radio.onkeydown = event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          radio.click();
          deckPicker.close();
        }
      };
    }
    radios.push(radio);
    options.append(label);
  }
}
choose.onclick = () => {
  deckPicker.showModal();
  deckPicker.querySelector<HTMLInputElement>("input:checked")?.focus();
};
deckPicker.querySelector("header button")!.addEventListener("click", () => deckPicker.close());
refreshDeck();
