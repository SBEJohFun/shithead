// Level und Erfahrungspunkte (#63) für Server und Browser. Nur der Server vergibt Punkte.
// Die Werte sind ein Vorschlag und werden mit dem Product Owner abgestimmt.

export type Mode = "einfach" | "normal" | "schwer" | "online";

export const maxLevel = 100;
// Punkte für Grundwert und je Mitspieler hinter dir. Schwerere Bots zählen mehr.
export const xpBase: Record<Mode, number> = { einfach: 10, normal: 15, schwer: 24, online: 50 };
export const xpPerBeaten: Record<Mode, number> = { einfach: 10, normal: 15, schwer: 24, online: 20 };

// Der Bonus gilt nur für besiegte Bots. Letzte Plätze behalten den Grundwert.
const bonusPerBot: Record<Mode, number> = { einfach: 0, normal: 1, schwer: 2, online: 0 };
export const crystalsPerPlace = 5;
export function crystalReward(place: number, players: number, mode: Mode = "einfach") {
  return crystalsPerPlace + (crystalsPerPlace + bonusPerBot[mode]) * Math.max(0, players - place);
}

// Bedarf vom Level zum nächsten: 50, 75, 100, …
export function xpForLevel(level: number) {
  return 50 + 25 * (level - 1);
}

// place 1 = Sieger, players = Anzahl Plätze inklusive Bots.
export function xpReward(mode: Mode, place: number, players: number) {
  const beaten = Math.max(0, players - place);
  return xpBase[mode] + xpPerBeaten[mode] * beaten;
}

// xp zählt innerhalb des aktuellen Levels. Liefert den neuen Stand und die Zahl der Aufstiege.
export function addXp(progress: { level: number; xp: number }, gained: number) {
  let { level, xp } = progress;
  xp += gained;
  let ups = 0;
  while (level < maxLevel && xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level++;
    ups++;
  }
  if (level >= maxLevel) xp = 0;
  return { level, xp, ups };
}
