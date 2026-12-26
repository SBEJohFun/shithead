// Generate the selected avatars, keeping all other files untouched.
const sharp = require('sharp');
const { readdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..', 'avatars');

async function animate(name, size) {
  if (/^(A1|A3|A5|B8|B2d|B3c)-/.test(name)) return;
  if (/^(B3d|B6c|B2)-/.test(name) || name === "B6c") {
    const { frames: poses, delay } = await require("./characters.cjs").poses(name, size);
    return save(name, size, Buffer.concat(poses), poses.length, delay);
  }
  const {poses, delay} = await require("./personality.cjs").animate(name,size);
  return save(name,size,Buffer.concat(poses),poses.length,delay);
}

async function save(name, size, strip, frames, delay) {
  const raw = { width: size, height: frames * size, pageHeight: size, channels: 4 };
  const gif = await sharp(strip, { raw }).gif({
    loop: 0, delay: Array.isArray(delay) ? delay : Array(frames).fill(delay), colours: name.startsWith('A') && !/^A[13]-/.test(name) ? 32 : 64, dither: 0
  }).toBuffer();
  const { pages } = await sharp(gif).metadata();
  if (!(pages > 1) || gif.length >= 150000) throw Error(name + ' ' + size + ': ' + pages + ' frames, ' + gif.length + ' bytes');
  writeFileSync(join(root, String(size), name + '.gif'), gif);
}

async function main(ids) {
  for (const id of ["A1", "A3", "B8", "B2d"]) {
    if (ids.length && !ids.includes(id)) continue;
    for (let level = id === "B2d" ? 0 : 1; level <= (id === "B8" ? 2 : 3); level++) {
      await require("./expressions.cjs").draw(level ? id + "-" + level : id, save);
    }
  }
  if (!ids.length || ids.includes("B3d")) {
    for (const size of [96, 240]) await animate("B3d-3", size);
  }
  if (!ids.length || ids.includes("B6c")) {
    for (const size of [96, 240]) await animate("B6c", size);
  }
  for (const id of require("./personality.cjs").repairs) {
    if (!ids.length || ids.includes(id.split("-")[0])) for(const size of [96,240]) await animate(id,size);
  }
  for (const file of readdirSync(root)) {
    const match = /^([AB]\d+[a-d]?)-[12]\.svg$/.exec(file);
    if (!match || (ids.length && !ids.includes(match[1]))) continue;
    for (const size of [96, 240]) await animate(file.slice(0, -4), size);
  }
  for (const module of ['woodland','embers','tides','frost']) {
    await require('./' + module + '.cjs').draw(ids, save);
  }
}
main(process.argv.slice(2));
