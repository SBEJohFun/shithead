const suits = [
  { id: "S", name: "Pik", symbol: "♠︎", red: false },
  { id: "H", name: "Herz", symbol: "♥︎", red: true },
  { id: "D", name: "Karo", symbol: "♦︎", red: true },
  { id: "C", name: "Kreuz", symbol: "♣︎", red: false },
] as const;

export const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
const rankNames: Partial<Record<typeof ranks[number], string>> = {
  J: "Bube",
  Q: "Dame",
  K: "König",
  A: "Ass",
};

export type Card = Readonly<{
  id: string;
  rank: typeof ranks[number];
  suit: typeof suits[number];
  label: string;
}>;

export const deck: readonly Card[] = suits.flatMap(suit =>
  ranks.map(rank => ({
    id: rank + suit.id,
    rank,
    suit,
    label: suit.name + " " + (rankNames[rank] ?? rank),
  })),
);

export function renderCardFace(face: HTMLElement, card: Card) {
  face.dataset.rank = card.rank;
  face.dataset.suit = card.suit.symbol;
  face.classList.toggle("red", card.suit.red);
  face.textContent = card.suit.symbol;

  if (face.getAttribute("role") === "img") {
    face.setAttribute("aria-label", card.label);
  }
}
