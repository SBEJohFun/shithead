import { box, disk as puff } from "./pixels.js"

// Die Wolke sitzt über dem Anfang des alten Blitzes und leuchtet beim Einschlag auf.
function thundercloud(g: CanvasRenderingContext2D, t: number) {
  const size = Math.min(1, .2 + t * 4, (1 - t) * 2.8)
  const lit = t >= .28 && t < .52
  const colors = ["#141332", "#31345c", "#505888", "#939bc9", "#d0e7ff"]
  const lobes = [[-38,8,10],[-24,4,14],[-7,-1,18],[12,0,17],[27,6,13],[39,9,9]]
  for (let k = 0; k < colors.length; k++) {
    for (const [x,y,r] of lobes) {
      puff(g, 84 + x*size, 21 + (y-k)*size, (r-k*2)*size, colors[k])
    }
  }
  for (let j = 0; j < 5; j++) {
    const w = Math.round((39 - j*4) * size)
    box(g,84-w,27+j,2*w,2,lit ? "#69eaff" : "#343665")
  }
  if (lit) puff(g, 92, 29, 6, "#ffffd5")
}

// 18 Einzelbilder mit zusätzlichem Rand für die Druckwelle der Bombe.
export function drawBurst(g: CanvasRenderingContext2D, bomb: boolean, electric: boolean, t: number): void {
  if (t < 0 || t >= 1) return
  if (bomb && electric) {
    thundercloud(g, t)
    if (t < .28) return
    t = (t - .28) / .72
  }
  g.save()
  if (bomb) g.translate(32, 32)
  const frame = Math.floor(t * 18)
  const p = frame / 18
  const { sin, cos, round } = Math
  const heat = bomb && electric
    ? ["#20235b", "#3853ec", "#52dcff", "#ffda44", "#ffffde"]
    : ["#541539", "#d62b37", "#ff7716", "#ffdc39", "#ffffce"]

  function block(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function disk(x: number, y: number, radius: number, color: string) {
    const r = round(radius)
    for (let j = -r + 1; j < r; j += 2) {
      const w = round(Math.sqrt(r * r - j * j))
      block(x - w, y + j - 1, 2 * w, 2, color)
    }
  }

  if (!bomb) {
    // Alle Flammenzungen einer Farbschicht verschmelzen am Fuß.
    const size = Math.min(1, .45 + frame * .2, (1 - p) * 2)
    const base = 62 - 27 * p
    for (let k = 0; k < heat.length; k++) {
      for (let i = -2; i <= 2; i++) {
        const phase = i * 4 + frame * .85
        const height = size * (48 - Math.abs(i) * 9 + sin(phase) * 7 - k * 7)
        const r = size * (9 - k * 1.4)
        const x = 48 + i * size * (7 - k)
        disk(x, base, r, heat[k])
        for (let y = 0; y < height; y += 2) {
          const u = y / height
          const sway = u * size * (3 * i + 5 * sin(phase + u * 5))
          const w = Math.ceil(r * (1 - u * u))
          block(x + sway - w, base - y, 2 * w, 2, heat[k])
        }
      }
    }
  } else {
    // Flache Druckwelle auf der Tischfläche, die nach dem Einschlag aufbricht.
    const wave = 1 - (1 - p) ** 5
    if (frame > 0 && frame < 12) {
      const thickness = Math.ceil(5 - frame * .4)
      for (let i = 0; i < 200; i++) {
        if (frame > 5 && (i * 13 % 47) < (frame - 5) * 7) continue
        const a = i * Math.PI / 100
        const x = 48 + cos(a) * wave * 74
        const y = 52 + sin(a) * wave * 37
        block(x - 2, y, 4, thickness + 1, heat[2])
        block(x - 2, y, 4, thickness, heat[4])
      }
    }
    // Rauch quillt hinter dem Feuerball hervor und zerfällt in einzelne Wolken.
    const spread = 1 - (1 - p) ** 4
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5
      const x = 48 + cos(a) * spread * (33 + i % 3 * 5)
      const y = 50 + sin(a) * spread * 30 - 20 * p
      const r = round(Math.min(frame * 4, (1 - p) * (23 + i % 4 * 3)))
      disk(x, y, r, "#201833")
      disk(x, y - 1, r - 2, "#493654")
      disk(x - 1, y - r * .27, r * .6, "#786280")
      disk(x - 2, y - r * .55, r * .23, "#bd9da1")
    }
    const size = Math.min(.38 + frame * .32, 1, (12 - frame) / 8)
    for (let k = 0; k < heat.length && size > 0; k++) {
      const r = size * (27 - k * 4)
      disk(48, 48, r, heat[k])
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + .14
        const length = r * (i % 2 ? 1.45 : 2.2)
        for (let d = r * .7; d < length; d++) {
          const w = Math.ceil((length - d) * .32)
          block(48 + cos(a) * d - w, 48 + sin(a) * d - w, 2 * w, 2 * w, heat[k])
        }
      }
    }
    if (electric && frame < 10) {
      // Der Hauptblitz trifft zuerst, dann verzweigt sich die Entladung.
      const bend = frame % 2 ? 4 : -2
      const bolt = (points: number[][], width: number) => {
        for (const w of [width + 3, width + 1, width]) {
          const color = heat[w === width ? 4 : w === width + 1 ? 2 : 1]
          for (let i = 1; i < points.length; i++) {
            const [x, y] = points[i - 1]
            const dx = points[i][0] - x, dy = points[i][1] - y
            const steps = Math.max(Math.abs(dx), Math.abs(dy))
            for (let j = 0; j <= steps; j++) {
              const radius = i === 1 ? Math.min(w, 1 + Math.floor(j / 3)) : w
              block(x + dx * j / steps - radius, y + dy * j / steps - radius, radius * 2, radius * 2, color)
            }
          }
        }
      }
      if (frame >= 2 && frame < 8) {
        for (const dir of [-1, 1]) {
          bolt([[48,48],[48+dir*26,29+bend],[48+dir*23,40],
            [48+dir*48,20-bend],[48+dir*46,29],[48+dir*67,11+bend]], 1)
        }
      }
      bolt([[61+bend,-4],[35+bend,21],[60+bend,17],[48,48]], 3)
    }
  }

  for (let i = 0; i < 22; i++) {
    const a = i * 2.4
    const age = bomb ? p : (p + i / 22) % 1
    const d = bomb ? (1 - (1 - age) ** 3) * (53 + i % 5 * 5) : 16 + i % 18
    const x = 48 + cos(a) * d + (bomb ? 0 : sin(age * 8 + i) * 3)
    const y = bomb ? 47 + sin(a) * d * .82 + 14 * age ** 2 : 69 - age * 65
    const w = Math.ceil((1 - age) * (2 + i % 3) * (bomb ? 1 : 1 - p))
    if (bomb && frame < 11) {
      for (let j = 1; j <= 5; j++) {
        const trail = w * (1 - j / 6)
        block(x - cos(a) * j * w, y - sin(a) * j * w * .82, trail, trail, heat[2])
      }
    }
    block(x, y, w, w + i % 2, heat[bomb && i % 3 === 0 ? 0 : 2 + i % 3])
  }
  g.restore()
}
