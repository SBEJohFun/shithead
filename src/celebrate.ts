// #85 – Sternflug nach dem Aufwerten, Feier je Avatargruppe und Aura auf der höchsten Stufe.
type Shape = "leaf" | "star" | "ghost" | "fire" | "flower" | "snow" | "bolt" | "cap" | "bubble" | "coin" | "gem";

// Schlüssel sind die Sternmotive aus starSprite(). Die Bewegung der Aura folgt der Form.
export const themes: Record<string, { title: string; shape: Shape; colors: string[] }> = {
  Waldclub: { title: "Goldene Waldlichter", shape: "leaf", colors: ["#ffce42", "#fff194", "#9df29b"] },
  Void: { title: "Sternenwirbel", shape: "star", colors: ["#ae6bff", "#f68fff", "#d6b2ff"] },
  Spuknacht: { title: "Geisterparade", shape: "ghost", colors: ["#84ffd5", "#c795ff", "#95baff"] },
  Inferno: { title: "Feuerfontäne", shape: "fire", colors: ["#ff4d33", "#ff9528", "#ffde6b"] },
  Verdant: { title: "Blütenwind", shape: "flower", colors: ["#c3ff65", "#58e48a", "#f7a0ff"] },
  Frostborn: { title: "Schneegestöber", shape: "snow", colors: ["#bcfaff", "#e2e5ff", "#94afff"] },
  Thunder: { title: "Gewitter", shape: "bolt", colors: ["#fff34b", "#fffbba", "#62cbff"] },
  Myzel: { title: "Sporenregen", shape: "cap", colors: ["#ff5356", "#ffc9bd", "#ffffa8"] },
  Aquaria: { title: "Blasenwelle", shape: "bubble", colors: ["#59fffa", "#53acff", "#8ee6ff"] },
  Relikte: { title: "Goldregen", shape: "coin", colors: ["#ffd95e", "#fff4ae", "#ff992f"] },
  "Crystal-I": { title: "Prismenlicht", shape: "gem", colors: ["#74ffff", "#f4acff", "#acbdff"] },
  "Crystal-II": {
    title: "Regenbogenexplosion", shape: "gem",
    colors: ["#ff687c", "#ffc047", "#ffff70", "#59ff9d", "#3eefff", "#987cff", "#ff77ff"],
  },
};

const masks: Record<Shape, string[]> = {
  leaf: ["0000111", "0011111", "0111211", "1112110", "1121100", "1210000", "1000000"],
  star: ["0001000", "0002000", "0012100", "1222221", "0012100", "0002000", "0001000"],
  ghost: ["0011100", "0111110", "1111111", "1311311", "1111111", "1111111", "1010101"],
  fire: ["0000100", "0001100", "0101100", "0111110", "1112111", "1122211", "0111110"],
  flower: ["0011000", "0011011", "1100011", "1112200", "0012200", "0110011", "0110011"],
  snow: ["1001001", "0101010", "0012100", "1122211", "0012100", "0101010", "1001001"],
  bolt: ["0001110", "0011100", "0111000", "1122211", "0001100", "0011000", "0110000"],
  cap: ["0011100", "0111210", "1211111", "1111121", "1111111", "0022200", "0022200"],
  bubble: ["0011100", "0120010", "1200001", "1000001", "1000011", "0100110", "0011100"],
  coin: ["0011100", "0122110", "1211311", "1211311", "1211311", "0113310", "0011100"],
  gem: ["0002000", "0022100", "0222110", "1211111", "0111310", "0011300", "0001000"],
};

const motion: Record<Shape, "rise" | "fall" | "orbit" | "flash"> = {
  fire: "rise", bubble: "rise", cap: "rise", ghost: "rise",
  leaf: "fall", snow: "fall", coin: "fall", flower: "fall",
  star: "orbit", gem: "orbit", bolt: "flash",
};

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const theme = (sprite: string) => themes[sprite] ?? themes.Waldclub;

// Dauerhafte Aura der dritten Stufe: wenige Pixel in den Gruppenfarben, nur per CSS animiert.
export function aura(sprite: string) {
  const { shape, colors } = theme(sprite);
  const box = document.createElement("i");
  box.className = "star-aura";
  box.dataset.motion = motion[shape];
  box.style.setProperty("--glow", colors[0]);
  for (let i = 0; i < 7; i++) {
    const bit = document.createElement("i");
    bit.style.setProperty("--c", colors[i % colors.length]);
    bit.style.setProperty("--x", (8 + (i * 37) % 84) + "%");
    bit.style.setProperty("--d", (-i * 0.41).toFixed(2) + "s");
    bit.style.setProperty("--a", (i * 360 / 7) + "deg");
    box.append(bit);
  }
  return box;
}

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

// Der Stern fliegt groß von links unten ein, dreht sich einmal und schlägt am Platz ein.
export async function flyStar(target: HTMLImageElement, sprite: string, shake: HTMLElement) {
  const rect = target.getBoundingClientRect();
  if (!rect.width) return;
  const art = "./avatars/stars/96/" + sprite + ".gif";
  const endX = rect.left + rect.width / 2, endY = rect.top + rect.height / 2;
  const W = innerWidth, H = innerHeight, size = Math.min(W * .55, H * .4, 340);
  const layer = document.createElement("div");
  layer.className = "fx-layer";
  const star = document.createElement("div");
  star.className = "fx-star";
  for (let i = -3; i <= 3; i++) {
    const face = new Image();
    face.src = art;
    face.alt = "";
    face.style.transform = "translateZ(" + i + "px)";
    if (Math.abs(i) !== 3) face.style.filter = "brightness(.62) saturate(1.7)";
    star.append(face);
  }
  layer.append(star);
  document.body.append(layer);
  target.style.visibility = "hidden";
  const keys: Keyframe[] = [];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100, p = t * (1.55 - .55 * t), s = t * t * (3 - 2 * t);
    const x = -size * .53 * (1 - p) + endX * p;
    const y = (H + size * .22) * (1 - p) + endY * p - Math.min(H * .25, 160) * Math.sin(Math.PI * p);
    const scale = (size * (1 - t * t) + rect.width * t * t) / 96;
    keys.push({ transform: `translate3d(${x}px,${y}px,0) perspective(1000px) scale(${scale}) rotateY(${360 * s}deg)` });
  }
  try {
    await star.animate(keys, { duration: 1250, fill: "forwards" }).finished;
  } finally {
    target.style.visibility = "";
    layer.remove();
  }
  shake.animate([[0, 0], [5, 7], [-5, -5], [4, 2], [-2, -3], [2, 1], [-1, 0], [0, 0]]
    .map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), { duration: 285 });
  target.animate([{ transform: "scale(1.75)", filter: "brightness(2)" }, { transform: "scale(.88)" }, { transform: "scale(1)" }], { duration: 310 });
  const burst = document.createElement("div");
  burst.className = "fx-layer";
  document.body.append(burst);
  const { colors } = theme(sprite);
  for (let i = 0; i < 14; i++) {
    const bit = document.createElement("i");
    bit.className = "fx-bit";
    bit.style.cssText = `left:${endX}px;top:${endY}px;background:${colors[i % colors.length]}`;
    burst.append(bit);
    const a = 2 * Math.PI * i / 14, r = i % 2 ? 34 : 58;
    bit.animate([{ transform: "translate(0,0)" }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.1)`, opacity: 0 }],
      { duration: 370, fill: "forwards", easing: "ease-out" });
  }
  await wait(380);
  burst.remove();
}

// Feier nach dem Einschlag: Pixelpartikel in Form und Farben der Avatargruppe.
export function celebrate(target: Element, sprite: string) {
  const { shape, colors } = theme(sprite);
  const stage = document.createElement("canvas");
  const g = stage.getContext("2d");
  if (!g) return Promise.resolve();
  const W = stage.width = innerWidth, H = stage.height = innerHeight;
  stage.className = "fx-layer";
  document.body.append(stage);
  const box = target.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  const { sin, cos, PI, round, max, min, random } = Math, scale = min(1, W / 520, H / 570), tau = 2 * PI;
  const particles = Array.from({ length: 94 }, (_, i) => ({ a: i * 2.39996, r: random(), z: random(), delay: random() * .23 }));
  const sprites = new Map<string, HTMLCanvasElement>();
  function stamp(type: Shape, color: string, X: number, Y: number, size: number, angle: number, compress = 1) {
    const key = type + color;
    if (!sprites.has(key)) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 13;
      const c = tile.getContext("2d")!;
      for (const pass of [0, 1]) masks[type].forEach((row, j) => [...row].forEach((v, i) => {
        if (v === "0") return;
        c.fillStyle = pass ? [color, color, "white", "#3c2053"][+v] : "#160929aa";
        c.fillRect(i + 2 + pass, j + 2 + pass, 3 - 2 * pass, 3 - 2 * pass);
      }));
      sprites.set(key, tile);
    }
    g!.save();
    g!.translate(round(X), round(Y));
    g!.rotate(angle);
    g!.scale(size * compress, size);
    g!.imageSmoothingEnabled = false;
    g!.drawImage(sprites.get(key)!, -6.5, -6.5);
    g!.restore();
  }
  return new Promise<void>(done => {
    const start = performance.now();
    function tick(now: number) {
      const t = (now - start) / 1750;
      if (t >= 1 || !stage.isConnected) {
        stage.remove();
        done();
        return;
      }
      g!.clearRect(0, 0, W, H);
      g!.save();
      g!.translate(x, y);
      g!.scale(scale, scale);
      g!.globalAlpha = .55 * (1 - t) ** 2;
      const glow = g!.createRadialGradient(0, 0, 0, 0, 0, 210);
      glow.addColorStop(0, colors[0]);
      glow.addColorStop(1, "transparent");
      g!.fillStyle = glow;
      g!.fillRect(-210, -210, 420, 420);
      if (t < .36) {
        g!.globalAlpha = .85 * (1 - t / .36);
        g!.lineWidth = 4;
        g!.strokeStyle = colors[1];
        g!.beginPath();
        g!.arc(0, 0, 14 + 165 * (1 - (1 - t / .36) ** 2), 0, tau);
        g!.stroke();
      }
      if (shape === "bolt" && t < .48) {
        for (let i = 0; i < 6; i++) {
          const phase = t - i * .047;
          if (phase < 0 || phase > .21) continue;
          g!.save();
          g!.rotate(i * tau / 6 + .3);
          g!.globalAlpha = 1 - phase / .21;
          g!.beginPath();
          g!.moveTo(5, 0);
          for (let j = 1; j <= 12; j++) g!.lineTo(j * 18, 28 * sin(j * 87 + i * 48 + Math.floor(phase * 18)));
          for (const [color, width] of [["#498aff", 8], ["#fff252", 4], ["white", 2]] as const) {
            g!.strokeStyle = color;
            g!.lineWidth = width;
            g!.stroke();
          }
          g!.restore();
        }
      }
      if (shape === "gem") {
        g!.save();
        g!.rotate(t * .7);
        for (let j = 0; j < 20; j++) {
          g!.rotate(tau / 20);
          g!.globalAlpha = .46 * max(0, 1 - t * 1.6);
          g!.fillStyle = colors[j % colors.length];
          const length = (190 + 80 * sin(j * 27)) * min(1, 7 * t);
          g!.beginPath();
          g!.moveTo(12, 0);
          g!.lineTo(length, -7);
          g!.lineTo(length * .66, 4);
          g!.fill();
        }
        g!.restore();
      }
      particles.forEach(({ a, r, z, delay }, i) => {
        const u = (t - delay) / (1 - delay);
        if (u < 0) return;
        const s = 1 - (1 - u) ** 3, dist = 60 + 220 * r;
        let X = cos(a) * s * dist, Y = sin(a) * s * dist, rot = 0, compress = 1;
        const type = i % 4 === 0 ? shape : i % 5 === 0 ? "star" : "dot";
        if (shape === "star") {
          X = cos(a + u * 4) * dist * s;
          Y = sin(a + u * 4) * dist * s * .74 - 45 * u;
          rot = u * 1.65;
        }
        if (shape === "fire" || shape === "cap" || shape === "bubble" || shape === "ghost") {
          X = cos(a) * s * dist * .82 + sin(u * 9 + a) * 19 * s;
          Y = sin(a) * s * 60 - (135 + r * 208) * u;
          if (shape === "fire") {
            Y = -(390 + z * 510) * u + 560 * u * u;
            X = cos(a) * u * (140 + r * 270);
          }
          if (shape === "ghost") rot = sin(a + u * 10) * .28;
        }
        if (shape === "leaf" || shape === "flower" || shape === "snow" || shape === "coin") {
          Y = sin(a) * s * dist * .66 - (135 + z * 250) * s + u * u * 590;
          X += sin(a + u * 8) * u * 55;
          rot = shape === "coin" ? 0 : a + u * (shape === "snow" ? 2 : 5);
          if (shape === "coin") compress = .12 + .88 * Math.abs(cos(a + u * 10));
        }
        if (shape === "gem") {
          rot = a + u * 3;
          Y += u * u * 100;
        }
        if (Math.hypot(X, Y) < 17) return;
        const color = colors[i % colors.length];
        g!.globalAlpha = min(1, (1 - u) * 3.2, u * 19);
        if (type === "dot") {
          const d = 2 + round(z * 4);
          g!.fillStyle = color;
          g!.fillRect(round(X), round(Y), d, d);
        } else stamp(type, color, X, Y, (1.6 + z * 2.3) * min(1, 6 * u, 5 * (1 - u)), rot, compress);
      });
      g!.restore();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// Ablauf nach einer erfolgreichen Aufwertung. Ohne Animation bleibt nur der neue Stern stehen.
export async function playUpgrade(target: HTMLImageElement | null, sprite: string, shake: HTMLElement) {
  if (!target || reducedMotion()) return;
  await flyStar(target, sprite, shake);
  await wait(140);
  await celebrate(target, sprite);
}
