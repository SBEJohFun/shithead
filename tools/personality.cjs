// Reuse authored expressions. Only the costume layer follows the registration
// of the original drawing, so a blink or a moving jaw is never painted over.
const sharp = require('sharp');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const root = join(__dirname, '..', 'avatars');
const svg = name => readFileSync(join(root,name+'.svg'),'utf8');
const raw = width => ({width,height:width,channels:4});
const repairs = ['B1b','B4a','B4b','B4c','B5a','B5b','B9c','B9d','B7c-3','B9b-3'];
const redraw = new Set([...repairs,'B2c-1','B2c-2','B3a-1','B3a-2','B3b-1','B3b-2','B6d-1','B6d-2','B1a-2','B3c-2','B7c-1','B7c-2','B8c-2','B6b-1','B6b-2','B8d-1','B8d-2']);

async function originals(id,size) {
  const img=sharp(join(root,String(size),id+'.gif'),{animated:true});
  const {delay}=await img.metadata();
  const data=await img.ensureAlpha().raw().toBuffer();
  const duration=delay.reduce((a,b)=>a+b);
  const count=Math.min(id.startsWith('A')?8:28,delay.length);
  const poses=Array.from({length:count},(_,i)=>{
    let f=0,ms=i*duration/count;
    while(ms>=delay[f])ms-=delay[f++];
    return data.subarray(f*size*size*4,(f+1)*size*size*4);
  });
  return {poses,delay:Math.round(duration/count/10)*10};
}

async function forest(name,id,size) {
  const body=svg(id).split('>').slice(1).join('>').split('</svg>')[0].trim();
  const layer=svg(name);
  if(!layer.includes(body))throw Error('Missing face '+name);
  const overlay=await sharp(Buffer.from(layer.replace(body,''))).resize(size).png().toBuffer();
  const w=Math.round(size*Number(layer.match(/scale\(([.\d]+)/)[1])/2)*2;
  const {poses,delay}=await originals(id,size);
  const frames=[];
  for(const frame of poses){
    const face=await sharp(frame,{raw:raw(size)}).resize(w,w,{kernel:'nearest'}).png().toBuffer();
    frames.push(await sharp({create:{...raw(size),background:'#0000'}})
      .composite([{input:face},{input:overlay}]).raw().toBuffer());
  }
  return {poses:frames,delay};
}

const at=(x,y)=>x<0||y<0||x>=24||y>=24?-1:y*24+x;
const pixels=b=>Array.from({length:576},(_,i)=>b.readUInt32BE(4*i));
const design=async name=>pixels(await sharp(Buffer.from(svg(name))).resize(24,24).ensureAlpha().raw().toBuffer());
function register(base,pose) {
  let best=-Infinity, offset=[0,0];
  for(let dy=-4;dy<=4;dy++)for(let dx=-3;dx<=3;dx++){
    let score=-.1*(Math.abs(dx)+Math.abs(dy));
    for(let i=0;i<576;i++)if(base[i]){
      const c=pose[at(i%24+dx,Math.floor(i/24)+dy)];
      if(!c)score-=3;
      else {
        const d= Math.abs((base[i]>>>24)-(c>>>24))+Math.abs((base[i]>>>16&255)-(c>>>16&255))+Math.abs((base[i]>>>8&255)-(c>>>8&255));
        score+=d<35?4:d<125?2:1;
      }
    }
    if(score>best){best=score;offset=[dx,dy];}
  }
  return offset;
}

async function costume(name,id) {
  const base=await design(id), dressed=await design(name);
  const [ox,oy]=register(base,dressed);
  const extra=[];
  dressed.forEach((c,i)=>{
    const x=i%24,y=Math.floor(i/24),old=base[at(x-ox,y-oy)];
    if(c && c!==old && !(id==='B5c' && old===0xa895dcff))extra.push([x,y,c]);
  });
  const {poses,delay}=await originals(id,96);
  const frames=poses.map(buf=>{
    const pose=Array.from({length:576},(_,i)=>buf.readUInt32BE(4*((Math.floor(i/24)*4+2)*96+i%24*4+2)));
    let [dx,dy]=register(base,pose);
    // Keep accessories in bounds without cutting the original animation.
    const all=extra.map(([x,y])=>[x,y]);
    pose.forEach((c,i)=>{if(c)all.push([i%24-dx+ox,Math.floor(i/24)-dy+oy]);});
    const fit=(d,k)=>Math.max(-Math.min(...all.map(p=>p[k])),Math.min(d,23-Math.max(...all.map(p=>p[k]))));
    const x=fit(dx,0),y=fit(dy,1);
    const out=Array(576).fill(0);
    pose.forEach((c,i)=>{
      if(c)out[at(i%24+ox+x-dx,Math.floor(i/24)+oy+y-dy)]=id==='B5c'&&c===0xa895dcff?0x7761aaff:c;
    });
    for(const [u,v,c] of extra)out[at(u+x,v+y)]=c;
    return out;
  });
  return {frames,delay};
}
async function animate(name,size){
  const [id]=name.split('-');
  if(id.startsWith('A'))return forest(name,id,size);
  const {frames,delay}=name==='B9b-3'?chrono(await design(name)):(redraw.has(name)||repairs.includes(id))?custom(name,id,await design(name)):await costume(name,id);
  const poses=[];
  for(const frame of frames){
    const b=Buffer.alloc(576*4);
    for(let i=0;i<576;i++)b.writeUInt32BE(frame[i],i*4);
    poses.push(await sharp(b,{raw:raw(24)}).resize(size,size,{kernel:'nearest'}).raw().toBuffer());
  }
  return {poses,delay};
}
module.exports={animate,repairs};

// Hand-keyed faces for redesigned bodies and sprites with broken slice motion.
// Coordinates refer to the unscaled 24 px design.
function custom(name,id,base) {
  const ink=0x21162fff, pink=0xff779aff, light=0xfff9caff;
  const frames=Array.from({length:20},(_,f)=>{
    const a=base.slice(), t=f*Math.PI/10;
    const put=(x,y,c)=>{if(at(x,y)>=0)a[at(x,y)]=c;};
    const get=(x,y)=>base[at(x,y)];
    const rect=(x,y,w,h,c)=>{
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c);
    };
    const glint=(x,y,c)=>{
      put(x,y,light);
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+u,y+v,c);
    };
    function eyes(l,r,y,h=3,color=ink,bg=get(l+2,y),wink=false) {
      const look=f>=3&&f<=6?1:f>=14&&f<=16?-1:0;
      for(const x of [l,r]){
        const shut=f===9 || (wink && f>=14 && f<=16 && x===l);
        rect(x,y,2,h,bg);
        if(shut){
          rect(x,y+1,2,1,color);
          put(x===l?x-1:x+2,y,color);
        }else{
          rect(x+look,y,2,h,color);
          if(h===3 && color===ink)put(x+look,y,light);
        }
      }
    }
    function grin(x,y){
      if(f>=5 && f<=8){
        rect(x-1,y,5,1,ink);rect(x,y+1,3,2,ink);rect(x+1,y+1,1,1,pink);
      }else if(f>=14&&f<=16)rect(x+2,y-1,1,2,ink);
    }
    function shine(){
      const x=f*2-6;
      for(let y=0;y<24;y++)for(let i=0;i<2;i++){
        const u=x+i-Math.floor(y/2),c=get(u,y);
        if(c && (c>>>24)>130 && (y<11||y>17))put(u,y,light);
      }
    }
    switch(id){
      case 'B3a':
        eyes(9,13,12,3,ink,get(11,13),true);grin(11,15);
        if(f>=3 && f<=6)glint(17,9-f,0xff85b2ff);
        break;
      case 'B3b': {
        const y=name.endsWith('1')?14:13;
        const skin=get(11,y);
        for(const x of [8,14])rect(x,y,3,2,skin);
        eyes(9,15,y,2,ink,skin,true);grin(11,y+3);
        // The leaves sway, with the pivot just above the forehead.
        for(let v=0;v<y-5;v++)for(let u=0;u<24;u++)
          put(u,v,get(u+Math.round((y-5-v)*.23*Math.sin(t*2)),v)||0);
        break;
      }
      case 'B2c':
        eyes(7,13,12,3,light,get(11,12),true);
        if(f%5<3)glint(16+f%5,5-f%5,0xffad33ff);
        if(f>4&&f<9)rect(10,15,2,1,pink);
        break;
      case 'B6d':
        eyes(9,13,13,2,light,get(11,13),true);
        if(f>4&&f<8)rect(11,15,2,1,pink);
        for(let x=0;x<24;x++)for(let y=0;y<10;y++){
          const dy=Math.round(Math.sin(t*2)*(x-12)*.13);
          put(x,y,get(x,Math.min(9,y-dy))||0);
        }
        break;
      case 'B1b':
        rect(8,13,3,2,get(11,14));rect(14,13,3,2,get(11,14));eyes(9,15,13,2,ink,get(11,14),true);
        if(f>=3&&f<=7)rect(12,17,1,2,pink);
        if(f>=10&&f<=14)glint(3,19-(f-10)*3,0x93f8dfff);
        break;
      case 'B4a':
        eyes(8,14,8,3,ink,get(11,9),true);grin(11,11);
        if(f<7)glint(3+Math.round(Math.sin(t)),f*3+2,0xa0edffff);
        break;
      case 'B4b':
        rect(14,12,3,2,get(11,12));eyes(8,14,12,3,ink,get(11,12));grin(11,15);
        if(f>4&&f<10)for(const x of [10,14])put(x,16,light);
        break;
      case 'B4c':
        eyes(8,14,9,3,ink,get(11,10),true);grin(11,12);
        if(f>10)rect(6,15,1,f-10,0x68dcffff);
        break;
      case 'B5a':
        rect(14,12,3,2,get(11,12));eyes(8,14,12,3,ink,get(11,12));grin(11,15);
        if(name!==id)rect(8,7,1+Math.floor(f*0.4),1,f<5?pink:0x9fff55ff);
        if(f>15)glint(18,20-f+2,0xffd747ff);
        break;
      case 'B5b':
        eyes(8,14,11,3,name.endsWith('2')?0x68fffaff:light,get(11,12),true);
        if(f%10<4)rect(11,4,2,2,light);
        if(f>=10&&f<14)rect(11,15,2,1,pink);
        break;
      case 'B9c':
        rect(8,13,3,1,get(12,13));rect(14,13,3,1,get(12,13));eyes(9,15,12,2,ink,get(12,13),true);grin(11,15);shine();break;
      case 'B9d':
        eyes(8,14,13,3,ink,get(11,14),true);grin(11,16);shine();break;
      case 'B3c':
        eyes(8,14,13,3,ink,get(11,14),true);grin(11,16);
        // Tilt the cap around the centre of its brim.
        for(let x=0;x<24;x++)for(let y=0;y<=11;y++){
          const dy=Math.round((x-12)*Math.sin(2*t)*.13);
          put(x,y,get(x,Math.min(11,y-dy))||0);
        }
        break;
      case 'B1a':
        eyes(9,13,15,2,ink,light,true);
        for(let y=8;y<13;y++)for(let x=8;x<16;x++)
          put(x,y,get(x+Math.round(Math.sin(3*t+y)*.25*(13-y)),y));
        break;
      case 'B7c':
        // Flex the tips only, both claws keep their base.
        for(let x=0;x<24;x++)if(x<7||x>16){
          const bend=Math.max(0,Math.sin(t*2+(x<7?0:Math.PI)));
          for(let y=0;y<=12;y++)put(x,y,get(x,y+Math.round((12-y)*bend*.3)));
        }
        if(!name.endsWith('3')){rect(8,13,3,1,get(11,13));rect(14,13,3,1,get(11,13));eyes(9,15,12,2,ink,get(11,13),true);grin(11,15);}
        if(f<7)put(2,16-2*f,light);
        break;
      case 'B8c':
        eyes(8,13,9,2,0xcffaffff,get(11,10));
        glint(12+Math.round(10*Math.cos(t)),11+Math.round(4*Math.sin(t)-3*Math.cos(t)),0xff74bdff);
        break;
      case 'B6b':case 'B8d': {
        const hinge=id==='B6b'?3:2;
        const width=.55+.45*Math.cos(3*t)**2;
        for(let x=0;x<24;x++)for(let y=0;y<24;y++){
          const d=x<12?-1:1, pivot=d<0?12-hinge:11+hinge;
          if((x-pivot)*d<=0)continue;
          const u=pivot+Math.round((x-pivot)/width);
          put(x,y,get(u,y)||0);
        }
        if(f===9)rect(9,11,6,1,ink);
        break;
      }
      default:throw Error(name);
    }
    return a;
  });
  return {frames,delay:120};
}

// Chrono's frame and wings stay anchored. Sand trickles down, then time
// rewinds in a short blue pulse. The still SVG remains the original skin.
function chrono(base) {
  const frames=Array.from({length:32},(_,f)=>{
    const a=base.slice(), rewind=f>=24;
    const time=rewind?(32-f)*3:f;
    const gold=0xffbe45ff, white=0xfffdf6ff, blue=0xa0f9ffff;
    for(let y=5;y<=16;y++){
      const radius=y<11?Math.max(0,8-y):Math.max(0,y-12);
      for(let x=12-radius;x<=12+radius;x++){
        const d=Math.abs(x-12);
        const filled=y<10 ? y>=5+Math.floor(time/6) : y>=16-Math.floor(time/6)+Math.ceil(d/2);
        const grain=x===12 && (time-y)%3===0;
        a[at(x,y)]=filled?(d>1?0xd68136ff:gold):0x241938ff;
        if(grain)a[at(x,y)]=rewind?blue:white;
      }
    }
    for(const x of [4,19]){
      const phase=(x===4?f:f+4)%8;
      const c=rewind?blue:white;
      a[at(x,13)]=phase<4?c:base[at(x,13)];
      const y=9-Math.floor(phase/2);
      const u=x===4?y-5:28-y;
      if(base[at(u,y)])a[at(u,y)]=c;
    }
    if(rewind)for(let x=6;x<19;x++)a[at(x,3)]=Math.abs(x-12)===f-24?white:blue;
    return a;
  });
  return {frames,delay:100};
}
