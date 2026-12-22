import { catalog, kinds, type Item, type Kind } from "./catalog.js";
import { deck, renderCardFace } from "./cards.js";
import { avatarImage, surfaceSample } from "./cosmetics.js";
import { showBoxes } from "./boxes.js";
import { buyItem, player, selectItem } from "./inventory.js";

export const shop = document.querySelector<HTMLElement>("#shop")!;
const tabs = shop.querySelector(".categories")!;
const offers = shop.querySelector<HTMLElement>("#offers")!;
const pager = shop.querySelector<HTMLElement>("#shop-pages")!;
const [previous, next] = pager.querySelectorAll("button");
const dialog = shop.querySelector("dialog")!;
const [cancel, confirm] = dialog.querySelectorAll("button");
const titles = { avatar: "Avatare", deck: "Kartendecks", background: "Böden", table: "Tischskins" };
const featured = ["B8", "B2d", "B4a", "B1a", "B6c", "B10"];
const priority = (entry: Item) => featured.includes(entry.id) ? featured.indexOf(entry.id) : featured.length;
const products = catalog.filter(entry => !entry.free).sort((a, b) => priority(a) - priority(b));
const pageSize = 6;
let category: Kind = "avatar";
let page = 0;
let busy = false;

for (const kind of kinds) {
  const button = document.createElement("button");
  button.textContent = titles[kind];
  button.dataset.kind = kind;
  button.onclick = () => {
    category = kind;
    page = 0;
    showShop();
  };
  tabs.append(button);
}

const boxes = document.createElement("button");
boxes.textContent = "Boxen";
boxes.setAttribute("aria-haspopup", "dialog");
boxes.onclick = () => showBoxes();
tabs.append(boxes);
document.addEventListener("inventory", () => {
  if (!shop.hidden) showShop();
});

function turn(delta: number) {
  page += delta;
  showShop();
  shop.scrollIntoView();
}
previous.onclick = () => turn(-1);
next.onclick = () => turn(1);

function preview({ kind, id }: Item) {
  if (kind === "avatar") return avatarImage(id, true);
  if (kind === "deck") {
    const template = document.querySelector<HTMLTemplateElement>("#deck-option")!;
    const sample = template.content.querySelector(".deck-preview")!.cloneNode(true) as HTMLElement;
    sample.dataset.deck = id;
    sample.querySelectorAll<HTMLElement>("[data-card]").forEach(face => {
      renderCardFace(face, deck.find(card => card.id === face.dataset.card)!);
    });
    return sample;
  }
  return surfaceSample(kind, id);
}

function offer(entry: Item) {
  const tile = document.createElement("article");
  tile.dataset.rarity = entry.rarity;
  const stage = document.createElement("div");
  stage.className = "offer-art";
  stage.append(preview(entry));
  const name = document.createElement("strong");
  name.textContent = entry.name;
  const rarity = document.createElement("small");
  rarity.textContent = entry.rarity;
  const action = document.createElement("button");
  const owned = player?.unlocked.includes(entry.id);
  const missing = entry.price - (player?.crystals ?? 0);
  const equipped = player?.selection[entry.kind] === entry.id;
  if (owned) {
    action.className = "owned";
    action.textContent = equipped ? "Ausgerüstet" : "Im Besitz";
    action.disabled = equipped;
    action.title = equipped ? "Ausgerüstet" : "Ausrüsten";
    rarity.append(" · " + entry.price + " Kristalle");
  } else {
    action.disabled = !player || missing > 0;
    if (!action.disabled) {
      action.className = "primary";
      action.append("Kaufen");
    }
    action.append(shop.querySelector(".wallet svg")!.cloneNode(true), String(entry.price));
    if (player && missing > 0) action.append(" · " + missing + " fehlen");
  }
  const label = owned ? action.title : (action.disabled ? "" : "Kaufen für ") + entry.price + " Kristalle";
  action.setAttribute("aria-label", entry.name + " – " + label);
  action.onclick = () => openDialog(entry, !!owned);
  tile.append(stage, name, rarity, action);
  return tile;
}

export function showShop() {
  shop.querySelector("#balance")!.textContent = (player?.crystals ?? "–") + " Kristalle";
  shop.querySelector<HTMLElement>("#shop-guest")!.hidden = !!player;
  boxes.disabled = !player;
  tabs.querySelectorAll<HTMLButtonElement>("button[data-kind]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.kind === category));
  });
  const items = products.filter(entry => entry.kind === category);
  offers.replaceChildren(...items.slice(page * pageSize, (page + 1) * pageSize).map(offer));
  if (!items.length) offers.textContent = "Zurzeit gibt es keine " + titles[category] + " zu kaufen.";
  const count = Math.ceil(items.length / pageSize);
  pager.hidden = count <= 1;
  previous.disabled = page === 0;
  next.disabled = page + 1 >= count;
  pager.querySelector("span")!.textContent = (page + 1) + " / " + count;
}

dialog.oncancel = event => { if (busy) event.preventDefault(); };
cancel.onclick = () => dialog.close();

function openDialog(entry: Item, owned: boolean) {
  const heading = dialog.querySelector("h2")!;
  const balance = dialog.querySelector("#purchase-balance")!;
  const error = dialog.querySelector("[role=alert]")!;
  function update() {
    heading.textContent = entry.name + (owned ? " ausrüsten?" : " für " + entry.price + " Kristalle kaufen?");
    balance.textContent = "Guthaben · " + player?.crystals + " Kristalle";
    confirm.textContent = owned ? "Ausrüsten" : "Kaufen";
    cancel.textContent = owned ? "Schließen" : "Abbrechen";
    error.textContent = "";
  }
  update();
  confirm.disabled = false;
  dialog.showModal();
  confirm.onclick = async () => {
    if (busy) return;
    busy = cancel.disabled = confirm.disabled = true;
    try {
      if (owned) {
        await selectItem(entry.id);
        dialog.close();
      } else {
        await buyItem(entry.id);
        owned = true;
        update();
        heading.textContent = entry.name + " gekauft! Jetzt ausrüsten?";
      }
    } catch (reason) {
      error.textContent = reason instanceof Error ? reason.message : "Bitte versuche es erneut.";
      balance.textContent = player ? "Guthaben · " + player.crystals + " Kristalle" : "";
    } finally {
      busy = cancel.disabled = false;
      confirm.disabled = !!error.textContent;
      if (dialog.open) cancel.focus();
      if (!shop.hidden) showShop();
    }
  };
}
