"""Spuknacht and Inferno sprite layers on the original 24-pixel grid."""
from math import sin, tau

COLORS = dict(zip("kvpuwcbmgyorh", (
    "150f2d", "493287", "8851d9", "b49afd", "fffcd5", "75ffe1", "3da7ff",
    "ff83bc", "288879", "ffdc56", "ff9126", "ec4326", "99212d")))


def art(id, level, t, body):
    phase = tau*t if level == 3 else 0
    wave = round(sin(phase))
    back, front, sparks = {}, {}, {}

    def stamp(x, y, sprite, layer=front, pair=False):
        for j, row in enumerate(sprite.split('/')):
            for i, color in enumerate(row):
                if color != '.':
                    layer[x+i, y+j] = color
                    if pair:
                        layer[23-x-i, y+j] = color

    def twins(x, y, sprite, layer=front):
        stamp(x, y, sprite, layer, True)

    def draw(layer):
        paths = {}
        for (x, y), c in layer.items():
            if 0 <= x < 24 and 0 <= y < 24:
                paths.setdefault(c, []).append(f'M{x} {y}h1v1h-1Z')
        return ''.join(f'<path fill="#{COLORS[c]}" d="{"".join(d)}"/>' for c,d in paths.items())

    second, final = level >= 2, level == 3
    dx = dy = rotation = 0
    if id == "B1":
        twins(2, 4, 'k...k/kwk.kw/kuwkuc/.kuuv/..vv')
        if second:
            twins(0, 13, '...k../..kuk./.kupvv/kupvkk/kpvk/kuk/kv', back)
        if final:
            twins(0, 2+wave, '...kkk/..kuc/..kuk/.kupkkk/kupvpuuk/kpvppvvv/kpvkvppv/kvk.kvpv/kk..kvv/k...kv')
            rotation = round(180*max(0, -sin(phase))**2)
            body = f'<g transform="translate(2 2) scale(.85)">{body}</g>'
            dy = wave
    elif id == 'B1a':
        stamp(10, 8, '..g/.gc/.wcg/gwwc/gwcg/.gg')
        if second:
            twins(3, 1, 'kk/kwk/kuk/.kuck/..kvuuk/...kvv', back)
        if final:
            twins(1, 4, 'kkk/kwuk/kwuk/kwuk/kuuk/kuvuuu/.kvvvvk')
            twins(0, 1+wave, '..c/.cwc/cwcc/.cg')
            rotation = wave*7
    elif id == 'B1b':
        twins(4, 9, 'c/.wc/..c/.c/c')
        if second:
            twins(1, 5, '...kgk/..kgck/..kck/.ggk/kgcggc/kcg/kgg.gc/kcg.g/kgcgg/.kgc/.kcg/.kgc/kgc/kgggc/.kkgc')
        if final:
            twins(2, 0, '......kkgg/....ggccgg/..ggccgg/.ggcgg/.gcg/.gg', back)
            for x,y in [(0,6),(4,2),(10,0),(15,2),(19,6),(1,15),(18,15)]:
                stamp(x,y,'.kukk/kuwwu/kwpuw/.uwwk/..kk')
            dx = round(sin(phase*3))
    elif id == 'B1c':
        twins(2, 15, 'cw/.gcw/..gcw/....g/.....c/.....w')
        if second:
            twins(0, 1, '.kk/kcu/kuk/kuk.kk/kuk.cw/kcukcg/.kccg/..kcg/..kg')
        if final:
            twins(2, 1+wave, '......kuck/....kkcwwc/..kkccwwcc/.kccwwcccc/kccwcccuup/kcuccuuupp/kucuppppvv/kupvkkkvvv/kvk')
            dy = -wave
    elif id == 'B1d':
        stamp(10, 0, '..yy/.yw/yw/yw/.ywy..y/..yyyy')
        if second:
            twins(0, 10, 'kk/kuuk/kupuk/kupvkk/.kuppvv/..kvvv')
        if final:
            twins(0, 3+wave, 'k/kvk/kuvk/kpuvk/kppuvk/kvuupvk/.kvpupvk/kvvpvppv/.kvvvvp/..kkvv', back)
            dx = wave
            rotation = 10*round(sin(phase*2))
    elif id == 'B2':
        stamp(3, 4, '..r/..ro/.roy/.royy/rooyy/roywy/oywy')
        if second:
            twins(0, 2, '..kkkk/.koyyok/koyorrok/kyohkkr/kyohr/.kyooh/..krro')
        if final:
            stamp(9, wave+1, '...b/..bc/..bc.b/.bcwbc/bccwwc/bcwwwcb/.bwcbb/..b')
            dy = max(0,wave)
    elif id == 'B2a':
        twins(1, 11+wave, '.kk/kwwk/kwwk/kywwkk/.kywwwk/..kyww/..kkky')
        if second:
            twins(1, 7+wave, '..o/.oyo/owyyo/.oyo/..h')
        if final:
            twins(0, 8+wave,'kkkkkk/kywwyk/.kwwuk/.kwwuk/.kywuk/.kywukk/..kywwk/...kyyy')
            twins(0, 2+wave,'...r/..ro/.royy/roywyo/.oyyo/..oh')
            dy = -wave
    elif id == 'B2b':
        twins(4, 16, '..y/.oy/yw/.oyy/...o')
        if second:
            twins(0, 11, '.kkkk/kvpvvk/kvvvkk/kvkvk/kvkvk/kvkkk/kkkvv/kvvvk/kkk')
        if final:
            twins(0, 7, '.kkkk/.oyyyoo/kywyoory/kyrokk.ro/kohrk...y/krkyo/...ro/....r')
            for n,x in enumerate((2,11,20)):
                a = (t + n/3) % 1
                stamp(x, 6-round(5*sin(a*3.14159)), 'yo/hk', sparks)
            dy = max(0,round(sin(phase*3)))
    elif id == 'B2c':
        twins(5, 17, 'kvk.k/kkvkvk/.kkkvk/..kkk')
        if second:
            twins(2, 8, '....kkk/...kvkk/..kvkk/.kvkk/kukk/kvk/kkk/krkk/kvrkk/kkorkk/.kkryk/..kkrk/....kk')
        if final:
            twins(0, 10-wave, '.k..k/kykkok/koykyo/krhkor/kvrhhr/kvrork/kkyoyk/.kvkvk/..kkk')
            dy = wave
    elif id == 'B2d':
        twins(1, 2+wave, '..y/.yw/yw/yw/.yw/..y')
        if second:
            twins(0, 0+wave, 'k...r/kyk.oy/koykoy/kryoyw/.kroyy/k.krro/koyoro/.kryyo/..kroy')
        if final:
            twins(0, 13-wave, '....kyy/...koyy/..koyyr/.koyork/koywrk/kyprk/kyrk/krk')
            stamp(9, 15, '.ryyyr/.ryyyr/royyyo/oywwyo/oyppyo/.oyyo/..rr', back)
            body = f'<g transform="translate(2 0) scale(.833333)">{body}</g>'
            dy = -wave

    if final:
        # Distinct drifting fragments, moving independently from the character.
        mote = {'B1':'up','B1a':'c','B1b':'wm','B1c':'wc/c.',
                'B1d':'u/.p','B2':'b/c','B2a':'y/o','B2b':'o',
                'B2c':'u','B2d':'y/r'}[id]
        falling = id in ('B1b','B1d','B2a','B2c','B2d')
        for n in range(6):
            a = (n*.317 + t) % 1
            x = round(2 + 1.8*sin(tau*a+n))
            y = int(22*(a if falling else 1-a))
            stamp(x if n%2 else 22-x,y,mote,sparks)
    transform = f'translate({dx} {dy}) rotate({rotation} 12 12)'
    return f'<g transform="{transform}">{draw(back)}{body}{draw(front)}</g>{draw(sparks)}'
