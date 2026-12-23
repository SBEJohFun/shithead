import { accountRequest, AccountError, player, applyAccount, waitForInventory } from "./inventory.js";
import { chooseStarter } from "./starter.js";
import { showBoxes } from "./boxes.js";
import { styledAvatar, myAvatar } from "./cosmetics.js";
import { levelMeter } from "./level.js";
import type { Reward } from "./reward.js";

export const account = document.querySelector<HTMLElement>("#account")!;
const form = document.querySelector<HTMLFormElement>("#account-form")!;
const username = document.querySelector<HTMLInputElement>("#username")!;
const password = document.querySelector<HTMLInputElement>("#password")!;
const confirmation = document.querySelector<HTMLInputElement>("#confirmation")!;
const login = document.querySelector<HTMLButtonElement>("#login")!;
const register = document.querySelector<HTMLButtonElement>("#register")!;
const submit = document.querySelector<HTMLButtonElement>("#account-submit")!;
const signIn = document.querySelector<HTMLElement>("#sign-in")!;
const profile = document.querySelector<HTMLButtonElement>("#profile")!;
const profileInfo = document.createElement("span");
profileInfo.className = "profile-info";
const panel = document.querySelector<HTMLElement>("#profile-panel")!;
const profileName = document.querySelector<HTMLElement>("#profile-name")!;
const signOut = document.querySelector<HTMLButtonElement>("#sign-out")!;
const status = document.querySelector<HTMLElement>("#account-status")!;
const error = document.querySelector<HTMLElement>("#account-error")!;
const logoutError = document.querySelector<HTMLElement>("#logout-error")!;
const nickname = document.querySelector<HTMLInputElement>("#nickname")!;
const pages = location.hostname.endsWith(".github.io");
const guest = status.textContent;
function setPending(busy: boolean) {
  for (const button of [login, register, submit, signOut]) button.disabled = busy;
  for (const field of [username, password, confirmation]) field.readOnly = busy;
  submit.textContent = busy ? "Bitte warten …" : confirmation.disabled ? "Anmelden" : "Konto erstellen";
}

let revision = 0;

function mode(create: boolean) {
  login.setAttribute("aria-pressed", String(!create));
  register.setAttribute("aria-pressed", String(create));
  for (const element of form.querySelectorAll<HTMLElement>("small, #repeat")) element.hidden = !create;
  confirmation.disabled = !create;
  password.autocomplete = create ? "new-password" : "current-password";
  password.value = confirmation.value = "";
  submit.textContent = create ? "Konto erstellen" : "Anmelden";
  error.textContent = "";
}

login.onclick = () => mode(false);
register.onclick = () => mode(true);

function showProgress(level: number, xp: number) {
  const name = document.createElement("bdi");
  name.textContent = profileName.textContent;
  const meter = levelMeter(level, xp);
  profileInfo.replaceChildren(name, meter);
  profile.setAttribute("aria-label", `${name.textContent} – ${meter.textContent} – Mein Konto`);
}

document.addEventListener("reward", event => {
  if (profile.hidden) return;
  const { level, xp, balance } = (event as CustomEvent<Reward>).detail;
  showProgress(level, xp);
  if (player && balance !== undefined) {
    player.level = level;
    player.xp = xp;
    player.crystals = balance;
    document.querySelector("#crystals")!.textContent = "◆ " + balance;
    document.querySelector("#crystals")!.setAttribute("aria-label", balance + " Kristalle");
  }
});

document.querySelector<HTMLButtonElement>("#open-inventory")!.onclick = () => {
  panel.hidePopover();
  showBoxes();
};

document.addEventListener("inventory", () => {
  const name = player?.name;
  signIn.hidden = !!name;
  profile.hidden = !name;
  profileName.textContent = name ?? "";
  if (player) {
    document.querySelector("#box-count")!.textContent = player.boxes + (player.boxes === 1 ? " Lootbox" : " Lootboxen");
    document.querySelector("#crystals")!.textContent = "◆ " + player.crystals;
    document.querySelector("#crystals")!.setAttribute("aria-label", player.crystals + " Kristalle");
    showProgress(player.level, player.xp);
    profile.replaceChildren(styledAvatar(player.selection?.avatar ?? myAvatar), profileInfo);
  } else {
    panel.hidePopover?.();
    profileInfo.replaceChildren();
    profile.replaceChildren();
    profile.removeAttribute("aria-label");
  }
  status.textContent = name ? "Angemeldet als " + name : guest;
  if (name || nickname.readOnly) nickname.value = name ?? "";
  nickname.readOnly = !!name;
});

type Action = "me" | "login" | "register" | "logout";

async function request(action: Action) {
  if (pages || submit.disabled) return;
  const current = ++revision;
  const credentials = action === "register" || action === "login";
  if (action !== "me") {
    setPending(true);
    error.textContent = logoutError.textContent = "";
  }
  try {
    await waitForInventory();
    const data = await accountRequest(credentials
      ? { action, name: username.value.trim(), password: password.value } : { action });
    if (current !== revision) return;
    applyAccount(data.account);
    if (credentials) form.reset();
    if (action === "logout") signIn.focus({ preventScroll: true });
    if (player && !player.starter) await chooseStarter();
    if (player && !account.hidden) location.replace("#menue");
  } catch (reason) {
    if (current !== revision) return;
    if (action === "me") {
      status.textContent = "Kontostatus nicht verfügbar. Gastspiel ohne Fortschritt möglich.";
    } else {
      (credentials ? error : logoutError).textContent = reason instanceof AccountError ? reason.message : "Server nicht erreichbar. Bitte versuche es erneut.";
    }
  } finally {
    if (action !== "me") setPending(false);
  }
}

form.onsubmit = event => {
  event.preventDefault();
  if (!confirmation.disabled && password.value !== confirmation.value) {
    error.textContent = "Die Passwörter stimmen nicht überein.";
    confirmation.focus();
    return;
  }
  void request(confirmation.disabled ? "login" : "register");
};
signOut.onclick = () => void request("logout");

export async function updateAccount(page: HTMLElement) {
  form.reset();
  mode(false);
  logoutError.textContent = "";
  form.hidden = pages;
  document.querySelector<HTMLElement>("#account-server")!.hidden = !pages;
  if (!pages && (revision === 0 || ["account", "home", "lobby", "cosmetics", "shop"].includes(page.id))) await request("me");
  if (player && !player.starter) await chooseStarter();
}
