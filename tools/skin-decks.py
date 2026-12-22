"""Reproducible, original pixel-art faces & backs for the Firefly deck. Midnight Shrine uses finished WebP assets."""
from pathlib import Path
from PIL import Image, ImageDraw
import random, math
OUT=Path(__file__).resolve().parents[1]/'skins'
OUT.mkdir(exist_ok=True)
W,H=100,140

def gradient(top,bottom):
    im=Image.new("RGB",(W,H)); p=im.load()
    for y in range(H):
        for x in range(W):
            t=y/(H-1)
            p[x,y]=tuple(round(a+(b-a)*t) for a,b in zip(top,bottom))
    return im

def pxstar(d,x,y,c,dark):
    d.point((x-2,y),fill=dark); d.point((x+2,y),fill=dark)
    d.point((x,y-2),fill=dark); d.point((x,y+2),fill=dark)
    d.line((x-1,y,x+1,y),fill=c); d.line((x,y-1,x,y+1),fill=c)

def frame(d,line,light):
    d.rectangle((4,4,95,135),outline=line)
    for x,y,sx,sy in ((7,7,1,1),(92,7,-1,1),(7,132,1,-1),(92,132,-1,-1)):
        d.line([(x,y+sy*12),(x,y),(x+sx*12,y)],fill=light,width=1)
        d.line([(x+sx*3,y+sy*8),(x+sx*3,y+sy*3),(x+sx*8,y+sy*3)],fill=line)
    for x,y in [(50,5),(50,134)]:
        d.polygon([(x,y-3),(x+3,y),(x,y+3),(x-3,y)],fill=light)

def blades(d, rng, ybase, x0, x1, palette, count, h):
    for _ in range(count):
        x=rng.randint(x0,x1); y=ybase+rng.randint(-3,4)
        l=rng.randint(3,h); dx=rng.randint(-5,5)
        col=rng.choice(palette)
        d.line([(x,y),(x+dx//2,y-l//2),(x+dx,y-l)],fill=col,width=rng.choice([1,1,2]))
        if l>6: d.line([(x+dx//2,y-l//2),(x+dx//2+rng.choice([-3,3]),y-l//2-3)],fill=col)

def firefly(back):
    rng=random.Random(921 if back else 927)
    im=gradient((39,20,45),(92,37,48) if back else (51,26,42))
    d=ImageDraw.Draw(im)
    if back:
        d.ellipse((63,12,82,31),fill="#edaa68")
        d.ellipse((66,13,83,29),fill="#a75b55")
        d.polygon([(0,62),(15,39),(31,48),(43,38),(61,48),(76,39),(100,59),(100,100),(0,100)],fill="#4b2943")
        d.polygon([(0,87),(20,69),(34,80),(63,61),(77,73),(100,58),(100,140),(0,140)],fill="#301e35")
        d.polygon([(41,140),(58,140),(52,102),(46,102)],fill="#75413c")
        for y in range(110,140,5):
            d.line((44-(y-110)//12,y,55+(y-110)//12,y),fill="#b66a4d")
        for y in [105,117,129]:
            blades(d,rng,y,4,40,["#512737","#6d3440","#964834","#ba6645"],36,12)
            blades(d,rng,y,60,95,["#512737","#6d3440","#964834","#ba6645"],36,12)
        for _ in range(28):
            x=rng.randrange(9,91);y=rng.choice(list(range(11,47))+list(range(99,128)))
            pxstar(d,x,y,rng.choice(["#ffec9f","#edaa62","#f6d989"]), "#a75a47")
        frame(d,"#a76459","#f0b37b")
    else:
        frame(d,"#8e5260","#d89571")
        for x0,x1,y in [(62,90,35),(9,36,128)]:
            blades(d,rng,y,x0,x1,["#633448","#794353","#9a5954"],20,16)
            for _ in range(8):
                x=rng.randint(x0,x1); yy=y-rng.randrange(6,23)
                pxstar(d,x,yy,"#d4a36a","#814c51")
    return im

for side in ["front","back"]:
    firefly(side=="back").resize((300,420),Image.Resampling.NEAREST).save(OUT/f"firefly-card-{side}.webp",lossless=True,method=6)
