// Final Waldclub expressions use the stage SVG as their costume. The original
// Fina and Momo GIFs provide their own asymmetric ear, jaw and eye movements.
const sharp = require('sharp');
const {join} = require('node:path');
const {readFileSync,writeFileSync} = require('node:fs');
const root = join(__dirname, '..', 'avatars');
const art = name => readFileSync(join(root, name+'.svg'), 'utf8');
const tau = 2*Math.PI;
const wrap = (transform, body) => `<g transform="${transform}">${body}</g>`;
const around = (x,y,angle,colour,size) => wrap(`translate(${x} ${y}) rotate(${angle}) scale(${size})`,
  `<path d="M0 0Q-20-9 0-28Q20-9 0 0Z" fill="${colour}" stroke="#231f30" stroke-width="3"/>` +
  '<path d="M0-3V-17l-3 4M0-9l4-4" fill="none" stroke="#fff4e8" stroke-width="2"/>');
const pair = s => s+wrap('translate(128 0) scale(-1 1)',s);

function momo(body, level, wave){
  const scale = level===1 ? .94 : .86;
  const pad = 64*(1-scale);
  // A pair of leaf sprigs at the ear, then the first pale petals in the ruff.
  const sprig = around(95,32,-45+wave*5,'#77c188',.91)
    + around(95,32,12+wave*7,'#adeda1',.77)
    + '<circle cx="95" cy="31" r="4" stroke="#312034" stroke-width="2.5" fill="#ffbf38"/>';
  const petals=level===1?'':pair(
    around(37,76,-65+wave*3,'#ffecdb',1.64)+around(37,83,-103+wave*4,'#ffccdf',1.56)
    +around(42,94,-128+wave*2,'#ffecdb',1.43));
  const cheeks=level===1?'':pair(around(21,101,-22+wave*4,'#78df9a',.67)
    +'<circle cx="21" cy="101" r="4" stroke="#312034" stroke-width="2.5" fill="#ffbf38"/>');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round">`+
    wrap(`translate(${pad} ${pad}) scale(${scale})`,petals+body+sprig+cheeks)+'</svg>';
}

function finalPose(id,design,f,n){
  const t=tau*f/n, wave=Math.sin(t);
  const look = Math.round(4*Math.sin(t*2));
  const blink=f===5;
  let pose=design;
  if(id==='A2'){
    const eyes=pose.match(/<g fill="#211d35" stroke="#f7b348"[\s\S]*?<\/g>\s*<g fill="#fff" stroke="none">[\s\S]*?<\/g>/)[0];
    pose=pose.replace(eyes,wrap(`translate(${look} 68) scale(1 ${blink ? .12:1}) translate(0 -68)`,eyes))
      .replace('rotate(0.0 64 64)',`rotate(${7*wave} 64 64)`);
    // The tiny satellites follow the same ellipse as the forehead jewel.
    let j=0;
    pose=pose.replace(/translate\([\d.]+ [\d.]+\) rotate\(0.000\) scale\(0.[\d]+\)(?="><path d="M0-7Q)/g,transform=>{
      if(j>=6)return transform;
      const angle=t+tau*(j++-1)/5;
      if(j===1)return transform;
      return `translate(${64+34*Math.cos(angle)} ${29+18*Math.sin(angle)}) rotate(0) scale(${.6+.2*Math.sin(angle)})`;
    });
  }
  if(id==='A4'){
    const open=[0,0,1,2,3,3,2,1,0,0,0,0][f];
    const y=100+open*3;
    if(open)pose=pose.replace(/<path fill="none" stroke-width="4" d="M64 93[^>]+>/,
      `<path fill="#291c2b" stroke-width="3" d="M64 93V98Q73 103 80 96Q64 ${2*y-96} 48 96Q56 103 64 98Z"/>`+
      (open>=2?`<path fill="#ff8d97" stroke="none" d="M58 ${y-3}Q64 ${y-6} 70 ${y-3}Q64 ${y+2} 58 ${y-3}"/>`:''));
    pose=pose.replace('rotate(0.0 64 64)',`rotate(${2.5*wave} 64 64)`);
  }
  if(id==='A7'){
    const chew=Math.round(3*Math.sin(t*2));
    pose=pose.replace(/<ellipse cx="41"[^>]+><ellipse cx="87"[^>]+>/,eyes=>
      wrap(`translate(${look} ${56-Math.max(0,chew)}) scale(1 ${blink ? .2:1}) translate(0 -56)`,eyes))
      .replace('<path transform="translate(0 0.0)" fill="#fff6e2"',`<path transform="translate(0 ${chew})" fill="#fff6e2"`)
      .replace('M64 89v23',`M64 89v${23+chew}`)
      .replace('translate(107.000 103.000) rotate(0.000)',`translate(${107+7*wave} ${103-18*Math.abs(Math.sin(t*2))}) rotate(${wave*36})`)
      .replaceAll('translate(8.000 29.000) rotate(0.000)',`translate(8 29) rotate(${wave*17})`);
  }
  return pose;
}

// Movement of the antler midpoint and angle in the original 128-unit poses.
// The face already includes this motion. Apply it only to the floral layer.
const antlers = [
  [0,0,0], [0,1.4,0], [-1.3,.6,-1.9], [-2.4,-.7,-3.8],
  [-.5,-1.2,-.6], [0,.3,0], [2.2,1.5,3.3], [2.2,.7,3.4],
  [.1,-1.1,.2], [0,-1.2,0], [0,-1.1,0]
];
function fina(design,body,face,f) {
  const [dx,dy,angle]=antlers[f];
  const layer=design.replace(body,'').replace(/<g transform="translate\(0 0(?:\.0)?\)">/,
    () => face+'<g transform="translate('+dx+' '+dy+') rotate('+angle+' 64 28)">');
  if(!layer.includes(face))throw Error('Missing antler layer');
  return layer;
}

function dust(svg,f,n) {
  // Eight falling leaves or motes outside the face.
  const placed=/translate\([\d.]+ [\d.]+\) rotate\([\d.]+\) scale\([\d.]+\)/g;
  let i=8-[...svg.matchAll(placed)].length;
  return svg.replace(placed, transform=>{
    const values=transform.match(/[0-9.]+/g).map(Number);
    if(i<0){i++;return transform;}
    const phase=(f/n+i*.375)%1;
    const x=(i%2 ? 11 : 117)+6*Math.sin(tau*f/n+3*i++);
    const leaf=values[3]===.38;
    return `translate(${x} ${8+(leaf?phase:1-phase)*112}) rotate(${leaf?360*phase:0}) scale(${leaf ? .38:.42+.45*Math.sin(Math.PI*phase)})`;
  });
}

async function draw(ids,save) {
  for(const id of ['A2','A4','A5','A6','A7']){
    if(ids.length && !ids.includes(id))continue;
    const body=art(id).split('>').slice(1).join('>').split('</svg>')[0].trim();
    const levels=id==='A5'?[1,2,3]:id==='A6'?[1,2]:[3];
    for(const level of levels){
      const name=id+'-'+level;
      const design=id==='A6'?momo(body,level,0):art(name);
      if(id==='A6')writeFileSync(join(root,name+'.svg'),design+'\n');
      // Keep Fina's three short blinks, including the double-blink at the end.
      const keys=id==='A5'?[0,7,13,18,25,31,37,43,49,52,55]:
        id==='A6'?[0,6,12,18,24,30,36,42,48,54]:null;
      const n=keys?.length||12;
      for(const size of [96,240]){
        const poses=[];
        let original;
        if(keys)original=await sharp(join(root,String(size),id+'.gif'),{animated:true}).ensureAlpha().raw().toBuffer();
        for(let f=0;f<n;f++){
          let frame=design;
          if(keys){
            const bytes=size*size*4;
            const source=original.subarray(bytes*keys[f],bytes*(keys[f]+1));
            const png=await sharp(source,{raw:{width:size,height:size,channels:4}}).png().toBuffer();
            const face=`<image width="128" height="128" xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`;
            frame=id==='A6'?momo(face,level,Math.sin(tau*f/n)):fina(design,body,face,f);
          }else frame=finalPose(id,design,f,n);
          if(level===3)frame=dust(frame,f,n);
          poses.push(await sharp(Buffer.from(frame)).resize(size,size).ensureAlpha().raw().toBuffer());
        }
        const delay = id==='A5' ? [420,360,360,300,120,420,360,480,120,480,180] : keys?360:160;
        await save(name,size,Buffer.concat(poses),n,delay);
      }
    }
  }
}
module.exports={draw};
