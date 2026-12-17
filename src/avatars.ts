// Nur diese öffentlichen Kennungen werden im Raum ausgetauscht.
export const sets = [
  { title: "Waldclub", prefix: "A", names: ["Fiete", "Luma", "Quak", "Bruno", "Fina", "Momo", "Bosse", "Frost", "Piko", "Flint"] },
  { title: "Pixel-Arkade", prefix: "B", names: ["Spuk", "Glut", "Keimi", "Frostzahn", "Zapp", "Kappe", "Tinti", "Flappi", "Mampf", "Prisma"] },
];

const ids = sets.flatMap(set => set.names.map((_, i) => set.prefix + (i + 1)));

export function avatarId(value: unknown): string {
  return typeof value === "string" && ids.includes(value) ? value : ids[0];
}

// Ohne Zurücklegen und unabhängig vom Zufallsgenerator für Karten und Bots.
export function tableAvatars(human: string, bots: number) {
  const available = ids.filter(id => id !== human);
  const picks = crypto.getRandomValues(new Uint32Array(bots));
  return [human, ...Array.from(picks, value => available.splice(value % available.length, 1)[0])];
}
