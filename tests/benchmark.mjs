import { newGame, openPile, placeOpen, play } from "../dist/src/game.js";
import { chooseMove, chooseOpen } from "../dist/src/bot.js";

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
    placeOpen(initial, initial.players.map(p => chooseOpen(p.hand, "normal")));
    openPile(initial);
    for (const swap of [false, true]) {
      const g = structuredClone(initial);
      const hardSeat = swap ? 0 : 1;
      Math.random = rng(seed + i);
      for (let k = 0; k < 500 && g.loser === undefined; k++) {
        play(g, chooseMove(g, g.turn === hardSeat ? "schwer" : "normal"));
        while (g.pendingDraw) play(g, "draw");
      }
      result[g.loser === undefined ? "limit" : g.loser === hardSeat ? "normal" : "schwer"]++;
    }
  }
} finally {
  Math.random = oldRandom;
}
console.log(result);
