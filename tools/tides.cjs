// The 24px drawings are poses, not movable strips. Keep joints at their
// attachment points and animate the face independently from the silhouette.
const sharp = require('sharp');
const {join} = require('node:path');
const {writeFileSync} = require('node:fs');
const root = join(__dirname, '..', 'avatars');
const levels = {
  B6:[3], B6a:[0,1,2,3], B6d:[0,1,2,3], B7:[3], B7a:[0,1,2,3],
  B7b:[3], B7d:[0,1,2,3], B8a:[0,1,2,3], B8c:[0,1,3]
};
const ink=0x150f2dff, white=0xfffdf6ff, gold=0xffdb54ff, pink=0xff8198ff;
const mint=0x65f2cdff, ice=0xb4faffff, violet=0xb884ffff;
const sea=0x12dccaff, sand=0xffeb76ff;
const {sin,cos,round}=Math;
const length=32;
const at=(x,y)=>y*24+x;
function pose(base,id,level,f) {
  const t=2*Math.PI*f/length;
  const pixels=base.slice();
  const blink=f===12||f===13;
  const look=f>=4&&f<=9?-1:f>=20&&f<=25?1:0;
  const put=(x,y,c)=>{
    if(x>=0&&x<24&&y>=0&&y<24)pixels[at(x,y)]=c;
  };
  function rect(x,y,w,h,c) {
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)put(x+i,y+j,c);
  }
  function mirror(x,y,c){ put(x,y,c); put(23-x,y,c); }
  function gleam(x,y,c){
    put(x,y,white);
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+u,y+v,c);
  }
  function eyes(l,r,y,h,fill,skin,smile=false) {
    for(const x of [l,r]){
      rect(x,y,2,h,skin);
      if(blink||smile){
        rect(x,y+1,2,1,fill);
        if(smile)put(x===l?x-1:x+2,y+2,fill);
      }else{
        rect(x+look,y,2,h,fill);
        if(fill===ink)put(x+look,y,white);
      }
    }
  }
  function smile(x,y){
    rect(x-1,y,5,1,ink);rect(x,y+1,3,2,ink);rect(x+1,y+1,1,1,pink);
  }

  if(id==='B6'){
    const leap=(f>=4&&f<=12)||(f>=17&&f<=25);
    const phase=f<15?f-4:f-17;
    const jump=leap?round(Math.sin(phase*Math.PI/8)*3):0;
    const land=[3,13,16,26].includes(f);
    // Compress the brim on takeoff and landing. The cap and tassels rise together.
    for(let y=0;y<24;y++)for(let x=0;x<24;x++){
      const lift=round(jump*(.35+.65*y/22));
      const sy=y+lift-(land?round((22-y)/11):0);
      put(x,y,sy<0||sy>23?0:base[at(x,sy)]);
    }
    const y=16-round(jump*.8);
    if(leap){
      rect(7,y,10,3,0xfff9dfff);
      for(const x of [8,14]){
        rect(x,y,2,1,ink);
        put(x-1,y+1,ink);put(x+2,y+1,ink);
      }
      smile(11,y+1);
    }
    if(land)for(const x of [8,14])rect(x,17,2,1,0xfff9dfff);
    if(phase===1||phase===2)for(const x of [3,20])gleam(x,22-phase,mint);
  }
  if(id==='B6a'){
    // A solid guard and a single hilt replace the old blade in the royal form.
    if(level===3){
      for(let y=6;y<19;y++)for(let x=0;x<5;x++)put(x,y,0);
      rect(1,6,3,11,ink);rect(2,7,1,9,mint);rect(2,7,1,3,white);
      rect(0,16,5,3,ink);rect(1,17,3,1,gold);put(2,17,white);
      rect(1,18,3,3,ink);rect(2,18,1,2,0xd58632ff);
      const glint=f%23;
      if(glint<9)put(2,15-glint,white);
      if(glint===7)gleam(2,7,ice);
    }
    eyes(9,13,13,2,sand,ink);
    if(f>=18&&f<24){
      // Catch light on the shield, without lifting it off the arm.
      for(let y=14;y<20;y++){
        const x=18+f-18-Math.floor((y-14)/3);
        if(x>=18&&x<22&&base[at(x,y)]!==ink)put(x,y,white);
      }
    }
    if(level===3&&blink)gleam(12,2,gold);
  }
  if(id==='B6d'){
    // Keep his bite across the stages. Evolved forms grow bioluminescent
    // lamellae and a second tier of pointed teeth under the rim.
    if(level===3){
      for(let i=0;i<4;i++){
        mirror(1+i,10-i,ink);
        mirror(2+i,10-i,mint);
        mirror(3+i,10-i,0x57449fff);
      }
      for(const x of [4,7,16,19]){
        rect(x,13,1,2,white);put(x,15,ice);
      }
      for(let i=0;i<3;i++)mirror(6+i,18,i===1?white:mint);
      if(f>4&&f<10)for(const x of [2,21])put(x,11-(f-4),mint);
    }
    const chomp=(f>=5&&f<=8)||(f>=20&&f<=22);
    eyes(9,13,13,3,sand,ink);
    if(chomp){
      for(let x=3;x<=20;x++){
        put(x,16,ink);
        if(base[at(x,17)]===0xfffde6ff)put(x,16,white);
      }
      rect(10,16,4,1,pink);
    }
    for(const x of [4,9,14,19])if((x+f)%15<4)put(x,4,mint);
  }
  if(id==='B7'){
    // Anchor the entire head, soften the tips of the four arms in sequence.
    // Flexible arms always overlap their fixed roots at y=16.
    for(let x=0;x<24;x++){
      const dy=round(sin(t*2+Math.floor(x/6)*1.6));
      for(let y=17;y<24;y++){
        const sy=y-dy;
        put(x,y,sy>23?0:base[at(x,sy)]);
      }
    }
    if(blink){
      for(const x of [9,13]){
        rect(x,8,2,4,0x2ae3d5ff);rect(x,10,2,1,ink);
      }
    }
    if(f%16===3)gleam(12,3,0xffafd8ff);
    for(let i=0;i<3;i++){
      const step=(f+i*10)%32;
      const x=1+(i%2)*21,y=13-Math.floor(step/3);
      if(!base[at(x,y)])put(x,y,step%7<3?white:ice);
    }
  }
  if(id==='B7b'){
    // The top shell opens from the hinge. Stretch the ridge instead of
    // separating the two sections along a horizontal seam.
    for(let x=0;x<24;x++)for(let y=0;y<10;y++){
      const amount=round((.5-.5*cos(t*2))*(10-y)/8);
      const sy=Math.min(9,y+amount);
      put(x,y,base[at(x,sy)]);
    }
    if(blink)for(const x of [9,13]){
      rect(x,12,2,3,0xffbacaff);rect(x,13,2,1,ink);
    }
    if(f>=6&&f<=9)gleam(11,10,pink);
    for(const x of [4,19]){
      const y=15+round(sin(2*t));
      put(x,y,white);put(x,y+1,0xffafd8ff);
    }
  }
  if(id==='B7a'){
    const y=level>=2?14:13;
    const laugh=f>=19&&f<=25;
    eyes(8,14,y,3,ink,sea,laugh);
    if(laugh)smile(11,y+3);
    if(f>=4&&f<10){
      rect(11,y+3,3,2,sea);rect(11,y+3,2,2,ink);put(11,y+4,pink);
    }
    // A soft wave follows the droplet tip. The face stays legible.
    for(let v=0;v<y;v++){
      const drift=round(sin(t*2-v*.2)*(y-v)*.14);
      for(let x=0;x<24;x++)if(level<3||x>4&&x<19)
        put(x,v,x-drift<0||x-drift>23?0:base[at(x-drift,v)]);
    }
    if(laugh){
      for(const x of [3,20])put(x,y-(f-19),ice);
    }
    if(level===3)for(let i=0;i<4;i++){
      const u=((f+i*8)%32)/32;
      const x=round(8*(1-u)),v=round(3+u*u*12);
      mirror(x,v,white);mirror(x,v+1,ice);
    }
  }
  if(id==='B7d'){
    // Tail sweeps in a small arc around the peduncle. The spout pulses
    // above the crown, independent of the body and the face.
    const flip=round(sin(t*2)*2);
    for(let y=0;y<13;y++)for(let x=17;x<24;x++){
      const v=y+round((13-y)*flip/8);
      put(x,y,v<0?0:base[at(x,v)]);
    }
    const wink=f>=18&&f<=25;
    rect(12,12,3,2,sea);rect(6,12,2,3,sea);
    if(blink||wink){
      rect(12,13,3,1,ink);put(14,12,ink);
    }else rect(13+look,12,2,3,ink);
    if(blink)rect(6,13,3,1,ink);
    else {rect(6+look,12,2,3,ink);put(6+look,12,white);}
    if(wink)smile(9,15);
    for(let y=0;y<4;y++)for(let x=4;x<17;x++){
      const v=y-round((1-cos(t*2))*(4-y)/4);
      put(x,y,v<0?0:base[at(x,v)]);
    }
    for(let i=0;i<2;i++){
      const u=((f+i*8)%16)/16;
      const x=round(6-5*u),v=round(2-5*u+9*u*u);
      mirror(x,v,white);mirror(x,v+1,ice);
    }
  }
  if(id==='B8a'){
    eyes(8,14,13,3,ink,0xb580f2ff);
    if(f>=20&&f<25)smile(11,16);
    if(level===3){
      // A cosine turn gives every light a soft stop before the third eye.
      // No jump or teleport at the seam.
      for(let i=0;i<3;i++){
        const d=(1+cos(t+i*.6))/2;
        const x=round([7,5,6][i]-[5,4,5][i]*d);
        const y=round([5,9,13][i]+[-4,0,5][i]*d);
        mirror(x,y,white);mirror(x,y+1,gold);
      }
      if(f>=15&&f<=17){
        rect(9,8,6,3,ink);rect(8,9,8,1,gold);
      }
    }
  }
  if(id==='B8c'){
    const tall=level<2;
    const color=tall?0xfffad9ff:ice;
    const dark=tall?ink:0x07051bff;
    eyes(8,tall?14:13,9,tall?3:2,color,dark);
    if(tall&&!blink)for(const x of [8,14])put(x+look,9,white);
    if(level===3){
      // Warm rim reflections travel separately from the four satellites.
      for(let x=0;x<24;x++)for(let y=0;y<24;y++){
        const c=base[at(x,y)], dx=x-11.5, dy=y-11.5;
        if(Math.hypot(dx,dy)>9 && (c===white||c===gold||c===0xffafd8ff))
          put(x,y,Math.cos(Math.atan2(dy,dx)*4-2*t)>.7?white:0x734ac3ff);
        if(c===gold&&Math.abs(.316*dx+.949*dy-2)<1.9&&cos(x*.72-3*t)>.6)put(x,y,white);
      }
    }
    // Opposed satellites dip toward and away from the equatorial ring.
    const count=level===3?4:2;
    for(let i=0;i<count;i++){
      const u=t+i*2*Math.PI/count;
      const x=round(11.5+10*cos(u)), y=round(12.5-3*cos(u)+sin(u)*5+sin(4*t+i)*1.5);
      if(x>=7&&x<=16&&y>=7&&y<=12)continue;
      gleam(x,y,i%2?violet:level===3?gold:0xffafd8ff);
    }
  }
  return pixels;
}

function svg(pixels) {
  const paths=new Map();
  pixels.forEach((c,i)=>{
    if(c)paths.set(c,(paths.get(c)||'')+'M'+i%24+' '+Math.floor(i/24)+'h1v1h-1Z');
  });
  const body=[...paths].map(([c,d])=>'<path fill="#'+(c>>>8).toString(16).padStart(6,'0')+'" d="'+d+'"/>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">'+body+'</svg>\n';
}

async function draw(ids,save) {
  for(const [id,stages] of Object.entries(levels)){
    if(ids.length&&!ids.includes(id))continue;
    for(const level of stages){
      const name=id+(level?'-'+level:'');
      const source=name==='B6d-3'?'B6d-2':name;
      const data=await sharp(join(root,source+'.svg')).resize(24,24).ensureAlpha().raw().toBuffer();
      const base=Array.from({length:576},(_,i)=>data.readUInt32BE(i*4));
      const strip=Buffer.alloc(length*576*4);
      for(let i=0;i<length;i++){
        const frame=pose(base,id,level,i);
        if(!i&&(name==='B6d-3'||name==='B6a-3'))writeFileSync(join(root,name+'.svg'),svg(frame));
        frame.forEach((c,j)=>strip.writeUInt32BE(c,4*(i*576+j)));
      }
      for(const size of [96,240]){
        const scaled=await sharp(strip,{raw:{width:24,height:length*24,channels:4}})
          .resize(size,size*length,{kernel:'nearest'}).raw().toBuffer();
        await save(name,size,scaled,length,90);
      }
    }
  }
}
module.exports={draw};
