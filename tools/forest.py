"""Waldclub. Alle Koordinaten beziehen sich auf die Originalzeichnung (128 × 128)."""
from math import cos, sin, tau

INK = '#231f30'
GOLD = '#ffbf38'
LIGHT = '#fff4af'
PINK = '#ff84ad'
MINT = '#78df9a'
ICE = '#78ddff'


def place(s, x=0, y=0, a=0, k=1):
    return f'<g transform="translate({x:.3f} {y:.3f}) rotate({a:.3f}) scale({k:.3f})">{s}</g>'


def pair(s):
    return s + f'<g transform="translate(128 0) scale(-1 1)">{s}</g>'


def path(d, c='none', w=3, stroke=INK):
    return f'<path d="{d}" fill="{c}" stroke="{stroke}" stroke-width="{w}"/>'


def dot(x, y, r, c, w=0):
    return f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r:.3f}" fill="{c}" stroke="{INK}" stroke-width="{w}"/>'


def leaf(x, y, a, k=1, c=MINT, vein=LIGHT):
    s = path('M0 0Q-20-9 0-28Q20-9 0 0Z', c, min(3, 4/k))
    return place(s + path('M0-3V-17l-3 4M0-9l4-4', w=2, stroke=vein), x,y,a,k)


def flower(x, y, k, c=PINK, a=0):
    petals = 'M0-7C7-20 17-6 7-3C22-2 12 13 5 6C8 20-8 20-5 6C-16 14-21-3-7-3C-18-8-4-18 0-7Z'
    return place(path(petals,c)+dot(0,0,4,GOLD,1.8)+dot(-1,-1,1.4,LIGHT),x,y,a,k)


def shine(x, y, k=1, c=LIGHT):
    return place(path('M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7Z',c,1.2,'#fff'),x,y,0,k)


def acorn(x,y,a,k):
    return place(path('M-7 0Q-7 11 0 13Q8 10 7 0Z',GOLD)
                 +path('M-9 0Q-10-12 0-9L2-13V-9Q11-9 9 0Z','#ad5528')
                 +dot(-3,4,2,LIGHT),x,y,a,k)


def art(id, level, t, body):
    """Return one still or a frame of the seamless third-stage loop."""
    mid, last = level >= 2, level == 3
    if not last:
        t = 0
    phase = tau*t
    wave, beat = sin(phase), sin(2*phase)
    back = front = dust = ''
    motion = 'translate(0 0)'
    color = GOLD
    if id == 'A1':
        front = pair(path('M13 38Q7 0 20 7L42 24L27 22L29 29L19 24Z', GOLD)
                     +path('M16 19L17 10L26 16Z',LIGHT,0))
        if mid:
            front += pair(path('M41 94Q22 100-5 77L9 76Q-2 68 0 54Q19 70 31 68L23 74Q41 75 46 86','#fff2d6')
                          +path('M28 89L9 81L21 82L16 76L36 85Z','#ffb749',0))
        if last:
            tail = (path('M0 0Q-28-8-14-40L-13-31Q5-49-5-67Q25-52 15-33L23-40Q26-9 0 0Z','#f65128',4)
                   +path('M-13-22Q3-43 0-61Q17-48 12-29L19-34Q18-17 8-13L7-25L-2-14L1-27Z',GOLD,0)
                   +path('M1-30L4-51L9-39L8-32L5-37Z',LIGHT,0))
            back = place(tail,64,92,180+9*wave,.85) + pair(place(tail,37,96,-117+9*beat,.86))
            motion = f'translate(0 {beat*2})'
            if .32 < t < .52:
                body = body.replace('<ellipse cx="87" cy="65" rx="5" ry="8" fill="#231f30" stroke="none"/>',path('M80 68q8-10 15 0',w=5))
    elif id == 'A2':
        front = pair(path('M40 23A12 12 0 1 1 25 14Q20 30 40 23Z',GOLD,2.4))
        if mid:
            front += pair(path('M20 43Q10 80 46 94Q36 105 3 81L12 80Q-2 59 20 43Z','#ecebff')
                          +path('M13 60Q13 80 30 89','#a8a6e7',2,'#938ade'))
        if last:
            color = '#b89aff'
            back = pair(path('M28 50Q-9 27-9-18L6-5L5-17L47 28Z','#573e9d',4)
                       +path('M-2-3L31 28L9 18Z','#d4afff',0))
            front += path('M46 30Q64 6 82 30Q64 57 46 30Z',GOLD)+dot(64,30,9,INK)+shine(64,30,.8+.2*beat)
            motion = f'rotate({wave*8} 64 64)'
            for i in range(5):
                a = phase+i*tau/5
                dust += shine(64+34*cos(a),29+18*sin(a),.6+.2*sin(a))
    elif id == 'A3':
        color = '#6efafa'
        front = pair(leaf(64,33,-65,.58,'#17b995'))
        if mid:
            back = pair(''.join(leaf(64,73,a,2.19,'#1ab99e') for a in range(-106,-180,-24)))
            front += pair(dot(25,60,4,'#16ae9f')+dot(17,67,3,'#16ae9f')+dot(32,64,2,'#16ae9f'))
        if last:
            front += ''.join(leaf(64,31,a*(1+.12*wave),1.25,PINK,'#ffe7f9') for a in [-66,66,-34,34,0])
            front += dot(64,27,6,GOLD,2)
            front += pair(dot(12,82,13+4*wave,'#acfff2',3)+dot(8,77,4,'white'))
            for i in range(4):
                p = (t+i/4)%1
                x,y = 99+26*p,91-73*p
                dust += dot(x,y,5-2*p,color,1.2)+dot(x-1,y-1,1.4,'white')
        else:
            front += leaf(64,31,0,1,PINK)
    elif id == 'A4':
        front = pair(leaf(24,30,-39,1.15,'#ed8131')+leaf(27,25,9,.83,GOLD))
        if mid:
            front += pair(path('M38 60L59 42L53 42L54 28L44 45L33 40Z','#343a50',0)
                         +leaf(48,42,14,.62,'#ce5825'))
        if last:
            back = pair(''.join(leaf(64,64,a+wave*3,2.72,c) for a,c in zip(
                [-98,-116,-135,-151,-169],['#b3362e',GOLD,'#cb4429','#fd8826','#e64c28'])))
            motion = f'rotate({sin(phase*3)*6} 64 64)'
    elif id == 'A5':
        front = pair(leaf(32,16,-24,.84)+leaf(23,26,-67,.68))
        if mid:
            front += pair(path('M39 32L52 20V4M51 18L41 9',w=10)+path('M39 32L52 20V4',w=5,stroke=GOLD)
                        +leaf(52,12,-52,.98)+leaf(18,30,-78,.95))
        if last:
            front += pair(flower(20,23,.82,'white')+flower(40,12,1,'#ffecdb')+shine(52,55,.8))
            front += flower(64,20,1.22,'#fff')+shine(64,46,1+.2*beat)
            motion = f'translate(0 {wave*4})'
    elif id == 'A6':
        color = PINK
        front = leaf(96,34,-38,.8)+leaf(97,32,1,.95,PINK)
        if mid:
            front += pair(flower(23,40,.9)+flower(18,56,.65,'#ffe4ee')+flower(17,94,.77))
        if last:
            back = pair(''.join(leaf(64,68,a+3*wave,2.68,c,'#fff') for a,c in zip(
                [-52,-77,-101,-126,-152],['#fd91b6','#ffccdf',PINK,'#ffccdf','#fd91b6'])))
            body = body.replace('<path fill="#fff4e8" d="M91',f'<path transform="rotate({beat*12} 92 25)" fill="#fff4e8" d="M91')
            front += flower(100,29,1.25,'#ffc4d8',10*beat)
    elif id == 'A7':
        front = leaf(64,24,-54,1.27,'#70b23c')+leaf(64,25,34,1.04)
        if mid:
            front += pair(path('M25 67L25 90L38 105L17 104L3 83L9 62Z','#985235')
                          +path('M11 75L19 96M16 73L17 80',w=3,stroke='#ffb660')
                          +leaf(23,84,-58,.98,'#88bd39'))
        if last:
            back = pair(path('M18 60L-4 30L15 0M-4 30L-11 13',w=15)
                      +path('M18 60L-4 30L15 0M-4 30L-11 13',w=8,stroke='#9c5829')
                      +leaf(6,11,45,1.16,'#92c437'))
            front += pair(acorn(8,29,17*wave,1.2))
            body = body.replace('<path fill="#fff6e2"',f'<path transform="translate(0 {3*beat})" fill="#fff6e2"')
            dust += acorn(107+7*wave,103-18*abs(beat),wave*36,.56)
    elif id == 'A8':
        color = ICE
        front = pair(path('M25 65L-2 55L9 75L-4 94L36 82L22 78Z','#deffff')
                     +path('M2 88L15 75L26 81Z','#5197ed',0))
        if mid:
            front += pair(path('M19 48L20 30L31 36L40 25L54 51L55 59Z',ICE)
                         +path('M21 45L39 30L34 44L51 53Z','#efffff',0))
        if last:
            crystal = path('M0 0L-12-34L0-63L12-34Z',ICE)+path('M0-4L-9-33L0-56Z','white',0)+path('M0-4V-36L9-34Z','#4f83e1',0)
            back = pair(''.join(place(crystal,64,65,a,1.26) for a in [-104,-124,-145,-164]))
            motion = f'translate(0 {4*wave})'
            for i in range(6):
                p = (t+i/6)%1
                dust += shine(76+p*48,99-26*p+6*sin(9*p),1-p*.6,ICE)
    elif id == 'A9':
        front = path('M46 25L57 4L73 23L61 21L57 29Z M28 39L22 12L45 22L36 25Z M72 23L94 7L91 34L84 22Z',GOLD)
        maple = path('M0 0L-20-13L-14-16L-17-26L-6-21L0-37L6-21L17-26L14-16L20-13Z','#f14e36')
        if last:
            maple += path('M0-2V-24M-10-18L0-9L10-18',w=2.6,stroke=GOLD)
            back = ''.join(place(maple,64,67,a+beat*4,2.1) for a in range(-105,106,30))
            motion = f'translate(0 {wave*2})'
        if mid:
            front += ''.join(place(maple,64,40,a+3*wave,1.18) for a in [-60,60,-30,30,0])
    elif id == 'A10':
        color = '#48f5f3'
        front = path('M76 26L70 4L101 19L124 12L108 38L86 35L104 29Z',GOLD)
        plume = path('M0 0Q-20-24 0-57Q22-36 11-27L15-26Q15-9 0 0Z','#26ddcc')
        plume += path('M-5-38L0-53L10-37L3-42Z',GOLD,0)+path('M1-6L1-34',w=3,stroke='#156a8b')
        if mid:
            front += ''.join(place(plume,56,30,a+beat*4,k) for a,k in [(110,1.31),(82,1.36),(58,1.05)])
        if last:
            back = ''.join(place(plume,66,59,a+wave*5,1.4) for a in range(64,181,20))
            motion = f'rotate({beat*6} 64 64)'
            for i in range(4):
                p=(t+i/4)%1
                dust += dot(22-17*p,79+33*p-10*sin(p*3),5-p*3,color,1)
    else:
        raise ValueError(id)

    if last:
        for i in range(8):
            p = (t+i*.375)%1
            x = (11 if i%2 else 117)+6*sin(phase+i*3)
            y = 8+p*112
            if id in ('A4','A6','A9'):
                dust += leaf(x,y,360*p+40*i,.38,color if i%3 else '#ff7058')
            else:
                dust += shine(x,128-y,.42+.45*sin(p*3.14),color)
    scale = .745 if last else .86 if mid else .94
    centered = f'<g transform="{motion}">{body}{front}</g>'
    # Leave space above Fina's antlers for the tilted poses.
    if id == 'A5' and level == 1:
        scale = .9
    pad = 64*(1-scale)
    extra = {1: 6, 2: 2}.get(level, 0) if id == 'A5' else 0
    figure = place(back + centered,pad,pad+extra,0,scale)
    return f'<g stroke-linecap="round" stroke-linejoin="round">{figure}{dust}</g>'
