// Character-specific poses. The first pose is also the reduced-motion design.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const sharp = require('sharp');
const root = join(__dirname, '..', 'avatars');
const tau = Math.PI * 2;
const group = (transform, body) => '<g transform="' + transform + '">' + body + '</g>';
const pair = body => body + group('translate(128 0) scale(-1 1)', body);
const path = (d, fill, width=3) => `<path d="${d}" fill="${fill}" stroke="#231f30" stroke-width="${width}"/>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const gold = '#ffbf38', cream = '#fff4af';

function quak(base, level, f) {
  const jump = [0,0,0,0,2,5,4,0,0,0,0,0][f];
  const look = [0,-5,-5,2,5,5,5,3,0,0,0,0][f];
  const reach = [0,0,0,0,4,14,10,3,0,0,0,0][f];
  const blink = f === 9;
  const tip = 99 + reach * 1.65;
  const height = 103 - reach * 2;
  let face = base.replace(/<circle cx="(40|88)" cy="46" r="8.5"\/>/g, (_,x) => {
    const cx = Number(x)+look, cy = f===1 || f===2 ? 42 : 46;
    return blink ? `<ellipse cx="${x}" cy="44" rx="11" ry="2.6"/>`
      : dot(cx,cy,9,'#17252a') + dot(cx+3,cy-3,2.7,'#fffbe4');
  });
  if (blink) face = face.replaceAll('cy="44" r="17"', 'cy="44" r="17" transform="translate(0 33) scale(1 .25)"');
  face = face.replace(/M62 88[^"]+Z/, `M60 88Q71 80 82 84Q85 104 ${tip-4} ${height-5}Q${tip+6} ${height} ${tip-2} ${height+9}C${tip-15} ${height+28} 59 120 60 88Z`)
    .replace('M73 87q0 9 6 13', `M73 87q1 14 ${8+reach} ${16-reach/2}`);
  const crown = level===3 ? 25 : 33;
  const petal = (angle, color, s) => group(`translate(64 ${crown}) rotate(${angle}) scale(${s})`,
    path('M0 0Q-19-9 0-27Q19-9 0 0Z',color) + path('M0-4V-17','none',1.8));
  let back='', front=pair(petal(67,'#26c79b',.68));
  if (level>=2) {
    back=pair(group('translate(0 1)',path('M64 93Q16 62 4 102L21 99L14 113L33 109L30 119L54 123Z','#0bb49b')));
    front+=pair(petal(49,'#ff8fb3',.94))+pair(dot(27,65,3,'#16ae9f')+dot(21,62,2,'#16ae9f'));
  }
  if (level===3) {
    front+=pair(petal(78,'#fa548e',1.19))+pair(petal(31,'#ff9fc4',1));
    for(let i=0;i<5;i++){
      const p=(f/12+i/5)%1, x=i%2 ? 117 : 9, y=118-82*p;
      front+=dot(x,y,6-p*3,'#6fedee')+dot(x-1,y-2,1.5,'white');
    }
  }
  front+=petal(0,'#ff8fb3',level===3 ? .93 : 1)+dot(64,crown-4,level===3?5:3,gold);
  if (f>=1 && f<=5) {
    const x=[0,24,40,89,118,123][f], y=[0,12,10,18,55,72][f];
    front+=group(`translate(${x} ${y})`,dot(-3,-4,4,'#a5efff')+dot(3,-4,4,'#d7faff')+dot(0,0,4,'#272338'));
  }
  const lift=level===3 ? .45 : .75;
  return group(`translate(4 ${4-jump*lift}) scale(.94)`,back+face+front);
}

function fiete(base, level, f) {
  const angle=[0,0,-6,-6,-3,0,0,4,4,0,0,0][f];
  const gaze=[0,0,-3,-3,-3,0,0,3,3,0,0,0][f];
  const twitch=[0,10,3,0,0,0,0,0,13,0,0,0][f];
  const eye=(x,closed) => closed ? path(`M${x-8} 67q8-10 16 0`,'none',5)
    : dot(x+gaze,65,7,'#231f30')+dot(x+gaze+2,62,2,'white');
  const wink = f===0 || f===1 || f===10 || f===11;
  let face=base.replace(/<path fill="none" d="M27 61[^>]+>/,match=>wink ? match : eye(39,f===6)+path('M79 57q8 5 16-1','none',5))
    .replace(/<ellipse cx="87"[^>]+>/,eye(87,f===6))
    .replace('M10 77l9-12C12 51 9 23 14 10q3-6 10-1l27 21',
      `M10 77l9-12C12 51 9 23 ${14-twitch} ${10+twitch}q3-6 10-1L51 30l0 0`)
    .replace('M22 22',`M${22-twitch*.55} ${22+twitch*.6}`);
  if(f>2 && f<6) face=face.replace('M64 91v3q9 7 17-2M64 94q-6 5-11 0',
    'M49 93Q64 103 80 93Q62 117 49 93Z').replace('fill="none" stroke-width="4"','fill="#ff8198" stroke-width="4"');
  const tuft=path('M15 31L14 10L32 24L22 20L25 28Z',gold,2);
  face+=group(`rotate(${-twitch*2} 20 31)`,tuft)+group('translate(128 0) scale(-1 1)',tuft);
  if(level>=2) face+=pair(path('M45 99Q20 103 3 81L16 83L5 65L27 78L23 82L42 87','#fff5d5')
    +path('M11 77L31 90L19 87L29 94',gold,0));
  let back='';
  if(level===3){
    const swish=10*Math.sin(f*tau/12);
    back=pair(group(`rotate(${swish} 38 93)`,path('M55 96Q19 150 -5 102L11 109Q-3 87 9 79L41 89Z','#f84d20')
      +path('M7 95Q25 114 40 95Q24 124 7 95',gold,0)));
    for(let i=0;i<6;i++) {
      const t=(f/12+i/6)%1;
      back+=dot(i%2?-1:129,109-87*t,3*(1-t),gold);
    }
    face+=path('M64 29L73 41L64 57L55 41Z',gold)+dot(64,40,3,cream);
  }
  const scale=.89;
  return group(`translate(${64*(1-scale)} ${64*(1-scale)}) scale(${scale})`,
    back+group(`rotate(${angle} 64 64)`,face));
}

const palette = {
  k:'150f2d',r:'c52542',s:'721d42',o:'ff6826',a:'ff9b24',y:'ffd340',w:'fff8cb',
  e:'ced3ff',u:'b884ff',m:'fc50ba',P:'ffafd8',v:'6d3db7',b:'372074',p:'ef67c3',l:'c28cff',c:'77f9ff'
};
function grid() {
  const pixels=new Map();
  function paint(x,y,c) {
    if(x>=0 && x<24 && y>=0 && y<24) pixels.set(y*24+x,c);
  }
  function stamp(x,y,rows,mirror=false) {
    rows.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c!=='.') paint(mirror ? 23-x-i : x+i,y+j,c);
    }));
  }
  function svg() {
    const paths={};
    for(const [i,c] of pixels) {
      paths[c]=(paths[c]||'')+`M${i%24} ${Math.floor(i/24)}h1v1h-1Z`;
    }
    return Object.entries(paths).map(([c,d])=>`<path fill="#${palette[c]||c}" d="${d}"/>`).join('');
  }
  return {paint,stamp,svg};
}

function phoenix(level,f) {
  const {paint,stamp,svg}=grid();
  const t=f*tau/16, beat=Math.cos(t), bob=Math.round(Math.sin(t));
  // All stages share a face, a hooked beak and the same wing joints.
  // Overlapping feathers hinge at the shoulders. The face remains in front.
  const wing = [
    'k..........',
    'kr.........',
    'kyr........',
    'koyrk......',
    '.koyrk.....',
    'k.roayk....',
    'kr.roayk...',
    'kyrkraoyk..',
    '.koyrkaoyk.',
    '..koyroaoyk',
    'kr.kraooyyk',
    'kyrrroayywk',
    '.koyyraooyk',
    '..krrooaark',
    '....krrrkk.',
    '......kk...'
  ];
  for(const mirror of [false,true]){
    const xAt=x=>mirror?23-x:x;
    if(level>=2) {
      for(let j=0;j<7;j++){
        const x=9-Math.round(j*.68)+Math.round(Math.sin(t+j*.6));
        for(let i=0;i<5-j/2;i++) paint(xAt(x+i),16+j,['s','r','o','y','a'][i]);
      }
    }
    const width=8+level;
    for(let i=0;i<width;i++){
      const x=Math.floor(i*11/width);
      const rise=Math.round((1-i/width)*(4.5-3.5*beat));
      for(let y=0;y<16;y++){
        const sy=Math.floor(y*16/(16-rise));
        if(sy>=16)break;
        const color=wing[sy][x];
        if(color!=='.') paint(xAt(11-width+i),y+rise+bob,
          color==='k' && x>0 ? 's' : level===3 && color==='y' && x<3 ? 'w' : color);
      }
    }
  }
  stamp(8,13+bob,['.krrrrk.','.koyyok.','..koak..','..koyk..','..royk..','...yo...','...or...','...y....']);
  // Mirror the cheek, brow and crest across the central pair of pixels.
  for(const flip of [false,true]){
    const half=(x,y,rows)=>stamp(x,y+bob,rows,flip);
    if(level>=1) half(7,3,['o....','yo...','.ayo.','..ray']);
    if(level>=2) half(8,1,['y...','oo..','.ya.','.roy']);
    half(10,2,['.y','.a','oy','ay']);
    half(6,5,[
      '...krr','..kroy','.kroay','krooya','krooky','krwway',
      'krwway','krowwk','kroaao','.kroya','..kroy','...koy','....ka']);
    half(7,10,f===10 ? ['ooo','kkk','aaa'] : ['kwk','kkk','okk']);
    half(10,11,['oy','ya','ko','.k']);
    if(level===3) half(9,15,['..w','.wy','..w']);
  }
  if(level===3)for(let j=0;j<6;j++){
    const y=(j*7+16-f)%16;
    paint(j%2?1:22,2+y,j%3?'y':'w');
  }
  return svg();
}

function flappi(base,level,f) {
  const {paint,stamp,svg}=grid();
  const beat=Math.sin(f*tau/8);
  const bob=Math.round(Math.sin(f*tau/16));
  // Secondary wings grow from the body at x=7 and x=16.
  const flap=x=>Math.round(Math.max(0,6-x)*.52*beat);
  if(level===2)for(const mirror of [false,true]){
    const lower=['...kkkk','..kuvvk','.kumPvk','kvPmmvk','kvvvkkk','kkkk...'];
    for(let i=0;i<7;i++){
      const x=1+i;
      const lag=Math.round((6-i)*Math.sin(f*tau/8-1)*.18);
      for(let y=0;y<lower.length;y++){
        const c=lower[y][i];
        if(c!=='.')stamp(x,15+y+bob+lag,[c],mirror);
      }
    }
  }
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const i=(24*y+x)*4;
    if(!base[i+3])continue;
    const edge=Math.min(x,23-x);
    paint(x,y+bob+(y>=8 ? flap(edge) : 0),base.toString('hex',i,i+3));
  }
  // Pale ears, then pink wing veins and small starlight tips.
  for(const mirror of [false,true]){
    stamp(4,1+bob,['.kkk','kwwek','keuek'],mirror);
    stamp(3,10+bob+flap(3),['m','P'],mirror);
    if(level===2){
      for(const [x,y,c] of [[4,9,'m'],[2,11,'P'],[1,12,'P'],[1,13,'m'],[0,14,'m']])
        stamp(x,y+bob+flap(x),[c],mirror);
      stamp(1,17+bob+Math.round(.9*Math.sin(f*tau/8-1)),['.w.','wP.','.w.'],mirror);
    }
  }
  if(f===6 || f===7)stamp(11,14+bob,['kkk','kpk','kkk']);
  if(f===11)for(const m of [false,true])stamp(9,12+bob,['vv','kk'],m);
  return svg();
}

async function draw(name,save) {
  const [id,suffix]=name.split('-'), level=Number(suffix||0);
  const vector=id.startsWith('A');
  const side=vector?128:24;
  const source=join(root,id+'.svg');
  const base=vector ? readFileSync(source,'utf8').split('>').slice(1).join('>').split('</svg>')[0]
    : id==='B8' ? await sharp(source).resize(24,24).ensureAlpha().raw().toBuffer() : null;
  const count=vector?12:16;
  const poses=[];
  for(let f=0;f<count;f++){
    const body=id==='A1'?fiete(base,level,f):id==='A3'?quak(base,level,f):
      id==='B8'?flappi(base,level,f):phoenix(level,f);
    poses.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" ${vector?'stroke-linecap="round" stroke-linejoin="round"':'shape-rendering="crispEdges"'}>${body}</svg>`);
  }
  writeFileSync(join(root,name+'.svg'),poses[0]+'\n');
  for(const size of [96,240]){
    const frames=[];
    for(const pose of poses){
      let img=sharp(Buffer.from(pose)).resize(vector?size:24).ensureAlpha();
      if(!vector) img=sharp(await img.png().toBuffer()).resize(size,size,{kernel:'nearest'});
      frames.push(await img.raw().toBuffer());
    }
    await save(name,size,Buffer.concat(frames),count,vector?160:120);
  }
}
module.exports={draw};
