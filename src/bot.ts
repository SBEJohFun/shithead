import { legalIndices, type Game, type Move } from "./game.js";

// Gemeinsame Basisstrategie, bis die weiteren Stufen abgestimmt sind.
export function chooseMove(game: Game): Move {
  const options = legalIndices(game);
  return options.length ? options[Math.floor(Math.random() * options.length)] : "take";
}
