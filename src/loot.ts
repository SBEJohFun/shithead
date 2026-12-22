// Lootboxen (#64, #83) für Server und Browser. Nur der Server würfelt, der Browser zeigt Chancen und Ergebnis.
// Nur Spielwährung und Belohnungen, keine Käufe mit echtem Geld.
import { catalog, type Item, type Kind, type Rarity } from "./catalog.js";

// Einheitspreis für eine ungeöffnete Box, unabhängig von den persönlichen Chancen.
export const boxPrice = 125;

export type Prize = { crystals: number } | { kind: Kind };
export type Odds = { chance: number; prize: Prize }[];

// Startchancen in Prozent, zusammen 100. Die tatsächliche Verteilung liefert lootOdds.
export const lootTable: readonly { chance: number; prize: Prize }[] = [
  { chance: 18, prize: { crystals: 10 } },
  { chance: 12, prize: { crystals: 20 } },
  { chance: 8.5, prize: { crystals: 50 } },
  { chance: 4.5, prize: { crystals: 100 } },
  { chance: 2.5, prize: { crystals: 500 } },
  { chance: 53, prize: { kind: "avatar" } },
  { chance: 0.5, prize: { kind: "deck" } },
  { chance: 0.5, prize: { kind: "background" } },
  { chance: 0.5, prize: { kind: "table" } },
];

// Innerhalb eines Avatar-Gewinns entscheidet die Seltenheit.
export const avatarOdds: Record<Rarity, number> = { "gewöhnlich": 50, "selten": 30, "episch": 15, "legendär": 5 };

// Sind alle Avatare freigeschaltet, zählen die übrigen Arten so viel mehr.
export const afterAvatarsFactor = 2;

export type Loot = { crystals: number } | { item: Item };

// Noch nicht freigeschaltete Gegenstände einer Art. Kostenlose gehören ohnehin allen.
export function missing(kind: Kind, unlocked: readonly string[]) {
  return catalog.filter(entry => entry.kind === kind && !entry.free && !unlocked.includes(entry.id));
}

// Aktuelle Verteilung für einen Account (#83). Vollständige Arten fallen weg, ihre Chance geht an die Kristalle,
// aufgeteilt im Verhältnis der Kristallstufen. Ohne fehlende Avatare verdoppeln sich die übrigen Arten.
export function lootOdds(unlocked: readonly string[]): Odds {
  const avatarsDone = !missing("avatar", unlocked).length;
  const items: Odds = [];
  for (const { chance, prize } of lootTable) {
    if (!("kind" in prize) || !missing(prize.kind, unlocked).length) continue;
    items.push({ chance: prize.kind !== "avatar" && avatarsDone ? chance * afterAvatarsFactor : chance, prize });
  }
  const crystals = lootTable.filter(entry => "crystals" in entry.prize);
  const base = crystals.reduce((sum, entry) => sum + entry.chance, 0);
  const share = (100 - items.reduce((sum, entry) => sum + entry.chance, 0)) / base;
  return [...crystals.map(({ chance, prize }) => ({ chance: chance * share, prize })), ...items];
}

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
// Es wird nur aus fehlenden Gegenständen gezogen, Doppelte gibt es nicht.
export function rollLoot(unlocked: readonly string[], random: () => number): Loot {
  const { prize } = pick(lootOdds(unlocked), entry => entry.chance, random);
  if ("crystals" in prize) return { crystals: prize.crystals };
  let pool = missing(prize.kind, unlocked);
  if (prize.kind === "avatar") {
    const rarities = (Object.keys(avatarOdds) as Rarity[]).filter(r => pool.some(entry => entry.rarity === r));
    const rarity = pick(rarities, r => avatarOdds[r], random);
    pool = pool.filter(entry => entry.rarity === rarity);
  }
  return { item: pool[Math.floor(random() * pool.length)] };
}
