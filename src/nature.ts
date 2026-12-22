import { box, disk, line } from "./pixels.js";

const { sin, cos, min, max, round, PI } = Math;

export function nature(g: CanvasRenderingContext2D, element: string, t: number) {
  const size = min(1, .2 + t * 4, (1 - t) * 2.5);
  if (element === "Verdant") {
    // Spiralbänder mit dunkler Rückseite und heller Vorderkante.
    const wind = ["#093b43", "#0b8665", "#45d583", "#bfff83", "#fbffda"];
    for (let band = 0; band < 5; band++) {
      const r = (14 + band * 11) * size;
      const x = 80 + sin(16 * t + band) * 9;
      const y = 93 - band * 17 * size - t * 15 + size * 23;
      for (let layer = 0; layer < 5; layer++) {
        for (let i = 0; i <= 80; i++) {
          const a = i * PI / 40 - PI;
          const h = (9 - layer * 2) * size * (1 + .26 * sin(2 * a - t * 28 + band));
          const sy = y + r * sin(a) * .22 - a * 2.8;
          if ((a < 0 && layer > 1) || (layer === 4 && cos(a - t * 19 + band) < .3)) continue;
          box(g, x + r * cos(a) - 2, sy - h - layer, 5, max(2, 2 * h), wind[layer]);
        }
      }
    }
    for (let i = 0; i < 19; i++) {
      const u = (i / 19 + t * .8) % 1;
      const a = i * 2.4 + t * 16;
      const x = 80 + (24 + u * 45) * cos(a) * size;
      const y = 80 + ((.5 - u) * 119 + 11 * sin(a)) * size;
      const dy = 4 * sin(a + i);
      line(g, x - 4, y - dy, x + 4, y + dy, 3, wind[0]);
      disk(g, x, y, 4, wind[0]);
      disk(g, x, y, 3, i % 2 ? "#96df31" : "#ffd744");
      line(g, x - 2, y - dy / 2, x + 2, y + dy / 2, 1, wind[4]);
    }
    return;
  }

  if (element === "Frostborn") {
    // Gestaffelte Einschläge. Jede Spitze zerspringt bei Bodenkontakt.
    for (let i = 0; i < 13; i++) {
      const age = (t - (i * 2 % 13) * .038) / .32;
      if (age < 0 || age > 1.8) continue;
      const x = 30 + (i * 7 % 13) * 8;
      const y = 85 + (i * 17 % 43);
      const h = i === 12 ? 65 : 39 + i % 4 * 6;
      if (age < 1) {
        const tip = y * age ** 1.4;
        for (let j = 0; j < h; j += 2) {
          const w = round(min(j * .21, h - j) + 1);
          const cx = x + (y - tip + j) * .21;
          box(g, cx - w - 2, tip - j, 2 * w + 4, 2, "#1c2a70");
          box(g, cx - w, tip - j, w, 2, "#72eafa");
          box(g, cx, tip - j, w, 2, "#4087e4");
          if (w >= 3) box(g, cx - w + 1, tip - j, 2, 2, "#ffffff");
        }
      } else {
        const p = age - 1;
        for (let j = -2; j <= 2; j++) {
          const dx = j * 15, dy = -51 + Math.abs(j) * 13 + p * 49;
          const sx = x + dx * p, sy = y + dy * p;
          line(g, sx, sy, sx + dx * .25, sy + dy * .25, 5 - p * 5, "#3a93ef");
          line(g, sx, sy, sx + dx * .2, sy + dy * .2, 3 - p * 3, "#e1ffff");
        }
      }
    }
    return;
  }

  // Wasserfontäne mit nach innen brechenden Schaumkronen.
  const sea = ["#092561", "#155dc9", "#0bb5ef", "#67fff4", "#fcfffa"];
  for (const dir of [-1, 1]) {
    const crest = min(1, t * 3.2);
    for (let layer = 0; layer < 5; layer++) {
      for (let j = 0; j <= 42; j++) {
        const u = j / 42 * crest;
        const x = 80 + dir * (46 * sin(u * 3.21) + u * 19 - layer) * size;
        const y = 106 - (42 * (1 - cos(u * 4.1))) * size + 8 * sin(8 * t + dir);
        const r = (19 - u * 8 - layer * 3 + sin(u * 19 - t * 11) * 2) * size;
        if (layer === 4 && u < .6) continue;
        disk(g, x, y + layer, max(1, r), sea[layer]);
      }
    }
    for (let j = 0; j < 20; j++) {
      const x = 80 + dir * (2 + j * j * .056) * size;
      const y = 110 - j * size * (2.5 + .5 * sin(13 * t + dir));
      const r = (14 - j * .5) * size;
      disk(g, x, y, r, sea[2]);
      disk(g, x, y - 2, r * .8, sea[3]);
      if (j > 14) disk(g, x, y - 3, r * .55, sea[4]);
    }
    for (let i = 0; i < 17; i++) {
      const p = (t * 1.35 + i / 17) % 1;
      const x = 80 + dir * (9 + i * 19 % 62) * size;
      const y = 105 - 4 * p * (1 - p) * (57 + i * 13 % 45) * size;
      const r = (3 + i % 4) * size;
      disk(g, x, y, r, sea[1]);
      disk(g, x, y - 1, r * .8, sea[3]);
      disk(g, x - 1, y - 2, r * .45, sea[4]);
    }
  }
}
