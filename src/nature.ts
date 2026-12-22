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
  // Beim Aufprall schießen die Gischtfächer auseinander.
  const reach = 1 - (1-p)**3;
  const power = min(1,p*8,(1-p)*3);
  for (const [layer,color] of [deep,blue,surf,mist,white].entries()) {
    for (let i = 0; i < 13; i++) {
      const dx = (i-6) * 11 * reach;
      const rise = (38 + i*23%46) * 4*p*(1-p);
      for (let j = 0; j <= 24; j++) {
        const u = j/24;
        if (layer >= 3 && u < .8 && i%3) continue;
        const px = 80 + dx*u + 3*sin(u*6+i);
        const py = 102 - rise*u + sin(u*5 + i)*4;
        const r = (12 - u*8 - layer * (2-u*1.35)) * power;
        disk(g,px,py-layer,r,color);
      }
      if (layer === 4) {
        disk(g,80+dx,90-rise,3*power,white);
        disk(g,85+dx,84-rise,2*power,mist);
      }
    }
  }
}
