import { avatarLook, maxStars, starSprite, starCost } from "./avatars.js";
import { item, owns } from "./catalog.js";
import { chooseLook, player, upgradeAvatar } from "./inventory.js";
import { aura, playUpgrade, reducedMotion } from "./celebrate.js";

const motion = document.querySelector<HTMLInputElement>("#animate-avatars")!;
const panel = document.querySelector<HTMLElement>("#star-panel")!;
const options = panel.querySelector<HTMLElement>("#star-options")!;
const upgrade = panel.querySelector<HTMLButtonElement>("#upgrade")!;
const error = panel.querySelector<HTMLElement>("#star-error")!;
const wallet = document.querySelector<HTMLElement>("#star-wallet")!;

function levelName(n: number) {
  return n === 0 ? "Original" : n === 1 ? "1 Stern" : n + " Sterne";
}

function refreshStar(icon: HTMLImageElement) {
  const size = motion.checked && !reducedMotion() && !icon.classList.contains("empty-star") ? icon.dataset.size : "still";
  icon.src = "./avatars/stars/" + size + "/" + icon.dataset.sprite + ".gif";
}

export function refreshStars() {
  document.querySelectorAll<HTMLImageElement>(".star-row img").forEach(refreshStar);
}

export function starRow(id: string, count: number, slots = maxStars, size: 32 | 48 | 96 = 48) {
  const row = document.createElement("i");
  row.className = "star-row";
  row.setAttribute("aria-hidden", "true");
  for (let i = 0; i < slots; i++) {
    const icon = new Image();
    icon.alt = "";
    icon.draggable = false;
    icon.dataset.sprite = starSprite(id);
    icon.dataset.size = String(size);
    if (i >= count) icon.classList.add("empty-star");
    refreshStar(icon);
    row.append(icon);
  }
  return row;
}

// Das Bild behält data-avatar, damit die Animation weiterhin umgeschaltet werden kann.
export function framed(image: HTMLImageElement, level: number) {
  if (!level) return image;
  const frame = document.createElement("i");
  frame.className = image.className + " star-frame";
  image.className = "star-art";
  frame.dataset.level = String(level);
  frame.title = levelName(level);
  frame.setAttribute("role", "img");
  frame.setAttribute("aria-label", frame.title);
  frame.append(image, starRow(image.dataset.avatar!, level, level, frame.classList.contains("avatar") ? 32 : 48));
  if (level >= maxStars) frame.prepend(aura(starSprite(image.dataset.avatar!)));
  return frame;
}

export function showStars(id: string, image: (level: number) => HTMLImageElement) {
  const visible = !!player && owns(player.unlocked, id);
  panel.hidden = wallet.hidden = !visible;
  if (!player || !visible) return;

  const reached = player.stars?.[id] ?? 0;
  const active = avatarLook(player, id);
  const maxed = reached >= maxStars;
  const missing = starCost - player.crystals;
  const name = item(id)!.name;
  error.textContent = "";
  wallet.querySelector("span")!.textContent = player.crystals + " Kristalle";
  panel.querySelector("#star-name")!.textContent = name;
  panel.querySelector("#star-preview")!.replaceChildren(framed(image(active), active));
  panel.querySelector("#star-count")!.textContent = reached + " von " + maxStars + " Sternen erreicht";
  panel.querySelector("#star-active")!.textContent = "Aktiv · " + levelName(active);

  async function run(action: () => Promise<void>) {
    panel.inert = true;
    try {
      await action();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Bitte versuche es erneut.";
      if (panel.hidden) document.querySelector("#deck-note")!.textContent = message;
      else error.textContent = message;
    } finally {
      panel.inert = false;
      options.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    }
  }

  options.replaceChildren();
  for (let level = 0; level <= maxStars; level++) {
    const button = document.createElement("button");
    button.disabled = level > reached;
    button.setAttribute("aria-pressed", String(level === active));
    button.append(framed(image(level), level), levelName(level));
    button.onclick = () => {
      if (level !== active) void run(() => chooseLook(id, level));
    };
    options.append(button);
  }

  upgrade.disabled = maxed || missing > 0;
  if (maxed) upgrade.textContent = "Maximalstufe erreicht";
  else upgrade.replaceChildren("Aufwerten", wallet.querySelector("svg")!.cloneNode(true), String(starCost));
  upgrade.setAttribute("aria-label", maxed ? upgrade.textContent! : name + " für " + starCost + " Kristalle aufwerten");
  panel.querySelector("#star-hint")!.textContent = maxed ? "Alle Designs freigeschaltet"
    : missing > 0 ? "Dir fehlen " + missing + " Kristalle."
    : "Aktiviert das " + (reached + 1) + "-Stern" + (reached ? "e" : "") + "-Design";
  upgrade.onclick = () => run(async () => {
    await upgradeAvatar(id);
    // applyAccount baut das Panel synchron neu auf, der neue Stern ist der letzte in der Vorschau.
    const star = document.querySelector<HTMLImageElement>("#star-preview .star-row img:last-child");
    panel.inert = true;
    await playUpgrade(star, starSprite(id), document.querySelector<HTMLElement>("#cosmetics")!);
  });
}
