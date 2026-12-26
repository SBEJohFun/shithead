// Facial poses for Frostborn, Thunder, Relikte and Crystal.
// All coordinates refer to the unscaled 24 x 24 artwork.
const sharp = require('sharp');
const {join} = require('node:path');
const root = join(__dirname, '..', 'avatars');
const all = [0,1,2,3];
const stages = {
  B4a:[3], B4b:[3], B4c:[3], B4d:all,
  B5:[3], B5a:all, B5b:[3], B5c:[3],
  B9:[3], B9a:[0,1,2], B9c:[3], B9d:[3],
  B10:[3], B10a:all, B10b:all, B10d:all
};
const ink=0x150f2dff, ivory=0xfffad9ff, white=0xffffffff, pink=0xff8198ff;
const ice=0xd9ffffff, sky=0x66dfffff, gold=0xfff48dff, violet=0xffa0d5ff;
const idx=(x,y)=>x>=0 && x<24 && y>=0 && y<24 ? y*24+x : -1;
const raw={width:24,height:24,channels:4};
async function design(name) {
  const b=await sharp(join(root,name+'.svg')).resize(24,24).ensureAlpha().raw().toBuffer();
  return Array.from({length:576},(_,i)=>b.readUInt32BE(4*i));
}

function pose(id,level,base,f) {
  const t=f*Math.PI/12, wave=Math.round(Math.sin(t)), closed=f===12;
  const look=f>=3&&f<=6?-1:f>=15&&f<=18?1:0;
  const a=base.slice();
  const dot=(x,y,c)=>{if(idx(x,y)>=0)a[idx(x,y)]=c;};
  const rect=(x,y,w,h,c)=>{
    for(let i=0;i<w;i++) for(let j=0;j<h;j++)dot(x+i,y+j,c);
  };
  function sparkle(x,y,c,large=false) {
    if(large)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])dot(x+u,y+v,c);
    dot(x,y,white);
  }
  function move(x,y,w,h,dx,dy) {
    rect(x,y,w,h,0);
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
      const c=base[idx(i,j)];
      if(c)dot(i+dx,j+dy,c);
    }
  }
  // Each pair has a neutral pose, a glance, a full blink and an optional wink.
  function eyes(l,r,y,bg,{height=3,wink=false,color=ink,glint=false}={}) {
    for(const x of [l,r]){
      rect(x,y,2,height,bg);
      if(closed || (wink && x===l && f>=17 && f<=19)){
        rect(x,y+1,2,1,color);
        if(wink)dot(x===l?x-1:x+2,y,color);
      }else{
        rect(x+look,y,2,height,color);
        if(glint)dot(x+look,y,white);
      }
    }
  }
  function smile(x,y,bg,open=false) {
    rect(x-1,y,3,2,bg);
    if(f>=4 && f<=7){
      rect(x-1,y,3,2,ink);dot(x,y+1,pink);
    }else if(closed || f>=16&&f<=19){
      rect(x-1,y+1,3,1,ink);dot(x-2,y,ink);dot(x+2,y,ink);
    }else{
      rect(x-1,y,3,open?2:1,ink);
      if(open)dot(x,y+1,pink);
    }
  }
  function glimmer(c) {
    const x=(f*2)%36-5;
    for(let y=2;y<22;y++) {
      const u=x-Math.floor(y/2),p=idx(u,y);
      if((y<10||y>16)&&a[p]&&a[p]!==ink)dot(u,y,c);
    }
  }
  switch(id) {
    case 'B4a':
      eyes(8,14,8,ivory,{wink:true});smile(12,11,ivory,true);
      move(17,15,7,6,0,wave);
      sparkle(2,(f+6)%24,ice,f%6<2);break;
    case 'B4b': {
      eyes(8,15,12,ivory,{glint:true});
      smile(12,15,ivory);
      if(f>=4&&f<=7){rect(10,15,5,2,ink);rect(11,16,3,1,pink);dot(10,15,white);dot(14,15,white);}
      // Alternate the fists in time with the roar.
      const beat=Math.round(Math.sin(2*t));
      for(const x of [2,16]){
        const dy=x===2?beat:-beat;
        move(x,15,6,6,0,dy);
        rect(x+2,dy>0?15:19,2,1,sky);
      }
      break;
    }
    case 'B4c': {
      const phase=f%16;
      eyes(8,14,9,sky,{wink:true});smile(12,12,sky,true);
      if(phase<8)rect(6,15,1,1+Math.floor(phase/2),sky);
      else if(phase<13)rect(6,18+phase-8,1,2,ice);
      sparkle(21,3+f%16,sky,f%7<2);break;
    }
    case 'B4d':
      // Leave the cheek and muzzle clear even as the aurora sweeps overhead.
      rect(14,13,3,3,sky);
      dot(16,15,pink);
      eyes(8,15,13,sky,{wink:true});smile(12,16,sky);
      if(level<3)move(7,1,10,8,wave,Math.max(0,Math.round(Math.sin(2*t))));
      else {
        for(let x=2;x<22;x++){
          const y=5+Math.round(1.5*Math.sin(.56*x+t));
          [0x64ffb7ff,sky,0x8d62f4ff,0x28579cff].forEach((c,j)=>dot(x,y+j,c));
        }
        sparkle(2,15+wave,ice);sparkle(21,4-wave,sky,true);
      }
      break;
    case 'B5': {
      // Zapp's inward brows, pale cheeks and tiny mouth follow stage two.
      const yellow=0xffdf29ff;
      rect(7,12,8,4,yellow);
      for(const side of [-1,1]){
        const x=side<0?8:12;
        const cheek=side<0?7:13;
        rect(cheek,13,2,2,0xfffde2ff);
        rect(cheek,15,2,1,0xff6747ff);
        if(closed || (side<0 && f>=17 && f<=19)){
          rect(x,13,2,1,ink);
          dot(x+(side<0?-1:2),12,ink);
        }else{
          rect(x+(side<0?-1:0),12,3,1,ink);
          rect(x,13,2,2,ink);
        }
      }
      rect(10,15,2,1,ink);
      if(f>=4 && f<=7){
        rect(9,15,4,2,ink);rect(10,16,2,1,pink);
      }else if(f>=17 && f<=19)dot(12,14,ink);
      for(const x of [4,17])if((f+x)%8<3)sparkle(x,6+wave,gold,true);
      if(f%8===1)rect(9,3,5,1,white);
      break;
    }
    case 'B5a':
      eyes(8,14,12,0xffdf21ff,{wink:true});smile(12,15,0xffdf21ff,true);
      if(level){
        const charge=1+Math.min(7,Math.floor(f/2));
        rect(8,7,8,1,0x37b375ff);
        rect(8,7,charge,1,charge<3?pink:0xbeff61ff);
        if(f>=14&&f<20)sparkle(12+f-14,2,gold,f%3===0);
      }else if(f%12<4)sparkle(16,4,gold,true);
      break;
    case 'B5b':
      eyes(8,14,11,ink,{color:0x65f2cdff,height:4,glint:true});
      if(!closed)for(const x of [8,14])rect(x+look,12,2,1,ice);
      if([4,5,17].includes(f)){
        for(let i=0;i<5;i++)dot(15+i,1+(i+f)%2,i%2?sky:white);
        sparkle(19,1,sky,f===5);
      }
      break;
    case 'B5c':
      for(let j=0;j<7;j++){
        const y=17+(f+j*3)%6;
        dot(1+j*3,y,ice);dot(1+j*3,y+1,sky);
      }
      if(f%12<4){
        const x=f<12?1:20;
        for(const [u,v] of [[1,0],[0,1],[0,2],[1,2],[2,2],[1,3],[0,4]])
          dot(x+u,6+v,f%2?white:gold);
        sparkle(x+1,5,sky);
      }
      break;
    case 'B9': {
      // The eyes live in the lid. Keep the jewel and coins outside their slit.
      const drop=[0,0,0,0,0,0,1,2,3,4,4,3,2,1,0,0,0,0,0,0,0,0,0,0][f];
      rect(2,0,18,drop,0);
      rect(2,drop,18,18-drop,ink);
      for(let y=0;y<11;y++)for(let x=2;x<20;x++){
        if(y<2)continue;
        dot(x,y+drop-2,base[idx(x,y)]);
      }
      for(let y=11;y<18;y++)for(let x=2;x<20;x++){
        if(y<9+drop)continue;
        dot(x,y,base[idx(x,y)]);
      }
      rect(7,4+drop,9,4,ink);
      for(const x of [8,13])rect(x,5+drop+(drop>=3?1:0),2,drop>=3?1:2,gold);
      rect(10,2+drop,3,1,0xfc3867ff);dot(11,2+drop,white);
      // The tongue retracts as the lid shuts and flops past the lower lip
      // as it opens. Keep the root inside the mouth while the tip curls.
      const tip=[0,1,2,2,1,0,-1,-1,0,0,0,0,1,1,0,-1,-2,-2,-1,0,1,1,0,0][f];
      const length=[0,0,-1,-1,0,1,0,-1,-2,-3,-3,-2,-1,0,1,1,0,-1,0,1,1,0,0,0][f];
      rect(7,15,8,7,ink);
      rect(7,22,7,1,0);
      for(let y=14;y<=22+length;y++){
        const v=(y-14)/(8+length);
        const sy=Math.round(15+7*v), dx=Math.round(tip*v);
        for(let x=7;x<15;x++){
          const c=base[idx(x,sy)];
          if(c===0xfa4774ff || c===0xb21a58ff || (c===ink && sy>=21))
            dot(x+dx,y,c);
        }
      }
      for(let j=0;j<3;j++){
        const q=(f+8*j)%24;
        if(q<15){
          const x=[3,18,5][j],y=11-Math.round(10*Math.sin(q*Math.PI/14));
          rect(x,y,2,2,0xffbe45ff);dot(x,y,gold);
        }
      }
      if(f%8===0)sparkle(21,3,gold,true);
      break;
    }
    case 'B9a': {
      const cos=Math.cos(t);
      const width=.26+.74*Math.abs(cos);
      for(let x=0;x<24;x++)for(let y=0;y<24;y++){
        const u=Math.round(12+(x-12)/width*(cos<0?-1:1));
        dot(x,y,base[idx(u,y)]||0);
      }
      const edge=12+Math.round(width*8)*Math.sign(Math.sin(t));
      for(let y=8;y<16;y++)if(a[idx(edge,y)])dot(edge,y,gold);
      if(f%12===2)sparkle(17,5,gold,true);
      break;
    }
    case 'B9c':
      for(const x of [8,14])rect(x,12,3,2,0xffc056ff);
      eyes(9,15,12,0xffc056ff,{wink:true,height:2});
      for(let i=0;i<2;i++)sparkle(3+17*i,3+Math.round(2*Math.cos(t+3*i)),pink,true);
      break;
    case 'B9d':
      eyes(8,14,13,0xffc056ff,{glint:true});
      smile(12,16,0xffc056ff);
      for(const x of [3,20])sparkle(x,5+wave*(x===3?-2:2),gold,f%5===1);
      move(9,1,6,6,0,wave);
      if(wave<0)rect(10,6,4,1,0xd87830ff);
      break;
    case 'B10':
      eyes(7,12,13,ink,{color:gold,glint:true,height:2});
      for(const [j,c] of [pink,gold,sky,ice,violet,white].entries()){
        const u=t+j*Math.PI/3;
        sparkle(12+Math.round(10*Math.cos(u)),11+Math.round(10*Math.sin(u)),c,j%2===0);
      }
      break;
    case 'B10a':
      for(const x of [8,14])rect(x,13,2,1,0x701928ff);
      eyes(8,14,11,0xb82942ff,{height:2,wink:true,glint:true});
      smile(12,14,0xff395bff,true);
      if(level===3){
        if(f%12<3||f%12===5){
          rect(10,7,5,2,pink);rect(11,9,3,1,pink);dot(12,10,pink);
          for(const x of [10,13])rect(x,6,2,1,white);
        }
        for(const x of [1,22])sparkle(x,20-(f+x)%18,pink,f%8===2);
      }else glimmer(0xffa0d5ff);
      break;
    case 'B10b':
      rect(13,12,3,3,0x84ddeeff);dot(15,14,pink);
      eyes(9,14,12,0x84ddeeff,{wink:true});
      smile(12,15,0x5f9fabff);
      glimmer(ice);
      if(level===3)for(const x of [3,19])sparkle(x,6+wave,ice,true);
      break;
    case 'B10d':
      eyes(8,14,12,ink,{color:ivory});
      if(level===3){
        if(f===11||f===12||f===13){
          rect(8,6,8,4,0x593099ff);rect(8,8,8,1,gold);
        }else dot(11+look,8,white);
        for(let i=0;i<4;i++)sparkle(1+21*(i%2),5+12*Math.floor(i/2)+Math.round(2*Math.sin(t+i)),violet,i%2===0);
      }else glimmer(violet);
      break;
    default:throw Error(id);
  }
  return a;
}

async function draw(ids,save) {
  for(const [id,levels] of Object.entries(stages)){
    if(ids.length && !ids.includes(id))continue;
    for(const level of levels){
      const name=id+(level?'-'+level:'');
      const base=await design(id==='B9'?'B9-2':name);
      const strip=Buffer.alloc(24*576*4);
      for(let f=0;f<24;f++)pose(id,level,base,f).forEach((c,i)=>strip.writeUInt32BE(c,4*(f*576+i)));
      for(const size of [96,240]){
        const data=await sharp(strip,{raw:{...raw,height:24*24}})
          .resize(size,24*size,{kernel:'nearest'}).raw().toBuffer();
        await save(name,size,data,24,id==='B9a'?80:110);
      }
    }
  }
}
module.exports={draw,stages};
