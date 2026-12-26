"""Spuknacht and Inferno sprite layers on the original 24-pixel grid."""
from math import sin, tau

COLORS = dict(zip("kvpuwcbmgyorh", (
    "150f2d", "493287", "8851d9", "b49afd", "fffcd5", "75ffe1", "3da7ff",
    "ff83bc", "288879", "ffdc56", "ff9126", "ec4326", "99212d")))


COLORS.update(d="174054", a="10bea8", f="eaffff", e="654265", l="9974a9", z="fec78f")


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
        # Wrought iron, enamel and a living soul at the centre.
        if second:
            body = ""
            twins(3, 0,
                  ".......kk/......klk/......kvk/.....kkev/"
                  "....kklez/...klevke/..klekvkl/.kkevvkee/"
                  "kzellzzzz/.kkkddddd/.klkddddd/.kvkddddd/"
                  ".kvkddddd/.kvkddddd/.kvkddddd/.kvkddddd/"
                  ".kvkddddd/.kvkddddd/.kekddddd/.klkkdddd/"
                  "kzeelllll/kkvvveeee/.kkk..kkk")
            if final:
                twins(0, 3,
                      "..k.......kk/..z....kkezz/.kek..kllezk/.klkkkeekkkc/"
                      "..keeezkckca/..kzkkkeeezz/.klk.lk/.kvk.kk/"
                      ".kvkkze/..kzee./...kkk/..kzee/.kvkkzk/.klk.kk/"
                      ".kzk.kk/..kzekkk/..kkellzzzcc/..kezkkeeezz/..kkk..kkk")
                stamp(9+wave, 5, "...c/..ca/..a/.aca/.ca")
        else:
            twins(6, 10, 'dddddd/dddddd/dddddd/dddddd/dddddd/dddddd/dddddd/dddddd/dddddd')
        stamp(7, 9,
              ".....a/....ac..a/..a.accca/.accaafca/.accfffcc/accffcffca/"
              "ackkcckkca/ackkcckkca/.acckkcca/..aaccca")
        if final:
            rotation = wave*5
            twins(0, 2-wave, '.c/aca/.g')
    elif id == 'B1b':
        twins(4, 9, 'c/.wc/..c/.c/c')
        if second:
            twins(1, 5, '...kgk/..kgck/..kck/.ggk/kgcggc/kcg/kgg.gc/kcg.g/kgcgg/.kgc/.kcg/.kgc/kgc/kgggc/.kkgc')
        if final:
            # Keep the carved cross and face unobstructed inside the stepped arch.
            twins(1, 0, "........kkk/......kkucu/.....kluvvk/....kluv/..kkluv/.kluuv/.kvvv/.kuv/.klv/.klk/.kek/.kvk/.kvk/.kvk/.kvk/.kvk/.kek/.klk/.klv/kklluuuuuuu/kvvvvvvvvvv")
            twins(8, 3, "uuuk/uuuk/ukkk/uvcc/uuuk/uuuk/uuuk")
            twins(0, 11, ".a/..gc/g.g/.ggg/..ggc/.cg/..g...g/.ggg.gg/g..ggg")
            twins(0, 16, "..kkk./.kwfu/kwpuuk/.uwwk/..kk")
            twins(4, 18, "..wk/.wup/.uu")
            dx = round(sin(phase*3))
    elif id == 'B1c':
        twins(2, 15, 'cw/.gcw/..gcw/....g/.....c/.....w')
        if second:
            twins(0, 1, '.kk/kcu/kuk/kuk.kk/kuk.cw/kcukcg/.kccg/..kcg/..kg')
        if final:
            # Keep the open silhouette and three wisps of the previous crown.
            twins(3, 1, '...w..../..cwc..k/.kuwukuc/.kucu.cw/..ug.cup/.ucupvp/..cup/..u')
            stamp(9, 1, '..cc../.cwwc./kcuuck/.kvvk./..kk..')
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
            stamp(10, 0, '.....r/....ro/...roy/..royy/.royyo/royyyo/oyyyorr/yywyyro/ywwwyyoy/ywwwwyoyy')
            stamp(16, 3, '....r/...ro/..roy/..royy/.royyo/royyyo/oyywyy/yywwyyo')
            twins(1, 15, 'ro/roy/.royy/..rowwy/...rooyyy/....rrroo')
        if final:
            stamp(5+wave, 0, '..r/..ro/...ro/...ryo/..royyo/.roywyo/rooywwyo/oyywwwwy')
            stamp(10-wave, 2, '.....y/....oy/...oyy/..oywy/.oywwy/oywwwyy/ywwwy')
            twins(0, 6+wave, 'r/ro/roy/.roy/.royy/roywy/oywy/oyo/ro')
            twins(4, 17, 'yy/.yww/..ywww/...yyyww/....oyyy/.....roo')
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
        from phoenix import flight
        return flight(level, t)

    if final:
        # Distinct drifting fragments, moving independently from the character.
        mote = {'B1':'up','B1a':'c','B1b':'wm','B1c':'wc/c.',
                'B1d':'u/.p','B2':'y/o','B2a':'y/o','B2b':'o',
                'B2c':'u','B2d':'y/r'}[id]
        falling = id in ('B1b','B1d','B2a','B2c','B2d')
        for n in range(6):
            a = (n*.317 + t) % 1
            x = round(2 + 1.8*sin(tau*a+n))
            y = int(22*(a if falling else 1-a))
            stamp(x if n%2 else 22-x,y,mote,sparks)
    transform = f'translate({dx} {dy}) rotate({rotation} 12 12)'
    return f'<g transform="{transform}">{draw(back)}{body}{draw(front)}</g>{draw(sparks)}'
