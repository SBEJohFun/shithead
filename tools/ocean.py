"""Aquaria and Void evolutions. Each glyph in a stamp is one sprite pixel."""
import math
import re
from collections import defaultdict

INK = dict(zip("kweatbgnrpsuvmf", (
    "#150f2d", "#fffdf6", "#b4faff", "#32efe3", "#039bc9", "#135a93",
    "#ffdb54", "#d58632", "#ff687d", "#ffafd8", "#ced3ff", "#b884ff",
    "#734ac3", "#fc50ba", "#492670")))
PEARL = ".kk./kwpk/kpsk/.kk."
STAR = ".w./wgw/.w."


def art(id, level, t, body):
    phase = math.tau*t if level == 3 else 0
    swing = round(math.sin(phase))
    beat = round(1-math.cos(phase))
    pixels = {}

    def put(x,y,c):
        if 0 <= x < 24 and 0 <= y < 24:
            pixels[x,y] = INK.get(c,c)

    def stamp(x,y,rows,mirror=False):
        for j,row in enumerate(rows.split("/")):
            for i,c in enumerate(row):
                if c != ".":
                    put(x+i,y+j,c)
                    if mirror:
                        put(23-x-i,y+j,c)

    def original(move=lambda x,y:(x,y), colors=None):
        for c,d in re.findall(r'fill="(#[0-9a-fA-F]+)" d="([^"]+)"',body):
            for x,y,w in re.findall(r'M(\d+) (\d+)h(\d+)',d):
                for i in range(int(x),int(x)+int(w)):
                    pt = move(i,int(y))
                    if pt:
                        put(*pt, (colors or {}).get(c,c))

    def spray(c,down=False):
        for i,x in enumerate((0,3,7,17,21,23)):
            y = (i*7+4+round(24*t)*(1 if down else -1))%24
            if (x,y) not in pixels:
                put(x,y,c if i%2 else 'w')

    if id == "B7":  # Tinti
        if level == 3:
            for i in range(4):
                z = (t+i/4)%1
                stamp(9+round(4*z*math.sin(phase+i)),14+round(z*7),
                      ".vv./vufv/fvff/.ff." if z<.75 else ".u./uvu/.v.")
            spray("u")
        original(lambda x,y:(x,y-swing) if y<15 else (x,y))
        for x,y in [(1,15),(3,17),(7,17),(5,20)]:
            stamp(x,y,'w/e',True)
        if level>=2:
            stamp(6,0,"....kkkk.../..kkwppwkk./.kwprwwrpwk/.kpwprrpwpk/..krpwwprk./...kggggk../....knnk...")
        if level==3:
            stamp(0,14,".w./wpw/.s./.../..g/...w./....p.w/.....g",True)
            stamp(7,15,".w./wpg/.s./g",True)
    elif id == "B7a":  # Tropfi
        if level==3:
            for x in range(24):
                y=round((x-11.5)**2/13)+2
                stamp(x,y,"r/g/a/u")
            spray("e",True)
        original(lambda x,y:(x,y+1) if level>1 else (x,y))
        stamp(9,7,"..eee./.ew..e/e..a.e/e...e./.eee..")
        if level>=2:
            stamp(5,1,".kkk...kkk/kwee.k.kwek/..keaak..tak/...kae..ktk/....kawwak/.....ktaak/......ktk")
        if level==3:
            stamp(8,0,"..eww../.weaew./wa.a.aw/a..wa.a/...aw../...aa")
            for i in range(6):
                z=(i/6+t)%1
                stamp(11-round(z*10),round(1+z*z*11),"w/at",True)
    elif id == "B7b":  # Perli
        if level==3:
            stamp(0,10,".k./kpk/krrk.k/.krkkrk/.krprk/kkrkk/krpk/.krk/.krk",True)
        original(lambda x,y:(x,y-beat if y<9 else y),
                 {"#12dcca":"s","#008cb2":"u","#135a93":"v","#99ffeb":"w"} if level>=2 else {})
        stamp(11,9,STAR)
        if level>=2:
            stamp(1,9-beat,"g/.gg/...ggg",True)
            stamp(3,18,"gg/..gggg/......ggg",True)
            stamp(6,4-beat,".w/..w/...w/....w",True)
        if level==3:
            stamp(3,14-beat,PEARL,True)
            spray("p")
    elif id == "B7c":  # Krabbi
        original(lambda x,y:(x,y-swing) if y<9 else (x,y))
        stamp(2,6-swing,"w..w/.ww./.tt",True)
        if level>=2:
            stamp(7,1,"....k..../...kpk.../...kgrk../kkkrgrkkk/kprgwgrrk/.krrgrrk./..krkkrrk/.kpk..kpk/.kk....kk")
        if level==3:
            stamp(0,1-swing,".k...k/kpk.kpk/krkkrrk/.krrrk/..krk",True)
            stamp(3,15,"krgk/.kprgg/.krprrgg/.kkrggggg",True)
            stamp(8,11,".kk/kwpk/kssk/.kk",True)
            for i in range(3):
                stamp(1+i*2,round(16-16*((t+i/3)%1)),".e./w.t/.t.",True)
    elif id == "B7d":  # Waldi
        original(lambda x,y: (x,y+beat) if y>=8 or x>=17 else None)
        stamp(4,0,".kkk.....kkk/kweeek.kweeek/kaataakaattak/.kkktaeatkkk/....kawatk/.....katk/.....katk/.....katk/.....katk/.....katk/.....katk")
        if level>=2:
            stamp(5,4+beat,"k....k....k/kgk.kwk.kgk/kpgkgrgkgpk/.kgggggggk/..knnnnnk")
            stamp(18,9+beat,".wwa/..ewa/..tee")
        if level==3:
            stamp(0,6+beat,"..kekk/.kwea/kwaak/.kta/.kb/ktk",True)
            stamp(2,16+beat,"aa.kak/.aatk..aa/..ktk.att/...kattk/....kkk",True)
            stamp(0,1+swing,".rp.r/rwrrr/.rr.r")
            spray("a",True)
    elif id == "B8":  # Flappi
        if level==3:
            stamp(1,15-swing,"...kkkk/..kuvvvk/.kumpmvk/kvmggmvk/kvpmvvk/kffkkk/kk",True)
            spray("u",True)
        original(lambda x,y:(x,y+swing) if x<=5 or x>=18 else (x,y))
        stamp(4,1+swing,".kkk/kwwsk/ksusk",True)
        if level>=2:
            stamp(0,9+swing,"....m/...p/..p.m/.p..m/.m...m/m....m",True)
        if level==3:
            stamp(1,17-swing,STAR,True)
            for i in range(2):
                z=(t+i*.5)%1
                stamp(7-round(6*z),round(20*z),".u/p/w",True)
    elif id == "B8a":  # Nyx
        original()
        stamp(9,6,"..ggg./.g...g/g.....g/g.....g/g.....g/.g...g/..ggg")
        if level>=2:
            stamp(0,0,"..kkk./.kwgk/kwgk/kggk/kgnk./.kggkkk/..kngggk/...kkkk",True)
        if level==3:
            closed=math.cos(phase)<-.7
            stamp(7,7,"..gggggg../.gnkkkkng./gkkkkkkkkg/.gnkkkkng./..gggggg.." if closed else
                  "..gggggg../.gwwkkwwg./gwekkeeewg/.geekkeeg./..gggggg..")
            for i in range(5):
                r=5+9*((i/5-t)%1)
                stamp(11-round(r*math.sin(i*.68)),9-round(r*math.cos(i*.68)),"g/w",True)
    elif id == "B8b":  # Rabe
        original(lambda x,y:(x,y+round(swing*(x-9)/13)))
        stamp(0,2,"kkkk/kwwsk/.kessk/..ksssk/...kkkk")
        if level>=2:
            stamp(0,0,".....kkkkk/....kwuuvk/....kufvk/kkk.kvvk/kuukvvk/.kvuvk/..kvvk/kkkvvk/kuuvk/.kvvk/..kk")
        if level==3:
            stamp(14,11+swing,"...w/.wn.nwg/..ngn")
            for x,y in [(0,13),(2,16),(5,18),(9,18),(13,17)]:
                stamp(x,y+swing,"...kk/..kuvk/.kvffk/kvffk/kffk/kk")
            stamp(0,12-swing,STAR)
            spray('u')
    elif id == "B8c":  # Orbis
        # The back of the disk is lensed up over the event horizon.
        if level == 1:
            original()
            for x in range(1,23):
                y=round(13-(x-12)*.35)
                if x<5 or x>19:
                    put(x,y+1,'v')
                put(x,y,'w' if x in (4,5,14,15) else 's')
                put(x,y+1,'m' if x<13 else 'u')
            stamp(3,4,STAR)
        else:
            final = level == 3
            for y in range(24):
                for x in range(24):
                    dx,dy=x-11.5,y-11.5
                    u,v=.949*dx-.316*dy,.316*dx+.949*dy
                    r=math.hypot(u,v)
                    angle=math.atan2(v,u)
                    pulse=math.sin(3*angle-phase)
                    c=None
                    if final and r<10.5:
                        if r<9.5:
                            c='f'
                        elif pulse>0:
                            c='v'
                    if r<8.5:
                        c='v' if v>0 else 'u'
                    if r<7.6:
                        c='u' if v>0 else 'p'
                    if r<6.7:
                        c='k'
                    if r<5.7:
                        c='#07051b'
                    if final:
                        if 8.6<r<9.6 and pulse>.25:
                            c='m' if v<0 else 'u'
                        if 7.3<r<8.3:
                            c='m' if v<0 else 'v'
                        if 6.2<r<7.3:
                            c='w' if v<0 or pulse>.65 else 'p'
                        if 5.65<r<6.2:
                            c='g' if v<0 else 'm'
                    elif 6.5<r<7.4 and v<0:
                        c='g'
                    # Foreshortened near rim, sweeping in front of the sphere.
                    line=v-(2.4-.013*u*u)
                    if abs(u)<(12.5 if final else 11):
                        hot=math.cos(.7*u-phase*2)
                        if final and abs(line)<2.0:
                            c='v' if line>0 else 'm'
                        if abs(line)<1.25:
                            c=('n' if line>0 else 'g') if final else 'm'
                        if abs(line)<.68:
                            c='w' if hot>-.35 else 'g' if final else 'p'
                    if c:
                        put(x,y,c)
            stamp(8,9,"ww...ww/ew...ew")
            if final:
                for i in range(8):
                    a=i*math.tau/8+phase
                    r=10.4+(i%3)*.65
                    for j in range(3):
                        x=round(11.5+r*math.cos(a-.10*j))
                        y=round(11.5+r*math.sin(a-.10*j))
                        if abs(.316*(x-11.5)+.949*(y-11.5))>2.6:
                            put(x,y,('wgu' if i%2 else 'pmv')[j])
                for i in range(2):
                    a=phase+i*math.pi
                    x=round(11.5+9*math.cos(a))
                    y=round(13.9-3*math.cos(a))
                    put(x,y,'w')
                    put(x,y-1,'w')
                    put(x,y+1,'w')
    elif id == "B8d":  # Falter
        if level==3:
            stamp(1,15,".kkk/.kuvk/..kvuk/..kpmk/..kvk/.kvk/kuk/kk",True)
            spray("p",True)
        original(lambda x,y:(x+beat if x<8 else x-beat if x>15 else x,y))
        stamp(6,0,".kkk/kpppk/kmpkk/.kkuk/...kuk/....kv/....kk",True)
        if level>=2:
            stamp(1+beat,5,"...g/..gpg/.gpmpg/gpmwmpg/.gpmpg/..gpg/...g",True)
        if level==3:
            stamp(3+beat,13,"..up/.upv/upvf/pvfu/vfu",True)
            stamp(3+beat,17,STAR,True)
    else:
        raise ValueError(id)

    paths=defaultdict(list)
    for y in range(24):
        x=0
        while x<24:
            c=pixels.get((x,y))
            end=x+1
            while end<24 and pixels.get((end,y))==c:
                end+=1
            if c:
                paths[c].append(f'M{x} {y}h{end-x}v1h{x-end}Z')
            x=end
    return ''.join(f'<path fill="{c}" d="{"".join(p)}"/>' for c,p in paths.items())
