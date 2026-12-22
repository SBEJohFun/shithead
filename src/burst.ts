// 18 Einzelbilder auf dem 96 × 96 großen Pixelraster.
export function drawBurst(g: CanvasRenderingContext2D, bomb: boolean, electric: boolean, t: number): void {
  if (t < 0 || t >= 1) return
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
    // Rauch quillt hinter dem Feuerball hervor und zerfällt in einzelne Wolken.
    const spread = 1 - (1 - p) ** 4
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5
      const x = 48 + cos(a) * spread * (26 + i % 3 * 3)
      const y = 50 + sin(a) * spread * 23 - 20 * p
      const r = round(Math.min(frame * 4, (1 - p) * (18 + i % 4 * 3)))
      disk(x, y, r, "#201833")
      disk(x, y - 1, r - 2, "#493654")
      disk(x - 1, y - r * .27, r * .6, "#786280")
      disk(x - 2, y - r * .55, r * .23, "#bd9da1")
    }
    const size = Math.min(.38 + frame * .32, 1, (12 - frame) / 8)
    for (let k = 0; k < heat.length && size > 0; k++) {
      const r = size * (22 - k * 3)
      disk(48, 48, r, heat[k])
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + .14
        const length = r * (i % 2 ? 1.6 : 2)
        for (let d = r * .7; d < length; d++) {
          const w = Math.ceil((length - d) * .32)
          block(48 + cos(a) * d - w, 48 + sin(a) * d - w, 2 * w, 2 * w, heat[k])
        }
      }
    }
    if (electric && frame < 10) {
      const bend = frame % 2 ? 5 : -2
      for (const w of [5, 3, 1]) {
        block(39 + bend - w, 22 - w, 19 - bend + 2 * w, w * 2, heat[5 - w])
        for (let y = 0; y < 49; y++) {
          const x = y < 22 ? 55 + bend - y * .72 : 48 + (49 - y) * .35
          block(x - w, y, w * 2, 1, heat[5 - w])
        }
      }
    }
  }

  for (let i = 0; i < 22; i++) {
    const a = i * 2.4
    const age = bomb ? p : (p + i / 22) % 1
    const d = bomb ? (1 - (1 - age) ** 3) * (32 + i % 5 * 3) : 14 + i % 13
    const x = 48 + cos(a) * d + (bomb ? 0 : sin(age * 8 + i) * 3)
    const y = bomb ? 47 + sin(a) * d * .82 + 14 * age ** 2 : 65 - age * 61
    const w = Math.ceil((1 - age) * (2 + i % 3) * (bomb ? 1 : 1 - p))
    block(x, y, w, w + i % 2, heat[bomb && i % 3 === 0 ? 0 : 2 + i % 3])
  }
}
