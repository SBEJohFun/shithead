// Lootboxen (#64) für Server und Browser. Nur der Server würfelt, der Browser zeigt Tabelle und Ergebnis.
// Wahrscheinlichkeiten sind ein Vorschlag und werden mit dem Product Owner abgestimmt.
// Nur Spielwährung und Belohnungen, keine Käufe mit echtem Geld.
import { catalog, owns, type Item, type Kind, type Rarity } from "./catalog.js";

export type Prize = { crystals: number } | { kind: Kind };

// Anteile in Prozent, zusammen 100.
export const lootTable: readonly { chance: number; prize: Prize }[] = [
  { chance: 15, prize: { crystals: 10 } },
  { chance: 10, prize: { crystals: 20 } },
  { chance: 7, prize: { crystals: 50 } },
  { chance: 4, prize: { crystals: 100 } },
  { chance: 2, prize: { crystals: 500 } },
  { chance: 53, prize: { kind: "avatar" } },
  { chance: 3, prize: { kind: "deck" } },
  { chance: 3, prize: { kind: "background" } },
  { chance: 3, prize: { kind: "table" } },
];

// Innerhalb eines Avatar-Gewinns entscheidet die Seltenheit.
export const avatarOdds: Record<Rarity, number> = { "gewöhnlich": 50, "selten": 30, "episch": 15, "legendär": 5 };

// Doppelte Gegenstände werden zur Hälfte des Shoppreises in Kristalle umgewandelt.
export const duplicateShare = 0.5;
// Gibt es von einer Art noch nichts zu gewinnen (Böden vor #71, Tischskins vor #56), gibt es Kristalle.
export const emptyKindCrystals = 100;

export type Loot =
  | { crystals: number }
  | { item: Item; duplicate: false }
  | { item: Item; duplicate: true; crystals: number };

function pick<T>(entries: readonly T[], weight: (entry: T) => number, random: () => number): T {
  const total = entries.reduce((sum, entry) => sum + weight(entry), 0);
  let roll = random() * total;
  for (const entry of entries) {
    roll -= weight(entry);
    if (roll < 0) return entry;
  }
  return entries[entries.length - 1];
}

// random liefert Zahlen in [0, 1). Der Server übergibt einen kryptografischen Zufall.
export function rollLoot(unlocked: readonly string[], random: () => number): Loot {
  const { prize } = pick(lootTable, entry => entry.chance, random);
  if ("crystals" in prize) return { crystals: prize.crystals };
  const pool = catalog.filter(entry => entry.kind === prize.kind && !entry.free);
  if (!pool.length) return { crystals: emptyKindCrystals };
  let choices = pool;
  if (prize.kind === "avatar") {
    const rarities = (Object.keys(avatarOdds) as Rarity[]).filter(r => pool.some(entry => entry.rarity === r));
    const rarity = pick(rarities, r => avatarOdds[r], random);
    choices = pool.filter(entry => entry.rarity === rarity);
  }
  const item = choices[Math.floor(random() * choices.length)];
  return owns(unlocked, item.id)
    ? { item, duplicate: true, crystals: Math.round(item.price * duplicateShare) }
    : { item, duplicate: false };
}
