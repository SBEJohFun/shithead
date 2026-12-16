import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { newGame, openPile, placeOpen, play } from "../dist/src/game.js";
import * as bot from "../dist/src/bot.js";
import { weights } from "../dist/src/strategy.js";

// node tests/benchmark.mjs 500 317 2 normal [tune]
// Alternativ als Gegner den Pfad zur kompilierten bot.js eines alten Builds angeben.
const deals = Number(process.argv[2] ?? 500);
const seed = Number(process.argv[3] ?? 317);
const count = Number(process.argv[4] ?? 2);
const opponent = process.argv[5] ?? "normal";
const tune = process.argv[6] === "tune";
if (![2, 3, 4].includes(count) || !Number.isInteger(deals) || deals < 1) throw Error("Ungültige Parameter");
const level = ["einfach", "normal", "schwer"].includes(opponent) ? opponent : "schwer";
const other = opponent === level ? bot : await import(pathToFileURL(resolve(opponent)).href);
const variants = tune ? [{}, { pressure: 1.4, pickup: 0.8 }, { reserve: 1.3, transition: 1.5 },
  { reserve: 0.8, pressure: 1.2, pickup: 1.2 }] : [{}];

function rng(start) {
  let s = start;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

function run(index, workers, params) {
  Object.assign(weights, params);
  const stats = { first: 0, last: 0, limit: 0, activeLimit: 0, games: 0, maxMs: 0 };
  for (let i = index; i < deals; i += workers) {
    for (let seat = 0; seat < count; seat++) {
      Math.random = rng(seed + i * 7919);
      const g = newGame(count - 1);
      placeOpen(g, g.players.map((p, j) => j === seat ?
        bot.chooseOpen(p.hand, "schwer") : other.chooseOpen(p.hand, level)));
      openPile(g);
      for (let k = 0; k < 500 && g.loser === undefined; k++) {
        const mine = g.turn === seat;
        const start = performance.now();
        const move = mine ? bot.chooseMove(g, "schwer") : other.chooseMove(g, level);
        if (mine) stats.maxMs = Math.max(stats.maxMs, performance.now() - start);
        play(g, move);
        while (g.pendingDraw) play(g, "draw");
      }
      stats.games++;
      if (g.finished[0] === seat) stats.first++;
      if (g.loser === undefined) {
        stats.limit++;
        if (!g.finished.includes(seat)) stats.activeLimit++;
      }
      else if (g.loser === seat) stats.last++;
    }
  }
  return stats;
}

if (!isMainThread) {
  const { index, workers, params } = workerData;
  parentPort.postMessage(run(index, workers, params));
} else {
  const workers = Math.min(6, deals);
  let best = -Infinity;
  let choice;
  for (const variant of variants) {
    const params = { ...weights, ...variant };
    const results = await Promise.all(Array.from({ length: workers }, (_, index) =>
      new Promise((ok, fail) => {
        const worker = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { index, workers, params } });
        worker.once("message", ok);
        worker.once("error", fail);
      })));
    const totals = results.reduce((a, b) => ({
      first: a.first + b.first, last: a.last + b.last, games: a.games + b.games,
      limit: a.limit + b.limit, activeLimit: a.activeLimit + b.activeLimit, maxMs: Math.max(a.maxMs, b.maxMs),
    }));
    console.log(JSON.stringify({ seed, count, opponent, params, ...totals }));
    const score = totals.first - totals.last - totals.limit;
    if (score > best) { best = score; choice = params; }
  }
  if (tune) console.log("Beste Gewichte für diesen Trainingslauf", choice);
}
