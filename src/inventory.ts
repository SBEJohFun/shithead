import { item, owns } from "./catalog.js";
import { boxPrice, type Loot } from "./loot.js";
import type { AvatarLevels } from "./avatars.js";

export interface Player extends AvatarLevels {
  name: string;
  level: number;
  xp: number;
  boxes: number;
  crystals: number;
  starter: string | null;
  unlocked: string[];
  selection: Record<string, string>;
}

export let player: Player | null = null;
export function applyAccount(next: Player | null) {
  player = next;
  document.dispatchEvent(new Event("inventory"));
}

export async function accountRequest(body: object) {
  const response = await fetch("./api/account", {
    method: "POST", redirect: "error", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) throw new AccountError(data.error || "Bitte versuche es erneut.", response.status);
  return data as { account: Player | null; loot?: Loot };
}

export class AccountError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

let pending: Promise<Loot | undefined> | undefined;
export async function waitForInventory() {
  await pending?.catch(() => undefined);
}

async function change(body: { action: string; price?: number; balance?: number; avatar?: string; stars?: number; kind?: string; id?: string }) {
  if (!player) throw new Error("Bitte melde dich erneut an.");
  if (pending) throw new Error("Bitte warte, bis die Auswahl gespeichert ist.");
  const name = player.name;
  pending = (async () => {
    try {
      const result = await accountRequest(body);
      if (player?.name === name) applyAccount(result.account);
      return result.loot;
    } catch (error) {
      if (!(error instanceof AccountError)) throw new Error("Verbindung unterbrochen. Bitte prüfe deinen Kontostand.");
      if (error.status === 401) applyAccount(null);
      if (error.status === 409) {
        const { account } = await accountRequest({ action: "me" });
        applyAccount(account);
        if (body.action === "starter" && account?.starter) return;
      }
      throw error;
    }
  })();
  try { return await pending; }
  finally { pending = undefined; }
}

export async function selectItem(id: string) {
  const entry = item(id);
  if (!entry || !player || !owns(player.unlocked, id)) throw new Error("Noch nicht freigeschaltet.");
  await change({ action: "select", kind: entry.kind, id });
}

export async function setStarter(avatar: string) {
  await change({ action: "starter", avatar });
}

export async function buyBox(balance: number) {
  await change({ action: "buyBox", price: boxPrice, balance });
}

export async function openBox(): Promise<Loot> {
  const loot = await change({ action: "openBox" });
  if (!loot) throw new Error("Kein Ergebnis erhalten. Bitte prüfe deinen Kontostand.");
  return loot;
}

export async function buyItem(id: string) {
  await change({ action: "buy", id });
}

export async function upgradeAvatar(avatar: string) {
  await change({ action: "upgrade", avatar });
}

export async function chooseLook(avatar: string, stars: number) {
  await change({ action: "look", avatar, stars });
}
