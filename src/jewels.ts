import { box, disk, line } from "./pixels.js"

export function jewels(g: CanvasRenderingContext2D, element: string, t: number) {
  const { sin, cos, PI, round, min, max, abs } = Math
  const bloom = min(1, .2 + t * 3.8, (1 - t) * 2.4)
  const spread = 1 - (1 - t) ** 4
  const white = "#fffde2"
  const ink = "#271537"

  if (element === "Relikte") {
    // Doppelter Siegelring mit gegenläufigem Stern und einem wachsamen Auge.
    const gold = "#ffc338"
    const r = 66 * bloom
    const theta = t * 1.8
    for (const w of [5, 2]) {
      const color = w === 5 ? ink : gold
      for (let i = 0; i < 96; i++) {
        const a = i * PI / 48 + theta
        for (const d of [r, r * .74]) {
          line(g, 80 + d*cos(a), 80 + d*sin(a), 80 + d*cos(a+PI/48), 80 + d*sin(a+PI/48), w, color)
        }
        if (i % 6 === 0) {
          const x = 80 + .87*r*cos(a), y = 80 + .87*r*sin(a)
          line(g, x-4*bloom*cos(a), y-4*bloom*sin(a), x+4*bloom*cos(a), y+4*bloom*sin(a), w, color)
          line(g, x, y, x+4*bloom*cos(a+1), y+4*bloom*sin(a+1), w, color)
        }
      }
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4 - theta, b = a + 3*PI/4, d = .73*r
        line(g, 80+d*cos(a), 80+d*sin(a), 80+d*cos(b), 80+d*sin(b), w, w === 5 ? ink : white)
      }
    }
    const size = max(1, round(26*bloom))
    for (let x = -size; x <= size; x++) {
      const h = round((1 - (abs(x)/size)**1.4) * size * .53)
      box(g, 80+x, 78-h, 1, 2*h+5, ink)
      box(g, 80+x, 80-h, 1, 2*h+1, white)
    }
    disk(g, 80, 80, 13*bloom, gold)
    line(g, 80, 80-9*bloom, 80, 80+9*bloom, 5, ink)
    disk(g, 83, 76, 3*bloom, white)
    return
  }

  if (element === "Inferno") {
    // Erst hebt sich der Kegel, dann schießt Lava aus dem Krater.
    const rise = min(1, t / .24, (1 - t) * 3)
    const rim = round(137 - 49*rise)
    for (let y = rim; y < 138; y++) {
      const d = y - rim
      const w = round(18 + .44*d + d*d*.011 + sin(d*.6)*1.3)
      box(g, 80-w-2, y, 2*w+4, 3, ink)
      box(g, 80-w, y, 2*w, 1, "#493048")
      box(g, 80-w, y, w*.55, 1, "#925054")
      box(g, 80+w*.36, y, w*.55, 1, "#34213b")
      for (const slope of [-.64,.04,.5]) {
        const x = 80 + w*slope + round(sin(d*.26+slope)*2)
        box(g, x-3, y, 7, 1, "#381d37")
        if (d < 8 + t*76) {
          box(g, x-2, y, 5, 1, "#fb4220")
          box(g, x-1, y, 2, 1, "#ffba27")
        }
      }
    }
    for (let y = -5; y <= 5; y++) {
      const w = 20 - round(y*y*.42)
      box(g, 80-w, rim+y, w*2, 1, abs(y)>3 ? ink : abs(y)>1 ? "#ff5d13" : white)
    }
    if (t < .28) return
    t = (t - .28) / .72
    const eruption = min(1, t*6, (1-t)*3)
    const lava = ["#641633", "#f02c16", "#ff8c09", "#ffe343", white]
    for (let k = 0; k < lava.length; k++) {
      for (let i = -5; i <= 5; i++) {
        const height = 87 - 9*abs(i) + sin(i*8)*11
        const reach = 12*i + sin(i*3)*6
        const age = t * 1.4 - (abs(i)%3)*.07
        for (let j = 0; j < 19; j++) {
          const p = age - j * .038
          if (p < 0 || p > 1) continue
          const radius = (10 - k*1.9 - abs(i)*.67) * (1 - p*.5) * eruption
          if (radius < .6) continue
          disk(g, 80 + reach*p, rim - .88*height*4*p*(1-p), radius, lava[k])
        }
      }
    }
    for (let i = 0; i < 20; i++) {
      const p = (t + i*.27)%1
      const x = 80 + 66*sin(7*i)*p, y = rim - (55+25*cos(i))*4*p*(1-p)
      disk(g, x, y, 4*eruption, ink)
      disk(g, x, y-1, 3*eruption, lava[2+i%3])
    }
    return
  }

  const colors = [["#de2679","#ff95db"], ["#5636c5","#ae90ff"], ["#026db9","#58f7ff"], ["#078684","#73ffbd"]]
  function gem(x: number, y: number, size: number, hue: number) {
    const h = round(size)
    if (h < 2) return
    const [shadow, light] = colors[hue]
    for (let j = -h; j <= h; j++) {
      const w = round((h - abs(j)) * .72)
      box(g, x-w-1, y+j, 2*w+3, 1, ink)
      if (!w) continue
      box(g, x-w, y+j, w, 1, j < 0 ? white : light)
      box(g, x, y+j, w, 1, j < 0 ? light : shadow)
    }
    line(g, x-h*.66, y, x+h*.66, y, 1, white)
  }
  // Ein großer Opal zerfällt in einen Kranz aus Splittern.
  const shatter = 1 - max(0, min(1, 1.2 - 2*t)) ** 4
  for (let i = 0; i < 16; i++) {
    const a = i * PI/8 + .17
    const d = (i%2 ? 48 : 67) * shatter
    const x = 80+d*cos(a), y = 80+d*sin(a) + 35*max(0,t-.55)**2
    if (t < .56) line(g, 80, 80, x, y, 2, colors[i%4][1])
    gem(x, y, (i%2 ? 8 : 13)*bloom, i%4)
  }
  gem(80, 80, 39*min(bloom, max(0, 3-5*t)), 1)
}
