import { resolveTheme, type Palette } from "./palettes.js";

// A 9-slice border keeps corner art square even on a very wide button.
function frame(deck: string, values: Palette, bright: boolean) {
  const [ink,plate,edge,light,paper,detail,steps] = values;
  const canvas = document.createElement("canvas");
  canvas.width = 60;
  canvas.height = 32;
  const g = canvas.getContext("2d")!;
  function paint(x:number,y:number,color:string,w=1,h=1) {
    g.fillStyle = "#" + color;
    g.fillRect(x,y,w,h);
  }
  for(let y=0;y<32;y++) for(let x=0;x<60;x++) {
    const row = Math.min(y,31-y);
    const col = Math.min(x,59-x);
    const depth = Math.min(row, col-(steps[row] ?? 0));
    if(depth<0) continue;
    const top = y<16 && x<58;
    const dither = (x*7+y*13+x*y*3)%17;
    let color = bright ? light : plate;
    if(depth===0) color=ink;
    else if(depth===1) color=top ? (bright ? paper : light) : edge;
    else if(depth===2) color=top ? edge : ink;
    else if(depth===3) color=bright ? paper : ink;
    else if(row<6 && y>16) color=bright ? edge : ink;
    else if(row<6 || col<5) color=bright ? paper : edge;
    else if((col<11 || row<8) && dither<3) color=bright ? paper : ink;
    paint(x,y,color);
  }
  const glyphs: Record<string,string[]> = {
    classic:["00100","01110","11111","01110","00100"],
    aurora:["00100","10101","01110","11111","01110","10101","00100"],
    obsidian:["00100","01010","10001","10101","10001","01010","00100"],
    emerald:["00111","01111","11101","11010","10100","01000"],
    ancient:["11111","10001","10111","10100","11111"],
    sakura:["0110110","1111111","0111110","1110111","1111111","0011100","0011100"],
    firefly:["1000001","0100010","0001000","0011100","0001000","0100010","1000001"],
    coast:["1000001","1111111","0100010","1111111","0100010","0100010","0100010"],
    heimweg:["0001000","1000001","0011100","0111110","1111111","0001000","0011100"],
    sommerbrise:["0011100","0111110","1111111","0000000","1100011","0011100","0001000"]
  };
  const rows = glyphs[deck] ?? glyphs.classic;
  rows.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v==="0") return;
    const color=bright ? ink : (j===0 ? paper : detail);
    for(const x of [6+i,53-i]) paint(x,Math.floor((32-rows.length)/2)+j,color);
  }));
  return 'url("' + canvas.toDataURL() + '")';
}

const root=document.documentElement;
const cache=new Map<string,string[]>();
function applyTheme() {
  const id=root.dataset.deck ?? "";
  const {deck,values}=resolveTheme(id);
  const key=JSON.stringify([deck,values]);
  ["ui-ink","ui-plate","ui-edge","primary","ui-paper","accent"].forEach((name,i)=>{
    root.style.setProperty("--"+name,"#"+values[i]);
  });
  if(!cache.has(key)) cache.set(key,[frame(deck,values,false),frame(deck,values,true)]);
  const [normal,active]=cache.get(key)!;
  root.style.setProperty("--frame",normal);
  root.style.setProperty("--lit-frame",active);
}
applyTheme();
new MutationObserver(applyTheme).observe(root,{attributes:true,attributeFilter:["data-deck"]});

// Hand-drawn wordmark, with the original heading retained as its accessible name.
const alphabet:Record<string,number[]> = {
  S:[62,127,99,96,62,3,99,127,62], H:[99,99,99,127,127,99,99,99,99],
  I:[63,63,12,12,12,12,12,63,63], T:[255,255,24,24,24,24,24,24,24],
  E:[127,127,96,126,126,96,96,127,127], A:[28,62,119,99,99,127,127,99,99],
  D:[124,126,103,99,99,99,103,126,124]
};
const heading=document.querySelector<HTMLElement>("#home h1")!;
const word=heading.textContent!.trim();
let cursor=1;
const letters=[...word].map((letter,i)=>{
  const rows=alphabet[letter];
  const width=Math.max(...rows).toString(2).length;
  let path="";
  rows.forEach((row,y)=>{
    for(let x=0;x<width;x++) if(row & (1<<(width-x-1))) path+="M"+(cursor+x)+" "+(1+y)+"h1v1h-1z";
  });
  cursor+=width+(i===3?2:1);
  return '<path d="'+path+'" fill="url(#ink'+(i<4?0:1)+')"/>';
}).join("");
heading.setAttribute("aria-label",word);
heading.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+cursor+' 13" shape-rendering="crispEdges"><defs>'+
  ["var(--ui-paper)","var(--primary)"].map((color,i)=>'<linearGradient id="ink'+i+'" x2="0" y2="1"><stop stop-color="white"/><stop offset=".18" stop-color="'+color+'"/><stop offset=".63" stop-color="'+color+'"/><stop offset=".64" stop-color="'+(i?"var(--primary)":"var(--ui-paper)")+'"/><stop offset="1" stop-color="'+(i?"var(--ui-edge)":"var(--primary)")+'"/></linearGradient>').join("")+
  '<g id="word">'+letters+'</g></defs><use href="#word" y="2" stroke="var(--ui-ink)" stroke-width="1.8"/><use href="#word" y="1" stroke="var(--ui-edge)" stroke-width=".8"/><use href="#word"/></svg>';
