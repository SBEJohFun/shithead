import { box, disk, line } from "./pixels.js";

const [ink, deep, blue, surf, mist, white] =
  ["#0b2056", "#1645a1", "#027fd4", "#12cbe7", "#90f9ff", "#fffef3"];

export function tsunami(g: CanvasRenderingContext2D, t: number, origin: number) {
  const { min, max, sin, round } = Math;
  const travel = min(1, t / .5);
  const crush = min(1, max(0, (t - .36) / .24));
  const size = min(1, t * 7, (1 - t) * 3);
  const x = -98 - origin + (100 + origin) * travel + 42 * max(0, t - .5);
  const h = size * (1 - .86 * crush);
  const y = (v: number) => 107 - (107 - v) * h;

  // Die Kontur der Welle biegt sich unter der Schaumkrone nach innen.
  // Zeilenweise füllen, damit auch die hohle Brandung harte Pixelkanten hat.
  function shape(color: string, ...points: number[]) {
    for (let row = round(y(12)); row < y(122); row++) {
      const cuts: number[] = [];
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        const a = y(points[i+1]), b = y(points[j+1]);
        if ((row < a) !== (row < b))
          cuts.push(round(x + points[i] + (row-a) * (points[j]-points[i]) / (b-a)));
      }
      cuts.sort((a,b) => a-b);
      for (let i = 1; i < cuts.length; i += 2)
        box(g, cuts[i-1], row, cuts[i]-cuts[i-1], 1, color);
    }
  }

  if (t < .83) {
    const tail = -origin - 32;
    shape(ink, tail,90, -28,87, 2,73, 24,47, 42,31, 65,22, 86,24, 99,35, 104,51, 96,66, 88,57, 78,53, 65,58, 60,69, 65,82, 77,92, 113,107, 101,116, tail,119);
    shape(deep, tail,93, -25,90, 8,72, 32,45, 54,31, 84,27, 98,42, 94,55, 80,49, 64,54, 56,70, 63,85, 78,96, 106,107, 91,113, tail,115);
    shape(blue, tail,100, -15,89, 15,70, 36,44, 58,30, 89,30, 99,48, 77,45, 60,53, 49,77, 51,88, 59,99, 46,92, 36,76, 35,93, 42,106, 23,96, 10,82, tail,110);
    shape(surf, -8,87, 17,67, 39,42, 63,29, 90,31, 100,48, 81,40, 61,43, 44,58, 36,72, 38,58, 21,79, 24,70);
    shape(mist, 33,52, 48,35, 68,25, 87,30, 100,48, 78,36, 61,38, 48,46, 55,37);
    // Schaum rollt über die Lippe, dann in die Ablage hinein.
    for (let j = 0; j < 20; j++) {
      const a = j * .143 - 1.14;
      const cx = x + 67 + 29 * sin(a);
      const cy = y(52 - 26 * Math.cos(a)) + sin(j * 3 + t * 28) * 2;
      const r = (5 + j % 4) * size;
      disk(g, cx, cy, r+1, blue);
      disk(g, cx, cy-2, r, mist);
      disk(g, cx, cy-4, r*.75, white);
      if (j % 2) disk(g, cx+5, cy-12-j%6, 2*size, white);
    }
    for (let j = 0; j < 12; j++) {
      const u = (j * .37 + t * 2) % 1;
      const px = x + 3 + u * 61;
      const py = y(94 - u * 49 + j % 4 * 6);
      line(g, px, py, px+6, py-4*h, 2, j%3 ? surf : mist);
    }
  }

  if (t < .4) return;
  const p = (t - .4) / .6;
  // Zwei konzentrische Wellen mit einer rollenden, aufbrechenden Schaumkante.
  for (const delay of [0, .24]) {
    const age = (p - delay) / (1 - delay);
    if (age <= 0) continue;
    const r = (delay ? 52 : 78) * (1 - (1 - age)**2);
    const height = (delay ? 10 : 24) * sin(Math.PI * age);
    for (let i = 0; i < 180; i++) {
      const a = i * Math.PI / 90;
      const crest = sin(7*a - p*12) * 2 + sin(13*a + p*18);
      const px = 80 + Math.cos(a) * r;
      const py = 86 + sin(a) * r * .62;
      const top = py - height - crest;
      if (age > .76 && crest < (age-.76)*16 - 2) continue;
      box(g, px-2, top, 4, py-top+5, deep);
      box(g, px-2, top, 4, py-top+2, blue);
      box(g, px-2, top, 4, height*.58+3, surf);
      disk(g, px, top, 3 + crest*.45, mist);
      box(g, px-2, top-2, 4, 3, white);
      if (!delay && i%9 === 0) disk(g, px, top-6-height*(.2+.22*sin(i)), 2, white);
    }
  }
}
