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

// Ein Set gruppiert die Vorschau. Kauf, Loot und Auswahl bleiben pro Gegenstand.
export const skinSets = [
  { name: "Klassik", deck: "classic", background: "anthrazit", floorName: "Anthrazit", table: "standard" },
  { name: "Nordlicht", deck: "aurora", background: "nebula", floorName: "Sternennebel", table: "aurora-table" },
  { name: "Obsidian", deck: "obsidian", background: "obsidian-floor", floorName: "Obsidian", table: "obsidian-table" },
  { name: "Emerald", deck: "emerald", background: "jade", floorName: "Jade", table: "emerald-table" },
  { name: "Ancient", deck: "ancient", background: "ancient-floor", floorName: "Ancient", table: "ancient-table" },
  { name: "Sakura", deck: "sakura", background: "sakura-floor", floorName: "Sakura", table: "sakura-table" },
  { name: "Glühwürmchennacht", deck: "firefly", background: "firefly-floor", floorName: "Glühwürmchennacht", table: "firefly-table" },
  { name: "Midnight Shrine", tableName: "Küstenwind", deck: "coast", background: "coast-floor", floorName: "Küstenwind", table: "coast-table" },
] as const;

function skins(kind: Exclude<Kind, "avatar">): Item[] {
  return skinSets.map(set => {
    const id = set[kind];
    const name = kind === "background" ? set.floorName : id === "standard" ? "Standard"
      : kind === "table" && "tableName" in set ? set.tableName : set.name;
    return set.deck === "classic"
      ? { id, kind, name, rarity: "gewöhnlich", price: 0, free: true }
      : { id, kind, name, rarity: "legendär", price: premium };
  });
}

export const catalog: readonly Item[] = [...avatars, ...skins("deck"),
  { id: "heimweg", kind: "deck", name: "Heimweg", rarity: "legendär", price: premium },
  { id: "sommerbrise", kind: "deck", name: "Sommerbrise", rarity: "legendär", price: premium },
  ...skins("background"), ...skins("table")];
const byId = new Map(catalog.map(item => [item.id, item]));

export function item(id: unknown): Item | undefined {
  return typeof id === "string" ? byId.get(id) : undefined;
}

// Besitzt der Account den Gegenstand? Kostenlose Gegenstände gehören allen.
export function owns(unlocked: readonly string[], id: string) {
  return Boolean(item(id)?.free) || unlocked.includes(id);
}
