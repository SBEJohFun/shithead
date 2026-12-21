export const starCost = 100;
export const maxStars = 3;

export interface AvatarLevels {
  stars?: Record<string, number>;
  looks?: Record<string, number>;
}

// Ohne explizite Auswahl gilt die höchste freigeschaltete Stufe.
export function avatarLook(account: AvatarLevels | null | undefined, id: string) {
  const stars = account?.stars?.[id] ?? 0;
  return Math.min(account?.looks?.[id] ?? stars, stars);
}

// IDs bleiben auch beim Umsortieren stabil. Das erste Mitglied jeder Pixelreihe ist das Original.
function collection(title: string, root: string, names: string[]) {
  return {
    title,
    avatars: names.map((name, i) => ({
      name, id: root === "A" ? "A" + (i + 1) : root + ["", "a", "b", "c", "d"][i],
    })),
  };
}

export const sets = [
  collection("Waldclub", "A", ["Fiete", "Luma", "Quak", "Bruno", "Fina", "Momo", "Bosse", "Frost", "Piko", "Flint"]),
  collection("Void", "B8", ["Flappi", "Nyx", "Rabe", "Orbis", "Falter"]),
  collection("Spuknacht", "B1", ["Spuk", "Lumen", "Grufti", "Irrlicht", "Hexi"]),
  collection("Inferno", "B2", ["Glut", "Docht", "Lava", "Kohli", "Phönix"]),
  collection("Verdant", "B3", ["Keimi", "Kaktus", "Rübi", "Eichi", "Blüte"]),
  collection("Frostborn", "B4", ["Frostzahn", "Flöckli", "Yeti", "Eisbert", "Nori"]),
  collection("Thunder", "B5", ["Zapp", "Akku", "Volt", "Sturm", "Lynx"]),
  collection("Myzel", "B6", ["Kappe", "Arden", "Lyra", "Silva", "Fang"]),
  collection("Aquaria", "B7", ["Tinti", "Tropfi", "Perli", "Krabbi", "Waldi"]),
  collection("Relikte", "B9", ["Mampf", "Talis", "Chrono", "Topfi", "Krone"]),
  collection("Crystal", "B10", ["Prisma", "Rubin", "Quarz", "Jade", "Druse"]),
];

// Prisma, Rubin und Jade tragen den bunten Opal, Quarz und Druse das helle Prisma.
const stars = new Map(sets.flatMap(set => set.avatars.map(({ id }) => {
  const sprite = set.title === "Crystal" ? (id === "B10b" || id === "B10d" ? "Crystal-I" : "Crystal-II") : set.title;
  return [id, sprite] as const;
})));
const ids = [...stars.keys()];
export const starSprites = new Set(stars.values());

export function starSprite(id: string) {
  return stars.get(id) ?? stars.get(ids[0])!;
}

export function avatarId(value: unknown): string {
  return typeof value === "string" && ids.includes(value) ? value : ids[0];
}

// Ohne Zurücklegen und unabhängig vom Zufallsgenerator für Karten und Bots.
export function tableAvatars(human: string, bots: number) {
  const available = ids.filter(id => id !== human);
  const picks = crypto.getRandomValues(new Uint32Array(bots));
  return [human, ...Array.from(picks, value => available.splice(value % available.length, 1)[0])];
}
