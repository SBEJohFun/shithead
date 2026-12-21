"""Pixel artwork for the Verdant and Frostborn evolutions, on the original 24px grid."""
from collections import defaultdict
from math import sin, cos, tau
import re

INK = dict(zip("knlgdyowpribuvma", (
    "#150f2d", "#e9ff91", "#96df39", "#30b965", "#167456",
    "#ffe572", "#de7542", "#ffffff", "#ff8198", "#ca396e",
    "#d9ffff", "#66dfff", "#318fdb", "#28579c", "#8d62f4", "#64ffb7")))
INK.update(h="#764130", e="#a65c31", f="#f5ac51", c="#fffad9")
LEAF = "kkkk./knllk/klggk/.kgddk/..kkk"
BLOOM = "..kkk../.kwppk./kkpypkk/kwyyypr/kppyppr/.krprk./..kkk.."
BUD = ".kkk./kwppk/kpyrk/.krk."
ICE = "..k../.kwk./.kibk/kwibk/kibuk/kbuk./.kk.."
SNOW = "..w../.ibi./wbibw/.ibi./..w.."
NUT = "..k../.kgdk/koodk/kyok./.kk.."


def art(id, level, t, body):
    # The source SVG stores horizontal pixel runs. Repack the composed frame
    # to the same format, avoiding antialiased transforms and hidden layers.
    src, canvas = {}, {}
    for color, path in re.findall(r'fill="(#[\da-fA-F]+)" d="([^"]+)"', body):
        for x, y, width in re.findall(r'M(\d+) (\d+)h(\d+)v1h-\d+Z', path):
            for col in range(int(x), int(x) + int(width)):
                src[col, int(y)] = color
    if not src:
        raise ValueError(f"Unknown pixel format for {id}")
    if level < 3:
        t = 0
    phase = tau*t
    wave = round(sin(phase))
    hop = round(2 * max(0, sin(phase)))
    two, three = level >= 2, level == 3

    def stamp(x, y, sprite, flip=False):
        for dy, row in enumerate(sprite.split("/")):
            for dx, c in enumerate(row[::-1] if flip else row):
                if c != ".":
                    canvas[round(x)+dx, round(y)+dy] = INK[c]

    def original(dx=0, dy=0, where=lambda x,y: True):
        for (x,y), color in src.items():
            if where(x,y):
                canvas[x+dx,y+dy] = color

    def pair(x, y, sprite):
        stamp(x,y,sprite)
        stamp(24-x-max(map(len,sprite.split('/'))),y,sprite,True)

    if id == "B3":
        original(0, -hop)
        stamp(8,0, "....kk/..kknk/.knllk/kllggk/kggdk/.kkk")
        stamp(4,4-hop,".i/wb/bu")
        if two:
            pair(0,7-hop,"kkkkkk/klnllgk/.kggdddk/..kkgggdk/....kkkkk")
            stamp(10,4-hop,BUD)
        if three:
            pair(1,10-hop,LEAF)
            stamp(8,2-hop,BLOOM)
            for x in (4,17):
                stamp(x,7-hop,".w./wyw/.y.")
            stamp(20,11-hop,".i/wb/bu")

    elif id == "B3a":
        original()
        stamp(12,0,BLOOM)
        if two:
            for x, offset in [(0,wave),(19,-wave)]:
                stamp(x,3+offset, ".kkk./knlgk/klggk/kggdk/kdgdk/.kddk/..kkk",x>0)
                stamp(x,1+offset,BUD)
        if three:
            stamp(5,1,BLOOM)
            stamp(9,0,BLOOM)
            stamp(12,3,BLOOM)
            stamp(6,18,"y.y...y...y.y/.y.y.y.y.y.y./o.o.y.o.y.o.o")
            pair(2,12+wave,".k./knk/klk/kggk/.kddk/..kkk")

    elif id == "B3b":
        # The taproot emerges as the canopy thickens.
        depth = [0, 2, 1, -hop][level]
        original(0,depth)
        if not three:
            stamp(1,19 if two else 18,
                  "...kkk..........kkkk.../"
                  ".kkfoekk.....kkkooeekk./"
                  "kfeeeoooekkkkeeeehhfoek/"
                  "keehhheeeofooehhhheehhk/"
                  ".khheeehhhhhhhheehehhk./"
                  "..kkkkkkkkkkkkkkkkkkk..")
            pair(1,16, "l..l/gglg/.dg.")
        if two:
            pair(4,1+depth,"kkkkk../kwnnlkk/.klllgk/..kglgdk/...kggdk/....kddk")
            stamp(10,1+depth,"..kkk./.knllk/knllgk/klggdk/kgddk./.kdk..")
        if three:
            # Fronds sweep over the forehead without touching the eyes.
            pair(0,4-hop,"...kkkkkk.../.kknnlllgkk./knllggllllgk/klgddgggggdk/kgdkkdddddkk/kdk..kkkkk..")
            stamp(7+wave,0,"...kkkkkk../..knnnlllk./.knllgggddk/knlgddkkkdk/klgdk....kk/kkdk.......")
            pair(2,6-hop,"..kkkkkk../.knnlllgkk/knllggggdk/klgddkkdk./kdk....k../.k........")
            stamp(10,6-hop,".knllgk/knllgdk/klggdk./kgddk../.kkk...")
            stamp(5,9-hop,"ww")
            pair(3,19,".oo/e.h")

    elif id == "B3c":
        if not two:
            original()
            stamp(7,0,LEAF)
        else:
            # Rounded, shingled cupule over a warm amber nut.
            original(where=lambda x,y: y >= 12)
            stamp(6,12,"f..........f/c...........o/c...........o/f...........o/.f........o./.f........o./..f......o../...fo..oo.../.....oo...../.....kk...../......k.....")
            stamp(2,1,
                  "...........kkk......./"
                  ".........kkfek......./"
                  "........kfehk......../"
                  "......kkkfhkkkk....../"
                  "....kkffoooeeehkk..../"
                  "..kkffooeeooeeehhkk../"
                  ".kffoeefeeefeeheehhk./"
                  ".koeefoeefoeeoeehehk./"
                  "kfeoeeoeeeoeeheehhehk/"
                  "kheeeheeheeeheehhhhhk/"
                  ".kkkkkkkkkkkkkkkkkkk.")
            if three:
                stamp(2,3+wave,LEAF)
                stamp(13,0,LEAF,True)
                stamp(1,6,"..kkkkk./.knlllgk/klggddk./kddkkk../.kk.....")
                stamp(4,9,".y...y...y...y.../yfyfyfyfyfyfyfyfy")
                for i in range(2):
                    u=(t+i*.5)%1
                    stamp(1-u if not i else 18+u, 8+11*u-3*abs(sin(tau*u)),NUT)

    elif id == "B3d":
        for i in range(6):
            a = phase + i*tau/6
            stamp(9+9*cos(a),9+9*sin(a),"..kk../.kppk./kprrrk/kprrrk/.krrk./..kk..")
        original()
        if two:
            for x,y in [(10,2),(4,6),(17,6),(4,16),(17,16),(10,20)]:
                stamp(x,y,".ww./yyyy")
            stamp(9,8,".w./www/.w.")
        if three:
            for x,y in [(6,8),(15,8),(7,15),(14,15),(10,5),(10,17)]:
                stamp(x,y,".ww./wppw/.rr.")
            stamp(9+9*cos(phase-.9),9+9*sin(phase-.9),"kk..kk/kakkak/kmkkmk/.bkkb./.k..k.")

    elif id == "B4":
        original(0,-hop)
        for x in (4,8,12):
            stamp(x,20-hop,"ibi/kbk/.k.")
        if two:
            for x,y in [(2,0),(12,0),(17,2),(19,6)]:
                stamp(x,y,ICE,x>10)
        if three:
            stamp(7,0,ICE)
            stamp(5,5-hop,".yyyyy./ybimiuy/.yyuyy.")
            for i in range(5):
                u=(i/5+t)%1
                stamp(8-8*u,17-hop-u*(i+1), "wi/b.")

    elif id == "B4a":
        if three:
            pair(0,12,"....kk/...kbk/..kbbk/..kbuk/.kbvuk/.kbuvk/kibuvk/kbuvvk/kiibuk/.kkkk.")
        original()
        stamp(6,3,SNOW)
        if two:
            stamp(16,0,ICE)
            stamp(16,1,SNOW)
            stamp(17,15+wave,"..kkk../.kpppk./kprppyk/krryrpk/.kkrryk/...kkk.")
        if three:
            pair(1,7,"..kkk./.kwibk/kwibbk/kibubk/kbbuvk/.kuvk./..kk..")
            stamp(3,19,".wwwwwwwwwwwwwww/..bbbbbbbbbbbbb")
            stamp(0,1+wave,SNOW)

    elif id == "B4b":
        original()
        pair(2,7,".wi/wb./b..")
        pair(4,16,".w./wiw/.b.")
        if two:
            pair(3,0,ICE)
        if three:
            stamp(14,12,"ckk/ckk/ckk")
            pair(0,0,".kkk../kwik../kibk../kibuk./kibbbk/.kubbbk/..kvvvk/...kkk")
            for x,y in [(7,17),(10,18),(13,17)]:
                stamp(x,y,"wii/ibk/kbk/ku./.k.")
            for i in range(2):
                beat=round(1.5*sin(2*phase+i*3.14))
                stamp(2+beat if not i else 16+beat,15+beat*(1-2*i),".kkkk./kwiwik/kiiiik/kbbbuk/.kvvk./..kk..",bool(i))

    elif id == "B4c":
        original()
        pair(3,4,"..ii/.wi./ib./.i./.b./.i./.b./.i./.b./..b")
        if two:
            stamp(5,2,".kkkkkkkkkkkk./kwwwwwwwwwwwwk/iwbbmbbibbybbi/bbiyybbbpbbimb/.bb.bbib.bbb../..i..bb...b.../.....b........")
        if three:
            stamp(6,0,".kkkkkkkkkk./kwiiiiiiiibk/kiibbibuubuk/kbbbbbuuvuuk/kuuuvvvvvvvk/.kkkkkkkkkk.")
            for x in (3,9,15):
                stamp(x,0,ICE)
            scale=.23+.77*abs(cos(phase))
            canvas={(round(11.5+(x-11.5)*scale),y):c for (x,y),c in canvas.items()}
            stamp(11+9*sin(phase),10+wave,"w/i/b")

    elif id == "B4d":
        original()
        stamp(8,1,"..w.w../i.bi.bi/.bibib./wiwiwiw/.bibib./i.bi.bi/..w.w..")
        if two:
            for x,y in [(2,15),(6,18),(10,19),(14,18),(18,16)]:
                stamp(x,y,"iib/kbk/.u.")
        if three:
            for x in range(2,22):
                y=round(5+1.6*sin(.56*x+phase))
                stamp(x,y,"a/b/m/v")
            for x in (2,6,10,14,18):
                stamp(x,1+round(sin(x+phase)), ".w./.a./ibi/bmb/.v.")
            stamp(9,5,SNOW)

    else:
        raise ValueError(id)

    if three:
        # Keep the particle paths outside the central face area.
        for i in range(6):
            x = (1,4,20,22,1,21)[i] + round(sin(phase+i))
            y = int((i*3.7 + (t if id.startswith('B4') else -t)*24)%24)
            color = {'B3':'y','B3a':'p','B3b':'o','B3c':'l','B3d':'w','B4d':'a'}.get(id,'i')
            stamp(x,y, color if i%3 or y>21 else '.w./w'+color+'w/.w.')

    paths=defaultdict(list)
    for y in range(24):
        x=0
        while x<24:
            c=canvas.get((x,y))
            end=x+1
            while end<24 and canvas.get((end,y))==c:
                end+=1
            if c:
                paths[c].append(f'M{x} {y}h{end-x}v1h{x-end}Z')
            x=end
    return ''.join(f'<path fill="{c}" d="{"".join(parts)}"/>' for c,parts in paths.items())
