// Special poses are drawn on the source grid before scaling to the two UI sizes.
const sharp = require('sharp');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..', 'avatars');
const tau = 2 * Math.PI;
const ink = 0x150f2dff;
const yellow = 0xffe572ff;
const pixel = (x,y) => (24*y+x)*4;

function flower(out, f, second, petals) {
  // The face stays upright while the ring of six buds turns around it.
  const phase = f*tau/12;
  for (let k=0; k<6; k++) {
    const a = phase + k*tau/6;
    const x = Math.round(9+9*Math.cos(a)), y = Math.round(9+9*Math.sin(a));
    const colors = [0, ink, 0xff8198ff, 0xca396eff, 0xfffcdeff];
    ['001100','014221','122331','123331','013310','001100'].forEach((row,j)=>{
      for(let i=0;i<6;i++) if(+row[i]) out.writeUInt32BE(colors[row[i]],pixel(x+i,y+j));
    });
  }
  // Reuse the original face and expressive petal cycle, with buds behind it.
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const c=petals.readUInt32BE(((f*96+y*4+2)*96+x*4+2)*4);
    if(c&255) out.writeUInt32BE(c,pixel(x,y));
  }
  if(second) {
    for(let k=0;k<6;k++) {
      const a = -phase * .5 + k*tau/6;
      const x=Math.round(11.5+10*Math.cos(a)), y=Math.round(11.5+10*Math.sin(a));
      for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
        out.writeUInt32BE(u||v ? yellow : 0xffffffff,pixel(x+u,y+v));
      }
    }
  }
}

function snail(src, out, f, second) {
  // Carry the cap and stalk together. Extend every vacated column into
  // the following one, so the neck always touches the shell and foot.
  const wave=Math.sin(f*tau/16);
  const reach=wave < -.4 ? -1 : 0;
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const shell=x<14 || (y<11 && x<17);
    const foot=y>=18;
    const antenna=y>=8 && y<=10 && x>=17;
    const sx = foot ? Math.min(23,x+(x<9 && wave>.45 ? 1:0))
      : shell ? x : Math.min(23,x-reach);
    const sy = antenna ? y+((f===4||f===5) && x<20 || (f===6||f===7) && x>=20 ? 1:0)
      : shell && y<12 && wave>.45 ? Math.max(0,y-1) : y;
    let color=src.readUInt32BE(pixel(sx,sy));
    if(f===11 && sy>=14 && sy<=15 && (sx===17||sx===20))
      color=sy===15 ? ink : 0x65f2cdff;
    if(second && x>=6 && x<=8 && y>=5 && y<=7 && f>=5 && f<=9 && color!==ink)
      color=0xfff6acff;
    out.writeUInt32BE(color,pixel(x,y));
  }
}

function flame(src, out, f, second) {
  // Bend just the three tongues of fire. Their roots stay attached.
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const a=tau*f/16 + (x<8 ? 2 : x>16 ? 4 : 0);
    const sway=Math.round((10-Math.min(10,y))*.19*Math.sin(a+y*.42));
    const sx=Math.max(0,Math.min(23,x-sway));
    let color=src.readUInt32BE(pixel(sx,y));
    if(f===10 && y>=12 && y<=15 && (x>=7 && x<=10 || x>=13 && x<=16))
      color=y===14 ? ink : 0xffde51ff;
    if(second && color===0xffdc56ff && Math.sin(a+y*.65)>.35) color=0xfffcd5ff;
    out.writeUInt32BE(color,pixel(x,y));
  }
  for(const [x,offset] of [[1,0],[22,7]]) {
    const age=(f+offset)%16;
    if(age<10) out.writeUInt32BE(age<5?yellow:0xff702aff,pixel(x,10-age));
  }
}

async function frog(svg, f, size, second) {
  const leap=[0,0,0,0,1,4,6,3,0,0,0,0][f];
  const flick=[0,0,0,1,4,8,7,3,0,0,0,0][f];
  const look=[0,2,4,4,4,4,3,2,0,-2,-2,0][f];
  svg=svg.replace(/<circle cx="(40|88)" cy="46" r="8.5"\/>/g, (_,x)=>
    f===9 ? '<ellipse cx="'+x+'" cy="46" rx="9" ry="2"/>' :
    '<circle cx="'+(+x+look)+'" cy="46" r="8.5"/>')
    .replace('M62 88q9-7 21-4c0 12 5 18 17 18-12 22-38 13-38-14Z',
      `M62 88q9-7 21-4Q86 ${104-flick} ${100+2*flick} ${102-3*flick}C${99+2*flick} ${122-2*flick} 62 119 62 88Z`)
    .replace('M73 87q0 9 6 13',`M73 87q0 9 ${6+flick} ${13-flick/2}`)
    .replace('translate(0 0)',`translate(0 ${-leap})`);
  if(second && f>=1 && f<=5) {
    const x=120+Math.round(Math.sin(f)*4), y=42+6*f;
    svg=svg.replace('</svg>',`<g transform="translate(${x} ${y})"><ellipse cx="-4" cy="-5" rx="6" ry="4" fill="#bdfff9"/><circle r="4" fill="#24213b"/></g></svg>`);
  }
  return sharp(Buffer.from(svg)).resize(size,size).ensureAlpha().raw().toBuffer();
}

async function poses(name, size) {
  const [id,level]=name.split('-');
  const second=level==='2';
  const svg=readFileSync(join(root,name+'.svg'),'utf8');
  const frames=[];
  const count=id==='B6c'||id==='B2'?16:12;
  const src=await sharp(Buffer.from(svg)).resize(24,24).ensureAlpha().raw().toBuffer();
  const petals=id==='B3d' ? await sharp(join(root,'96','B3d.gif'),{animated:true}).ensureAlpha().raw().toBuffer() : null;
  for(let f=0;f<count;f++) {
    if(id==='A3') {
      frames.push(await frog(svg,f,size,second));
      continue;
    }
    const out=Buffer.alloc(24*24*4);
    if(petals) {
      flower(out,f,second,petals);
    } else if(id==='B6c') snail(src,out,f,second);
    else flame(src,out,f,second);
    frames.push(await sharp(out,{raw:{width:24,height:24,channels:4}}).resize(size,size,{kernel:'nearest'}).raw().toBuffer());
  }
  return { frames, delay:id==='A3'?170:id==='B6c'?130:id==='B3d'?120:100 };
}
module.exports={poses};
