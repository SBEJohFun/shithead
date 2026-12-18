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
  collection("Thunder", "B5", ["Zapp", "Akku", "Volt", "Sturm", "Pol"]),
  collection("Myzel", "B6", ["Kappe", "Arden", "Lyra", "Silva", "Fang"]),
  collection("Aquaria", "B7", ["Tinti", "Tropfi", "Perli", "Krabbi", "Waldi"]),
  collection("Relikte", "B9", ["Mampf", "Talis", "Chrono", "Topfi", "Krone"]),
  collection("Crystal", "B10", ["Prisma", "Rubin", "Quarz", "Jade", "Druse"]),
];

const ids = sets.flatMap(set => set.avatars.map(avatar => avatar.id));

export function avatarId(value: unknown): string {
  return typeof value === "string" && ids.includes(value) ? value : ids[0];
}

// Ohne Zurücklegen und unabhängig vom Zufallsgenerator für Karten und Bots.
export function tableAvatars(human: string, bots: number) {
  const available = ids.filter(id => id !== human);
  const picks = crypto.getRandomValues(new Uint32Array(bots));
  return [human, ...Array.from(picks, value => available.splice(value % available.length, 1)[0])];
}
