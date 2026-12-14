import { newGame, play } from "../dist/src/game.js";
import { chooseMove } from "../dist/src/bot.js";

// Gleiche Austeilung zweimal mit vertauschten Sitzen. Beide starten gleich oft.
const pairs = Number(process.argv[2] ?? 500);
const seed = Number(process.argv[3] ?? 317);
const result = { schwer: 0, normal: 0, limit: 0 };
function rng(start) {
  let s = start;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}
const oldRandom = Math.random;
try {
  const shuffle = rng(seed);
  for (let i = 0; i < pairs; i++) {
    Math.random = shuffle;
    const initial = newGame();
    for (const swap of [false, true]) {
      const g = structuredClone(initial);
      if (swap) {
        [g.bot, g.human] = [g.human, g.bot];
        g.turn = "bot";
      }
      Math.random = rng(seed + i);
      for (let k = 0; k < 500 && !g.winner; k++) {
        const move = g.turn === "bot" ? chooseMove(g, "schwer") :
          chooseMove({ ...g, turn: "bot", human: g.bot, bot: g.human }, "normal");
        play(g, move);
      }
      result[g.winner === "bot" ? "schwer" : g.winner ? "normal" : "limit"]++;
    }
  }
} finally {
  Math.random = oldRandom;
}
console.log(result);
