// Generate the selected avatars, keeping all other files untouched.
const sharp = require('sharp');
const { readdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..', 'avatars');
const frames = 12;

async function animate(name, size) {
  if (/^(A1|A3|B8|B2d)-/.test(name)) return;
  if (/^(B3d|B6c|B2)-/.test(name) || name === "B6c") {
    const { frames: poses, delay } = await require("./characters.cjs").poses(name, size);
    return save(name, size, Buffer.concat(poses), poses.length, delay);
  }
  const pixel = name.startsWith('B');
  const second = name.endsWith('-2');
  const side = pixel ? 24 : size;
  const src = await sharp(join(root, name + '.svg')).resize(side, side).ensureAlpha().raw().toBuffer();
  const points = [];
  let top = side, bottom = 0, left = side, right = 0;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const i = (y * side + x) * 4;
      if (src[i + 3] < 125) continue;
      points.push({x, y, i});
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }

  // Shift the whole sprite, including its outline. Never move a detached slice.
  const scale = size / side;
  const step = size / 24;
  const lift = Math.min(step, top * scale);
  const drop = Math.min(step, (side - 1 - bottom) * scale);
  const drift = Math.min(step, left * scale, (side - 1 - right) * scale);
  const strip = Buffer.alloc(size * size * 4 * frames);
  const glider = /^(B7|B7c|B7d|B4d)-/.test(name);
  for (let f = 0; f < frames; f++) {
    const t = f / frames;
    const wave = Math.sin(2 * Math.PI * t);
    const dx = Math.round(drift * wave * (glider ? 1 : second ? .45 : 0));
    const dy = Math.round((lift ? -lift : drop) * (.5 - .5 * Math.cos(2 * Math.PI * t)) * (glider ? .4 : 1));
    for (const {x, y, i} of points) {
      // A soft pulse on coloured pixels, a travelling glint at two stars.
      const distance = Math.abs((x + y) / (2 * side) - (1.5 * t - .25));
      const shine = second ? .42 * Math.max(0, 1 - distance * 9) : .15 * wave ** 2;
      const light = Math.max(src[i], src[i + 1], src[i + 2]) > 85 ? shine : 0;
      const r = src[i] + (255 - src[i]) * light;
      const g = src[i + 1] + (255 - src[i + 1]) * light;
      const b = src[i + 2] + (255 - src[i + 2]) * light;
      for (let v = 0; v < scale; v++) {
        let j = ((f * size + y * scale + dy + v) * size + x * scale + dx) * 4;
        for (let u = 0; u < scale; u++) {
          strip[j++] = r;
          strip[j++] = g;
          strip[j++] = b;
          strip[j++] = 255;
        }
      }
    }
  }
  return save(name, size, strip, frames, second ? 150 : 170);
}

async function save(name, size, strip, frames, delay) {
  const raw = { width: size, height: frames * size, pageHeight: size, channels: 4 };
  const gif = await sharp(strip, { raw }).gif({
    loop: 0, delay: Array(frames).fill(delay), colours: 64, dither: 0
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
  for (const file of readdirSync(root)) {
    const match = /^([AB]\d+[a-d]?)-[12]\.svg$/.exec(file);
    if (!match || (ids.length && !ids.includes(match[1]))) continue;
    for (const size of [96, 240]) await animate(file.slice(0, -4), size);
  }
}
main(process.argv.slice(2));
