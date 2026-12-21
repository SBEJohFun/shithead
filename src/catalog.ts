// Kosmetik-Katalog (#60) für Server und Browser. IDs sind dauerhaft, weil Accounts sie speichern.
// Seltenheiten und Preise sind ein Vorschlag und werden mit dem Product Owner abgestimmt.
import { sets } from "./avatars.js";

// background: Boden rund um den Tisch (#71), table: Tischoberfläche (#56). Profil-Icons sind Avatare (#82).
export type Kind = "avatar" | "deck" | "background" | "table";
export type Rarity = "gewöhnlich" | "selten" | "episch" | "legendär";

export interface Item {
  id: string;
  kind: Kind;
  name: string;
  rarity: Rarity;
  price: number; // Kristalle im Shop
  free?: boolean; // gehört jedem Account ohne Freischalten
}

export const kinds: readonly Kind[] = ["avatar", "deck", "background", "table"];
export const rarities: readonly Rarity[] = ["gewöhnlich", "selten", "episch", "legendär"];
export const avatarPrices: Record<Rarity, number> = { "gewöhnlich": 100, "selten": 200, "episch": 350, "legendär": 500 };
const premium = 1000; // Kartendecks, Hintergründe und Tischskins

// Waldclub gewöhnlich. In den Pixelgruppen ist das Original (B1 … B10) legendär,
// die Varianten a und b sind selten, c und d episch.
function avatarRarity(id: string): Rarity {
  if (id.startsWith("A")) return "gewöhnlich";
  const suffix = id.match(/[a-d]$/)?.[0];
  return !suffix ? "legendär" : suffix === "a" || suffix === "b" ? "selten" : "episch";
}

const avatars: Item[] = sets.flatMap(set => set.avatars.map(({ id, name }) => {
  const rarity = avatarRarity(id);
  return { id, kind: "avatar" as const, name, rarity, price: avatarPrices[rarity] };
}));

const decks: Item[] = [
  { id: "classic", kind: "deck", name: "Klassik", rarity: "gewöhnlich", price: 0, free: true },
  ...[["aurora", "Nordlicht"], ["obsidian", "Obsidian"], ["emerald", "Emerald"], ["ancient", "Ancient"], ["sakura", "Sakura"]]
    .map(([id, name]) => ({ id, kind: "deck" as const, name, rarity: "legendär" as const, price: premium })),
];

// Weitere Böden kommen mit #71, weitere Tischskins mit #56.
const backgrounds: Item[] = [
  { id: "anthrazit", kind: "background", name: "Anthrazit", rarity: "gewöhnlich", price: 0, free: true },
  { id: "nebula", kind: "background", name: "Sternennebel", rarity: "legendär", price: premium },
  { id: "jade", kind: "background", name: "Jade", rarity: "legendär", price: premium },
];
const tables: Item[] = [
  { id: "standard", kind: "table", name: "Standard", rarity: "gewöhnlich", price: 0, free: true },
];

export const catalog: readonly Item[] = [...avatars, ...decks, ...backgrounds, ...tables];
const byId = new Map(catalog.map(item => [item.id, item]));

export function item(id: unknown): Item | undefined {
  return typeof id === "string" ? byId.get(id) : undefined;
}

// Besitzt der Account den Gegenstand? Kostenlose Gegenstände gehören allen.
export function owns(unlocked: readonly string[], id: string) {
  return Boolean(item(id)?.free) || unlocked.includes(id);
}
