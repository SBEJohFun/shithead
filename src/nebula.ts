import { box, disk } from "./pixels.js";

const { sin, cos, PI, min, round } = Math;
type Brush = CanvasRenderingContext2D;

function singularity(g: Brush, t: number, size: number) {
  // Hintere Hälfte der geneigten Scheibe, Ereignishorizont, vordere Hälfte.
  for (const front of [false, true]) {
    if (front) {
      for (const [r, color] of [[36,"#482097"],[32,"#b155ff"],[29,"#ff9bde"],
        [27,"#fff4fc"],[25,"#2b1052"],[23,"#09061b"]] as const) disk(g,80,80,r*size,color);
    }
    const colors = ["#46158e","#8432ed","#dc5df9","#ffbadf","#fffceb","#ba53f9"];
    colors.forEach((color, band) => {
      for (let j = 0; j <= 96; j++) {
        const a = (front ? 1 : -1) * PI * j / 96;
        const r = (71 - band*6 + sin(a*3 - t*18 + band)*3) * size;
        const x = cos(a)*r;
        box(g,78+x,77+sin(a)*r*.27-x*.32,4,band < 3 ? 6 : 3,color);
      }
    });
  }
}

const ghost = [
  "   aaa   ","  abbba  "," abcccba ","abcccccca","abcacacba",
  "abcacacba","abcccccca","abccaccba"," abbbbbba","  abbbba ","   abba  ","    aa   ",
];
const cap = [
  "     aaaaa     ","   aabbccbaa   ","  abbddeccbaa  "," abcddeccccbba ",
  " abccccccddcba ","abcdcccccddccba","acdeccddccccbba","abbbbccccbbbbaa",
  "aaeeeeeeeeeeeaa","  aaaeeeeaaa   ","     aeea      ","     adea      ",
  "     adea      ","    addeea     ","    aaaaaa     ",
];

function sprite(g: Brush, rows: string[], colors: string[], x: number, y: number, s: number, phase = 0) {
  rows.forEach((row, i) => {
    const drift = rows === ghost ? Math.max(0, i-6)*sin(phase+i*.3)*s*.45 : 0;
    for (let j = 0; j < row.length; j++) {
      if (row[j] !== " ") box(g,x+(j-row.length/2)*s+drift,y+(i-rows.length/2)*s,s,s,colors[row.charCodeAt(j)-97]);
    }
  });
}

export function nebula(g: Brush, element: string, t: number) {
  const size = min(1,.15+t*4,(1-t)*2.8);
  const reach = 1-(1-t)**5;
  const hole = element === "Void", spores = element === "Myzel";
  for (let i=0; i<52; i++) {
    const a = i*2.4 + (hole ? t*4 : t*.6);
    const r = hole ? 74*((1-t+i*.037)%1)**.45 : (40+i%8*4)*reach;
    const x = 80 + cos(a)*r, y = 80 + sin(a)*r;
    const w = 2 + i%3;
    if (spores) {
      disk(g,x,y,w+1,"#5a173d");
      disk(g,x,y,w,i%2 ? "#ffac40" : "#c8ff6a");
      box(g,x-1,y-2,2,2,"#ffffd3");
    } else {
      const l = i%4 ? 1 : 5;
      box(g,x-1,y-l,2,l*2,"#fdf9ff");
      box(g,x-l,y-1,l*2,2,hole ? "#fa94ff" : "#59ffdc");
    }
  }
  if (hole) return singularity(g,t,size);
  if (spores) {
    for (const side of [-1,1,0]) {
      const s = round(size*(side ? 3 : 5));
      const colors = side ? ["#362047","#09658a","#18ccb1","#fffaca","#8fffbd"]
                          : ["#431432","#c12a41","#ff6036","#fffbd5","#ffca6c"];
      sprite(g,cap,colors,80+side*47*reach,110-s*7+sin(t*12+side)*4,s);
    }
  } else {
    for (let i=0; i<6; i++) {
      const a = i*PI*.4+t*5;
      const r = i===5 ? 0 : 52*reach;
      sprite(g,ghost,["#321451","#27d5c8","#ccfff2"],80+cos(a)*r,
        87+sin(a)*r*.82-28*t,round(size*(i===5 ? 5 : 3)),a+t*12);
    }
  }
}
