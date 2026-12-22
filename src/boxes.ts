import { rarities, type Kind, type Rarity } from "./catalog.js";
import { chest } from "./chest.js";
import { avatarImage, surfaceSample } from "./cosmetics.js";
import { buyBox, openBox, player, selectItem } from "./inventory.js";
import { boxPrice, avatarOdds, lootOdds, missing, type Loot } from "./loot.js";

const tones: Record<Rarity, string> = {
  gewöhnlich: "#b8efcb", selten: "#72ceff", episch: "#da97ff", legendär: "#ffcd59",
};
const names: Record<Kind, string> = {
  avatar: "Avatar", deck: "Kartendeck", table: "Tischskin", background: "Bodenskin",
};

const dialog = document.createElement("dialog");
dialog.id = "boxes";
dialog.setAttribute("aria-labelledby", "box-title");
dialog.innerHTML = `
  <header>
    <h2 id="box-title">Lootboxen</h2>
    <button id="box-chances" aria-expanded="false" aria-controls="box-odds">ⓘ Chancen</button>
    <button id="box-close" aria-label="Schließen">×</button>
  </header>
  <div id="box-odds" hidden></div>
  <section id="box-content">
    <p id="box-balance"></p>
    <div class="box-stage" aria-hidden="true"></div>
    <div id="box-result" role="status" aria-atomic="true"></div>
    <div class="box-actions">
      <button id="equip-loot" hidden>Ausrüsten</button>
      <button id="open-box" class="primary">Öffnen</button>
    </div>
    <div id="box-shop">
      <button id="buy-box"><svg class="gem" aria-hidden="true"><use href="#gem"/></svg>Box kaufen · ${boxPrice} Kristalle</button>
      <p id="box-shortfall"></p>
      <div id="box-confirm" hidden>
        <p id="box-summary"></p>
        <div class="box-actions">
          <button id="box-cancel">Abbrechen</button>
          <button id="box-pay" class="primary">Kaufen</button>
        </div>
      </div>
    </div>
    <p id="box-error" role="alert"></p>
  </section>`;
document.body.append(dialog);

const content = dialog.querySelector("section")!;
const balance = dialog.querySelector("#box-balance")!;
const stage = dialog.querySelector(".box-stage")!;
const result = dialog.querySelector("#box-result")!;
const error = dialog.querySelector("#box-error")!;
const odds = dialog.querySelector<HTMLElement>("#box-odds")!;
const info = dialog.querySelector<HTMLButtonElement>("#box-chances")!;
const close = dialog.querySelector<HTMLButtonElement>("#box-close")!;
const open = dialog.querySelector<HTMLButtonElement>("#open-box")!;
const equip = dialog.querySelector<HTMLButtonElement>("#equip-loot")!;

const buy = dialog.querySelector<HTMLButtonElement>("#buy-box")!;
const shortfall = dialog.querySelector<HTMLElement>("#box-shortfall")!;
const confirmation = dialog.querySelector<HTMLElement>("#box-confirm")!;
const cancel = dialog.querySelector<HTMLButtonElement>("#box-cancel")!;
const pay = dialog.querySelector<HTMLButtonElement>("#box-pay")!;

function confirmPurchase(show: boolean) {
  confirmation.hidden = !show;
  buy.hidden = show;
  open.disabled = show || !player?.boxes;
  equip.disabled = show;
}

buy.onclick = () => {
  if (!player) return;
  const balance = player.crystals;
  error.textContent = "";
  dialog.querySelector("#box-summary")!.textContent =
    `1 Lootbox für ${boxPrice} Kristalle kaufen? Danach hast du ${balance - boxPrice} Kristalle.`;
  confirmPurchase(true);
  cancel.focus();
  pay.onclick = () => {
    if (confirmation.hidden) return;
    confirmPurchase(false);
    void run(async () => {
      await buyBox(balance);
      resetChest();
      result.textContent = "1 Lootbox gekauft. Du kannst sie jetzt oder später öffnen.";
    });
  };
};
cancel.onclick = () => {
  confirmPurchase(false);
  buy.focus();
};

function chanceRow(label: string, value: number) {
  const row = document.createElement("div");
  const percent = document.createElement("b");
  percent.textContent = value.toLocaleString("de-DE", { maximumFractionDigits: 2 }) + " %";
  row.append(label, percent);
  odds.append(row);
}

// Dieselben Anteile und derselbe verfügbare Katalog wie beim Wurf auf dem Server.
function showOdds() {
  odds.replaceChildren();
  if (!player) return;
  const { unlocked } = player;
  for (const { chance, prize } of lootOdds(unlocked)) {
    chanceRow("crystals" in prize ? prize.crystals + " Kristalle" : names[prize.kind], chance);
  }
  const note = document.createElement("p");
  note.textContent = "Deine Chancen passen sich deiner Sammlung an. Jeder Gegenstand ist neu. Vollständige Kategorien entfallen.";
  odds.append(note);
  const pool = missing("avatar", unlocked);
  if (!pool.length) return;
  const heading = document.createElement("h3");
  heading.textContent = "Wenn du einen Avatar ziehst";
  odds.append(heading);
  const available = rarities.filter(r => pool.some(i => i.rarity === r));
  const sum = available.reduce((total, r) => total + avatarOdds[r], 0);
  for (const rarity of available) chanceRow(rarity, avatarOdds[rarity] * 100 / sum);
}

function toggleOdds(show: boolean) {
  if (show) showOdds();
  info.setAttribute("aria-expanded", String(show));
  info.textContent = show ? "Zurück" : "ⓘ Chancen";
  odds.hidden = !show;
  content.hidden = show;
  dialog.scrollTop = 0;
}

function updateBalance() {
  const missing = boxPrice - (player?.crystals ?? 0);
  buy.disabled = !player?.starter || missing > 0;
  shortfall.textContent = player && missing > 0 ? `Dir fehlen ${missing} Kristalle.` : "";
  if (!player) {
    balance.textContent = "";
    equip.hidden = open.disabled = true;
    open.textContent = "Anmeldung erforderlich";
    return;
  }
  balance.textContent = `${player.boxes} ${player.boxes === 1 ? "Box" : "Boxen"} · ${player.crystals} Kristalle`;
  open.disabled = !player.boxes;
  open.textContent = player.boxes ? "Öffnen" : "Keine Box übrig";
}

function showPrize(loot: Loot) {
  const title = document.createElement("strong");
  let detail = "";
  equip.hidden = true;
  stage.replaceChildren();
  if ("item" in loot) {
    const { id, name, rarity, kind } = loot.item;
    title.textContent = name;
    detail = `${names[kind]} · ${rarity}`;
    if (kind === "avatar") stage.append(avatarImage(id, true));
    else if (kind === "deck") {
      const card = document.createElement("span");
      card.className = "card back";
      card.dataset.deck = id;
      stage.append(card);
    } else {
      stage.append(surfaceSample(kind, id));
    }
    equip.hidden = false;
    equip.onclick = () => run(async () => {
      await selectItem(id);
      equip.hidden = true;
      result.append(" · Ausgerüstet");
    });
  } else {
    stage.innerHTML = `<svg viewBox="0 0 32 32" shape-rendering="crispEdges">
      <path fill="#183078" d="M3 9h4V5h18v4h4v8h-4v4h-4v4h-3v4h-4v-4h-3v-4H7v-4H3z"/>
      <path fill="#6eeafa" d="M5 11h4V7h14v4h4v4H5z"/>
      <path fill="#7e8dff" d="M5 15h22L16 27z"/>
      <path fill="#eefaff" d="M10 15l6-8 6 8zM5 4H2V2h3V0h2v2h3v2H7v3H5z"/>
      <path fill="#9affff" d="M10 15h12l-6 12z"/>
    </svg>`;
    title.textContent = `+${loot.crystals} Kristalle`;
    detail = "Deinem Konto gutgeschrieben";
  }
  stage.classList.add("won");
  result.replaceChildren(title, detail);
}

async function run(action: () => Promise<void>) {
  if (close.disabled) return;
  error.textContent = "";
  buy.disabled = close.disabled = info.disabled = open.disabled = equip.disabled = true;
  try {
    await action();
  } catch (reason) {
    error.textContent = reason instanceof Error ? reason.message : "Bitte versuche es erneut.";
  } finally {
    close.disabled = info.disabled = equip.disabled = false;
    updateBalance();
    (equip.hidden ? open.disabled ? close : open : equip).focus();
  }
}

open.onclick = () => run(async () => {
  open.textContent = "Öffne …";
  const loot = await openBox();
  content.style.setProperty("--prize", "item" in loot ? tones[loot.item.rarity] : "#74e8ff");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const box = chest();
    stage.classList.remove("won");
    stage.replaceChildren(box);
    result.textContent = "";
    equip.hidden = true;
    box.classList.add("opened");
    await new Promise(resolve => window.setTimeout(resolve, 800));
  }
  showPrize(loot);
});

info.onclick = () => toggleOdds(odds.hidden);
close.onclick = () => dialog.close();
dialog.oncancel = event => {
  if (close.disabled || !odds.hidden) event.preventDefault();
  if (!odds.hidden) toggleOdds(false);
  else if (!confirmation.hidden) {
    event.preventDefault();
    cancel.click();
  }
};

function resetChest() {
  equip.hidden = true;
  content.style.removeProperty("--prize");
  stage.classList.remove("won");
  stage.replaceChildren(chest());
}

export function showBoxes() {
  if (!player || dialog.open) return;
  confirmPurchase(false);
  updateBalance();
  toggleOdds(false);
  error.textContent = "";
  resetChest();
  result.textContent = "Pro Level gibt es eine Gratisbox. Gekaufte Boxen haben dieselben Chancen.";
  dialog.showModal();
  (open.disabled ? info : open).focus();
}
