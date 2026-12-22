import { box, disk, line } from "./pixels.js"

export function jewels(g: CanvasRenderingContext2D, element: string, t: number, originY: number) {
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
    // Nur der große Meteor trifft. Die anderen ziehen auf parallelen Bahnen vorbei.
    const bottom = g.canvas.height - originY
    for (const [endX, start, radius, main] of [
      [16, 0, 7, false], [84, .09, 6, false], [32, .18, 8, false],
      [112, .29, 7, false], [80, .16, 17, true],
    ] as const) {
      const progress = (t - start) / (main ? .32 : .54)
      if (progress < 0 || progress > 1) continue
      const distance = originY + radius + (main ? 84 : bottom+radius*6)
      const drift = main ? 55 : 44
      const slope = drift / distance
      const x = endX + (1-progress) * drift
      const y = -originY - radius + progress * distance
      // Mehrfarbiger Feuerschweif mit versetzten Zungen.
      for (const [layer,color] of ["#9d1c32", "#ff5213", "#ffbf1b", white].entries()) {
        for (let j = 0; j < 20; j++) {
          const d = j*radius*.24
          const w = radius*(1-j/20)*(1.26-.26*layer+.13*sin(j*4+t*46))
          const px = x+d*slope+sin(j*.5+t*25)*j*.12
          disk(g, px, y-d, w, color)
        }
      }
      for (const side of [-1,1]) {
        const d = radius*(2.5+.6*sin(40*t+side))
        line(g,x+side*radius,y,x+d*slope+side*radius*1.3,y-d,3,"#ff8624")
        disk(g,x+d*slope+side*radius*1.4,y-d-5,2,"#ffde65")
      }
      disk(g, x, y, radius, ink)
      disk(g, x+1, y-2, radius*.84, "#873539")
      disk(g, x+2, y-3, radius*.65, "#f35b22")
      disk(g, x-radius*.25, y+1, radius*.54, "#51283b")
      disk(g, x+radius*.42, y-radius*.42, radius*.21, "#ffde61")
    }
    if (t < .48) return
    const age = (t - .48) / .52
    const scale = min(1, .35+age*4, (1-age)*4)
    // Aufgebrochener Rand um eine dunkle Mulde mit glühenden Rissen.
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4
      const dx = cos(a)*scale, dy = sin(a)*scale*.61
      const d = 56 + i%4*5
      line(g, 80+dx*38, 85+dy*38, 80+dx*d, 85+dy*d, 4, ink)
      line(g, 80+dx*38, 85+dy*38, 80+dx*(d-4), 85+dy*(d-4), 2, "#f7561c")
    }
    for (let i = 0; i < 40; i++) {
      const a = PI*i/20
      const x = 80+cos(a)*(42+3*sin(i*7))*scale, y = 85+sin(a)*(24+3*cos(i*4))*scale
      const r = (6+i*7%8)*scale
      disk(g,x,y,r,ink)
      disk(g,x,y-2,r*.75,"#82403f")
      disk(g,x,y-4,r*.48,i%3 ? "#d56232" : "#ffb040")
    }
    for (let j = -21; j <= 21; j++) {
      const w = round(39*scale*Math.sqrt(1-(j/22)**2))
      box(g,80-w,84+j*scale,2*w,2,"#fd5414")
      box(g,80-w+2,84+j*scale,2*w-4,2,j < -13 ? "#602338" : "#21152c")
    }
    for (let i = 0; i < 10; i++) {
      const a = i*2.4
      const x = 80+cos(a)*36*scale, y = 85+sin(a)*19*scale
      line(g,x,y,x-13*scale*cos(a+.35),y-6*scale*sin(a),2,"#ca3419")
    }
    if (age < .28) {
      disk(g,80,82,32*(1-age/.28),"#ff9b18")
      disk(g,80,82,24*(1-age/.28),white)
    }
    // Der glühende Kern bricht auseinander. Alle Stücke bleiben bis zum Ende in der Mulde.
    const fall = min(1, age/.52)
    for (const [dx,dy,size,lift] of [
      [-15,-6,9,23],[8,-7,8,31],[24,1,6,16],[-26,4,5,12],
      [-3,2,11,8],[13,9,6,19],[-14,10,5,15],
    ]) {
      const x = 80 + dx*(.32+.68*fall)*scale
      const y = 84 + dy*(.35+.65*fall)*scale - lift*4*fall*(1-fall)
      const r = size*scale
      for (let row = -round(r); row <= r; row++) {
        const w = round(r - max(0,abs(row)-r*.38)*.7)
        const left = x-w-round(row*.24)
        box(g,left-1,y+row,2*w+2,1,ink)
        box(g,left,y+row,2*w,1,row < -r*.46 ? "#ff8c35" : "#893e42")
        if (row > -r*.3) box(g,left,y+row,w*1.6,1,"#4c283a")
      }
      line(g,x-r*.4,y-r*.6,x+r*.16,y-r*.23,2,fall < 1 ? "#ffdb65" : "#f86b23")
    }
    for (let i = 0; i < 24; i++) {
      const a = i*2.4
      const x = 80 + cos(a)*70*(1-(1-age)**3)
      const y = 84 + sin(a)*age*55 - (26+i%5*10)*4*age*(1-age)
      disk(g,x,y,(1-age)*(3+i%4),ink)
      disk(g,x,y-1,(1-age)*(2+i%4),i%2 ? "#ff7523" : "#ffe963")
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
