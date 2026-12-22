import { box, disk, line } from "./pixels.js";

type Brush = CanvasRenderingContext2D;
const { sin, cos, abs, PI } = Math;

function tornado(g: Brush, cx: number, t: number) {
  const ash = ["#202235", "#424354", "#68697b", "#9d9faa", "#d4d7df", "#fffdf1"];
  // Bodenschatten und Trichter schwingen leicht gegeneinander.
  const sway = sin(t * PI * 6);
  cx += 9 * sway;
  const foot = cx - 14 + 10 * sin(t * 19);
  g.save();
  g.globalAlpha *= .36;
  for (let j = -10; j <= 10; j++) {
    const w = Math.round(44 * Math.sqrt(1 - (j / 11) ** 2));
    box(g, foot - w + 9, 137 + j, 2*w, 1, "#100d20");
  }
  g.restore();
  // Der Fuß schlängelt sich hinter dem breiten Trichter her.
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + t * 13;
    const x = foot + 24 * cos(a), y = 132 + sin(a) * 5;
    disk(g, x, y, 4 + i % 4, ash[0]);
    disk(g, x, y - 2, 3 + i % 4, ash[2 + i % 2]);
  }
  for (let band = 0; band < 8; band++) {
    const u = band / 7;
    const x = cx + 23 * u - 14 + 13 * sin(u * 6 + t * 19) * (1 - u);
    const y = 119 - band * 13 + 4 * sin(t * 16 + u * 4) * sin(PI*u);
    const r = 9 + 45 * u ** 1.65 + sin(PI*u) * (6 + 10 * sin(22*t - 4*u));
    for (let j = -r; j <= r; j++) {
      const v = j / r;
      const bx = x + j - (1 - v * v) * 2;
      const lip = y + 7 * (1 - v * v) - v * (6 + 4*sway) + 2*sin(v * 3 + t * 14);
      const shine = cos(v * 4 - t * 21 + band * 1.3);
      box(g, bx, lip - 6, 2, 25, ash[0]);
      box(g, bx, lip - 5, 2, 21, ash[1]);
      if (abs(v) > .94) continue;
      box(g, bx, lip - 4, 2, 18, ash[2]);
      box(g, bx, lip - 2, 2, 13 + 3 * shine, ash[v > .55 ? 2 : 3]);
      if (shine > -.3 || v < -.6) box(g, bx, lip + 4, 2, 4, ash[4]);
      if (shine > .67) box(g, bx, lip + 4, 2, 2, ash[5]);
    }
  }
  // Dunkle Öffnung mit hellem Saum.
  for (let j = -52; j <= 52; j++) {
    const h = Math.sqrt(1 - (j / 52) ** 2) * 10;
    const y = 28 - j * (.11 + .075*sway);
    box(g, cx + 9 + j, y - h - 2, 1, 2 * h + 4, ash[0]);
    box(g, cx + 9 + j, y - h, 1, 2 * h, ash[4]);
    if (h > 3) box(g, cx + 9 + j, y - h + 3, 1, 2 * h - 6, ash[1]);
  }
  for (let i = 0; i < 22; i++) {
    const a = t * 16 + i * 2.4;
    const rise = (i / 22 + t * .65) % 1;
    const x = cx + (32 + 38 * rise) * cos(a);
    const y = 136 - rise * 116 + 9 * sin(a);
    const dy = 4 * sin(a + i);
    line(g, x - 5, y - dy, x + 5, y + dy, 3, "#153727");
    disk(g, x, y, 4, "#153727");
    disk(g, x, y, 3, i % 3 ? "#78d523" : "#1bb850");
    line(g, x - 3, y - dy * .6, x + 3, y + dy * .6, 2, "#e1ff66");
  }
}

function blizzard(g: Brush, cx: number, t: number) {
  // Gegeneinander versetzte, aufgerollte Windböen.
  const ice = ["#152f68", "#1964ad", "#31aeed", "#99efff", "#fffef8"];
  for (let i = 0; i < 6; i++) {
    const x = cx + 23 + sin(t * 14 + i * 3) * 20;
    const y = 43 + i * 15 + 4 * cos(t * 17 + i);
    const side = i < 3 ? 1 : -1;
    for (let layer = 0; layer < ice.length; layer++) {
      for (let j = -92; j < 66; j += 2) {
        const a = j * .095, r = 16 - j * .205;
        const dx = j < 0 ? j : sin(a) * r;
        const dy = j < 0 ? 8 * sin(j * .066) : side * (cos(a) * r - 16);
        const w = (12 - layer * 2.5) * (1 - abs(j) / 115);
        box(g, x + dx - w, y + dy - w - layer, w * 2 + 1, w * 2 + 1, ice[layer]);
      }
    }
  }
  for (let i = 0; i < 64; i++) {
    const x = cx + ((i * 43 + t * 160) % 142) - 71;
    const y = 23 + (i * 73 % 115) + 10 * sin(i + t * 16);
    if (i % 8) {
      box(g, x, y, 3 + i % 9, 2, i % 3 ? ice[4] : ice[3]);
      continue;
    }
    for (const w of [5, 2]) {
      for (let ray = 0; ray < 6; ray++) {
        const a = ray * PI / 3 + t * 4 + i;
        const dx = cos(a), dy = sin(a);
        const color = w === 5 ? ice[0] : ice[4];
        line(g, x, y, x + dx * 10, y + dy * 10, w, color);
        for (const s of [-3, 3]) line(g, x + dx * 5, y + dy * 5,
          x + dx * 8 + dy * s, y + dy * 8 - dx * s, w, color);
      }
    }
  }
}

export function wind(g: Brush, element: string, t: number, origin: number) {
  const edge = t < .5 ? 80 + origin : g.canvas.width - origin - 80;
  const x = 80 + (t - .5) * 2 * (edge + 75);
  if (element === "Verdant") tornado(g, x, t);
  else blizzard(g, x, t);
}
