// Inferno and Verdant keyframes. All coordinates refer to the 24 x 24 sprite.
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "avatars");
const ink = 0x150f2dff, ivory = 0xfffad9ff, rose = 0xff8198ff, gold = 0xffdc56ff;
const orange = 0xff9126ff, red = 0xec4326ff, white = 0xffffffff;
const colors = { k: ink, w: ivory, y: gold, o: orange, r: red, p: rose,
  h: 0xfff284ff, b: 0xb52d29ff, g: 0x30b965ff, l: 0x96df39ff, d: 0x167456ff,
  t: 0xa65c31ff, s: 0x764130ff, c: 0xde7542ff, a: 0xf5ac51ff };
const at = (x,y) => y*24+x;
const round = Math.round;
const wave = f => Math.sin(f*Math.PI/10);
const grid = () => Array(576).fill(0);

function stamp(frame,x,y,rows,flip=false) {
  rows.split('/').forEach((row,j)=>[...row].forEach((v,i)=>{
    const u = flip ? 23-x-i : x+i;
    if(v!=='.' && u>=0 && u<24 && y+j>=0 && y+j<24)
      frame[at(u,y+j)] = colors[v];
  }));
}

function expression(a,f,left,right,y,h,skin,smile=true) {
  const look = f>=3 && f<=6 ? 1 : f>=14 && f<=16 ? -1 : 0;
  for(const x of [left,right]) {
    for(let i=0;i<2;i++) for(let j=0;j<h;j++) a[at(x+i,y+j)]=skin;
    if(f===9 || (f>=14 && f<=16 && x===left)){
      a[at(x,y+1)]=a[at(x+1,y+1)]=a[at(x===left?x-1:x+2,y)]=ink;
    }else{
      for(let j=0;j<h;j++) for(let i=0;i<2;i++) a[at(x+look+i,y+j)]=ink;
      if(h===3)a[at(x+look,y)]=ivory;
    }
  }
  if(smile && f>=5 && f<=8) stamp(a,10,y+h,'kkkkk/.kpk./.kkk.');
  else if(smile && f>=14 && f<=16) stamp(a,13,y+h-1,'k/k');
}

// Animate the flame above the anchored wick. The roots never change columns.
function flicker(a,x,y,f,large){
  const shape=large?['.kkk.','koywk','koyywk','.koyyk','..koyk','..kyk','..kok','..k.']
    : ['.kkk.','koyyk','koywk','.kyk.','..k..'];
  shape.forEach((row,i)=>{
    const shift=round(.17*i*wave(2*f-i));
    stamp(a,x-2+shift,y-i,row);
  });
  a[at(x,y)]=a[at(x,y-1)]=ivory;
  if(wave(3*f)>0)a[at(x,y-2)]=white;
}

function candle(base,level,f) {
  const a=base.slice();
  a.fill(0,0,24*8);
  expression(a,f,8,14,14,3,ivory,false);
  if(f>=5&&f<=8)stamp(a,11,17,'kkk/kpk/kkk');
  flicker(a,12,7,f,true);
  for(const mirror of [false,true]){
    // Wax flows all the way from each saucer into the body.
    if(level===1)stamp(a,1,11,'.kk/kwwk/kwwk/kywwkk/.kywwwk/..kyww/..kkky',mirror);
    if(level>=2) {
      const high=level===3;
      stamp(a,0,high?9:11,high
        ? 'kkkkkk/kyhhyk/.kywk./.kywk./.kywkk/.kywwkk/..kywww/...kyww/....kkk'
        : '.kkkkk/.kywwk/..kywk/..kywkk/...kyww/....kyw/.....kk',mirror);
      if(high)stamp(a,0,10,'oyhhyo/..oy../..oy../..oy..',mirror);
      flicker(a,mirror?20:3,high?8:10,mirror?f+7:f+2,false);
    }
    const age=(f+(mirror?8:0))%20;
    if(age<5)a[at(mirror?17:7,5-age)]=age<2?gold:orange;
  }
  return a;
}

// The cone widens as it grows. Magma runs down the sides of the mountain,
// leaving a clear window for the face. Finish with a shower of glowing rocks.
function volcano(level,f) {
  const a=grid(), top=9-level, rim=3+Math.floor(level/2);
  for(let y=top;y<=20;y++){
    const t=(y-top)/(20-top);
    const width=round(rim+(10-rim)*t**1.25);
    for(let x=12-width;x<=12+width;x++){
      const side=x-(12-width);
      a[at(x,y)] = !side||side===width*2 ? ink : side===1 ? orange :
        side<width*.48 ? red : side>width*1.6 ? 0x832043ff : 0xd54332ff;
    }
    if(y>=top+2){
      const offset=round(wave(y*3)*.65);
      for(const d of [-1,1]){
        const v=12+d*(width-1-Math.max(0,offset));
        if(y<=top+3 || (level && y<top+6+level*2)) {
          a[at(v,y)]=orange;
          if((f-y+20)%5<2)a[at(v,y)]=gold;
        }
      }
    }
  }
  stamp(a,1,20,'kbrroooooooooooooorrbk/kkkkkkkkkkkkkkkkkkkkkk');
  stamp(a,8,10,'..ooyyo../.oooyo./..oyo../...o...',false);
  for(let x=12-rim;x<=12+rim;x++){
    a[at(x,top-1)]=ink;
    a[at(x,top)]=gold;
    a[at(x,top+1)]=orange;
  }
  // Heat builds up before the burst.
  const burst=Math.sin(Math.PI*Math.min(f,11)/11);
  const height=1+round((1+level)*burst);
  for(let j=0;j<height;j++) {
    const x=12+round(j*.24*wave(3*f+j));
    stamp(a,x-1,top-1-j, j+1===height ? '.o.' : 'oyo');
  }
  if(level>0)for(let k=0;k<level*2;k++){
    const t=((f+k*3)%20)/20;
    const x=12+round((k%2?1:-1)*t*10),y=top-1-round((top-2)*Math.sin(Math.PI*t));
    if(y>0 && t<.95)stamp(a,x,y,t<.5?'y/o':'r');
  }
  if(level>=2)for(const m of [true,false]){
    stamp(a,0,18,level===3?'..kkk./.korkk/krbbbrk/kkkkkkk':'...kk/.krrk/kbbrrk/kkkkkk',m);
    if(level===3)stamp(a,0,13-round(2*wave(f*2)),'.o/.yo/oyo',m);
  }
  stamp(a,7,17,'pp.......pp');
  stamp(a,11,18,'kkk/kpk');
  expression(a,f,8,14,15,3,0xd54332ff,false);
  if(f>=5&&f<=8)stamp(a,11,18,'kkk/kpk/kkk');
  return a;
}

function blaze(base,f) {
  const a=base.slice();
  // Only tips sway. The eyes close while their sloping brows remain visible.
  for(let y=0;y<10;y++){
    const dx=round((10-y)*.15*wave(f-y));
    for(let x=2;x<22;x++)a[at(x,y)]=base[at(x-dx,y)];
  }
  if(f===11||f===12)for(const m of [false,true]){
    for(let y=12;y<=15;y++)for(let x=7;x<=10;x++)a[at(m?23-x:x,y)]=0xffde51ff;
    stamp(a,7,13,'k.../.kkk',m);
  }
  for(const i of [at(3,1),at(3,2),at(20,22),at(20,23)])a[i]=0;
  for(const [x,age] of [[2,f],[21,(f+9)%20]])if(age<6)a[at(x,5-age)]=age<3?gold:red;
  return a;
}

function coal(base,f){
  const a=base.map(c=>c===0xb49afdff?0:c);
  for(const x of [7,13]){
    if(f===10)stamp(a,x,12,'kk/ww/kk');
    else if(f>=3 && f<=6)stamp(a,x,12,'kw/kw/kw');
  }
  // The body sits still while the claws tense and sparks race down the fuse.
  for(const m of [true,false]){
    if(wave(2*f)>.2) stamp(a,1,11,'ykko/oyky/rhko',m);
    const age=(f+(m?8:0))%20;
    if(age<8)a[at(m?20:3,8-age)]=age<3?gold:0xb49afdff;
  }
  if(f%5<2)stamp(a,14,3,'.y./ywy/.y.');
  return a;
}

function radish(base,level,f){
  const a=grid(), depth=level?0:3, y=level?12:17;
  for(let j=0;j<24;j++)for(let x=0;x<24;x++) {
    // At level zero only the eyes peek over the same soil line as level one.
    if(!level && (j>=19 || (j>=16 && (x<5||x>18)))) {
      a[at(x,j)] = base[at(x,j)];
      continue;
    }
    const sway=round(Math.max(0,y-5-j)*.16*wave(f*2));
    const u=x+sway, v=j-depth;
    if(v>=0 && u>=0 && u<24)a[at(x,j)]=base[at(u,v)];
  }
  for(const x of [8,14])for(let i=0;i<3;i++)a[at(x+i,y+1)]=rose;
  expression(a,f,9,15,y,2,rose,false);
  if(level){
    if(f>=5 && f<=8)stamp(a,10,15,'kkkkk/.kpk./.kkk.');
    else if(f>=14&&f<=16)stamp(a,13,14,'k/k');
  }else{
    stamp(a,6,19,'kkkkk..kkkkk/.cattttctsts/..ttststtttt');
  }
  return a;
}

function acorn(base,level,f){
  const a=base.slice();
  if(level<2){
    a.fill(0,0,24*12);
    stamp(a,3,3,'.........kkk/........kctk/.......ktkk/.....kkkakkkk/...kkaaccttttkk/..kaccttcttcttsk/.kaccttcttcttctsk/kctttcttcttcttttsk/kkkkkkkkkkkkkkkkkk');
    if(level===1){
      stamp(a,12,1,'.kkkk./klllgk/kgdddk/.dk');
      stamp(a,5,8,'a..a..a..a..a');
    }
  }
  // Keep the glint outside the moving brim.
  if(level===3){
    a[at(23,11)]=a[at(22,12)]=a[at(23,12)]=a[at(23,13)]=0;
    stamp(a,20,2,'.w./wlw/.w.');
  }
  // Slide the whole cap one pixel with the glance. The shaded backing
  // meets the face even at the outermost poses.
  const dx=f>=4 && f<=6 ? 1 : f>=15 && f<=16 ? -1 : 0;
  if(dx){
    const cap=a.slice(0,24*12);
    a.fill(0,0,24*12);
    stamp(a,5,10,'stttttttttttts/kkkkkkkkkkkkkk');
    for(let i=0;i<cap.length;i++){
      if(cap[i] && i%24+dx>=0 && i%24+dx<24)a[i+dx]=cap[i];
    }
  }
  expression(a,f,8,14,13,3,0xffe572ff);
  return a;
}

async function source(name) {
  const b=await sharp(path.join(root,name+'.svg')).resize(24,24).ensureAlpha().raw().toBuffer();
  return grid().map((_,i)=>b.readUInt32BE(i*4));
}

async function sprout(crown) {
  const file=path.join(root,'96','B3.gif');
  const {data,info}=await sharp(file,{animated:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const base=await source('B3');
  return Array.from({length:info.pages},(_,f)=>{
    const a=grid().map((_,i)=>data.readUInt32BE(((f*96+Math.floor(i/24)*4+2)*96+i%24*4+2)*4));
    let best=-1,dy=0;
    for(let d=-3;d<=1;d++){
      let score=0;
      for(let i=24*11;i<24*23;i++)if(base[i] && a[i+d*24]===base[i])score++;
      if(score>best){best=score;dy=d;}
    }
    for(let i=0;i<24*14;i++)if(crown[i]&&crown[i]!==base[i]){
      const row=Math.floor(i/24), v=row+round(dy*Math.min(1,row/7));
      if(v>=0&&v<24)a[at(i%24,v)]=crown[i];
    }
    return a;
  });
}

function still(a){
  const paths=new Map();
  a.forEach((c,i)=>{
    if(c)paths.set(c,(paths.get(c)||'')+'M'+i%24+' '+Math.floor(i/24)+'h1v1h-1Z');
  });
  const body=[...paths].map(([c,d])=>'<path fill="#'+(c>>>8).toString(16).padStart(6,'0')+'" d="'+d+'"/>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">'+body+'</svg>\n';
}

async function draw(ids,save){
  const plans=[
    ['B2',[3],blaze],['B2a',[0,1,2,3],candle],['B2b',[0,1,2,3],volcano],
    ['B2c',[3],coal],['B3',[3],sprout],['B3b',[0,3],radish],['B3c',[0,1,2,3],acorn],
  ];
  for(const [id,levels,pose] of plans){
    if(ids.length && !ids.includes(id))continue;
    for(const level of levels){
      const name=id+(level?'-'+level:'');
      const design=pose===radish&&!level?'B3b-1':pose===acorn&&level<2?'B3c-2':pose===candle?'B2a':name;
      const base=await source(design);
      const poses=pose===sprout?await sprout(base):Array.from({length:20},(_,f)=>{
        if(pose===blaze || pose===coal)return pose(base,f);
        if(pose===volcano)return pose(level,f);
        return pose(base,level,f);
      });
      if(pose===volcano||pose===candle||(pose===acorn&&level<2)||(pose===radish&&!level))
        fs.writeFileSync(path.join(root,name+'.svg'),still(poses[0]));
      for(const size of [96,240]){
        const frames=[];
        for(const a of poses){
          const b=Buffer.alloc(24*24*4);
          a.forEach((c,i)=>b.writeUInt32BE(c,i*4));
          frames.push(await sharp(b,{raw:{width:24,height:24,channels:4}}).resize(size,size,{kernel:'nearest'}).raw().toBuffer());
        }
        await save(name,size,Buffer.concat(frames),poses.length,pose===sprout?70:pose===blaze?90:120);
      }
    }
  }
}
module.exports={draw};
