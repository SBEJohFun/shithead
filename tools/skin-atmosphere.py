"""Generate the three night sets with Python 3, Pillow and NumPy."""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'skins'
N = 256
Y, X = np.mgrid[0:N, 0:N]
TAU = math.tau
rng = random.Random(1756)
r = rng.randint
pick = rng.choice


def rgb(hexcode):
    return np.array(list(bytes.fromhex(hexcode)), float)


def paint(a):
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def mix(a, b, weight):
    return a + np.clip(weight, 0, 1)[..., None] * (b - a)


def field(w, h):
    """Periodic bilinear noise, independent of Pillow resampling."""
    z = np.array([rng.uniform(-1, 1) for _ in range(w*h)]).reshape(h, w)
    u, v = X*w/N, Y*h/N
    i, j = u.astype(int), v.astype(int)
    a = z[j, i] * (1-u+i) + z[j, (i+1) % w] * (u-i)
    b = z[(j+1) % h, i] * (1-u+i) + z[(j+1) % h, (i+1) % w] * (u-i)
    return a*(1-v+j) + b*(v-j)


def save(im, name):
    OUT.mkdir(exist_ok=True)
    im = im.quantize(colors=256, dither=Image.Dither.NONE).convert('RGB')
    im.resize((768, 768), Image.Resampling.NEAREST).save(
        OUT / (name+'.webp'), lossless=True, method=6)


def wrap(im, x, y, margin):
    d = ImageDraw.Draw(im)
    for u in (x % N, x % N - N, x % N + N):
        for v in (y % N, y % N - N, y % N + N):
            if -margin <= u < N + margin and -margin <= v < N + margin:
                yield d, u, v


def glow(im, x, y, color, size):
    dist = ((X-x+128) % N-128)**2 + ((Y-y+128) % N-128)**2
    power = np.round(20*np.exp(-dist/size**2))/20
    return paint(np.asarray(im) + power[..., None]*rgb(color))


def star(im, x, y, color, size):
    for d, u, v in wrap(im, x, y, size+2):
        d.line((u-size, v, u+size, v), color)
        d.line((u, v-size-1, u, v+size+1), color)
        d.point((u, v), '#fffdee')


def aurora(base):
    # Light curtains reflected by the stone.
    a = base.astype(float)
    for k, hue in enumerate(['153860', '156068', '1d5545', '381d54']):
        phase = TAU*(X/256 + k*.062)
        chord = Y - 44*np.sin(phase) - 13*np.sin(2*phase) - k*20
        h = (chord + 128) % 256 - 128
        rays = .78 + .13*field(85, 2) + .09*field(31, 1)
        band = np.exp(-abs(h)/np.where(h>0, 7, 45))*rays
        a += rgb(hue)*np.round(16*band[..., None])/16
    return a


def ice():
    # A periodic, slightly offset Voronoi pavement with chipped edges.
    u = X + field(44, 44)*.9 + field(91, 91)*.54
    v = Y + field(44, 44)*.9 + field(91, 91)*.54
    nearest = np.full((N, N), 1e5)
    second = nearest.copy()
    slab = np.zeros((N, N, 3))
    for j in range(9):
        for i in range(6):
            x = 256*(i+.48*(j % 2))/6+r(-8, 8)
            y = 256*j/9+r(-7, 7)
            dist = np.hypot((u-x+128) % N - 128, ((v-y+128) % N-128)*1.32)
            second = np.minimum(second, np.maximum(dist, nearest))
            slab[dist < nearest] = rgb(pick(['24326b','1a2954','1b365e','233561','2b3c70']))
            nearest = np.minimum(dist, nearest)
    depth = second-nearest
    faces = np.roll(depth, 1, 0) < np.roll(depth, -1, 0)
    light = aurora(np.zeros_like(slab))
    texture = field(13, 14)*8 + field(40, 35)*4 + field(121, 92)*4
    a = slab + texture[..., None] + light*.77
    a += ((depth < 6)*np.where(faces, 12, -14))[..., None]
    a += ((depth < 3.8)*faces)[..., None]*rgb('2a3846')
    a[depth < 1.8] = (rgb('09172f')+light*.23)[depth < 1.8]
    veins = (depth < .94) & (field(7, 9) > .32)
    a[veins] = (rgb('4784a8')+light*.69)[veins]
    im = paint(a)
    for x, y in [(4, 24), (163, 62), (90, 163), (217, 213), (60, 239)]:
        im = glow(im, x, y, '114657', 16)
        for dx, dy, tilt, h in [(-6, 0, -5, 10), (0, 0, 2, 17), (6, 1, 6, 9), (0, 3, -3, 7)]:
            for d, u, v in wrap(im, x+dx, y+dy, 20):
                s, t = u+tilt, v-h
                d.polygon([(u-3,v), (s-3,t+4), (s,t), (s+3,t+4), (u+3,v), (u,v+2)], '#244476','#121d42')
                d.polygon([(u-2,v), (s-2,t+4), (s,t+1), (u,v)], '#51bcd1')
                d.line([(u,v), (s,t+3), (s+2,t+4)], '#79f7e3')
                d.line((s-2,t+4,s,t+1), '#ecffff')
    for _ in range(88):
        im.putpixel((r(0,255), r(0,255)), (120, 194, 214))
    for _ in range(14):
        star(im, r(0,255), r(0,255), '#96ecf9', r(1,2))
    save(im, 'nebula-floor')


def tuft(im, x, y, colors, size):
    for _ in range(7):
        dx, dy = r(-size, size), r(3, size+2)
        hue = pick(colors)
        for d, u, v in wrap(im, x, y, size+3):
            d.line([(u, v), (u+dx//3, v-dy//2), (u+dx, v-dy)], colors[0])
            d.line([(u, v-1), (u+dx//3, v-dy//2-1), (u+dx, v-dy-1)], hue)


def fireflies(im, points):
    for x, y in points:
        im = glow(im, x, y, '492709', 11)
        im = glow(im, x, y, 'a76715', 3)
        for d, u, v in wrap(im, x, y, 3):
            d.rectangle((u, v, u+1, v+1), '#fff4a2')
            d.point((u, v), '#fffed8')
    return im


def meadow():
    shade = .42+field(4, 4)*.4+field(21, 21)*.18
    im = paint(mix(rgb('170f20'), rgb('802d39'), shade))
    grass = ['#190f1e','#431426','#6d2131','#99343c','#c34434']
    for _ in range(2100):
        tuft(im, r(0,255), r(0,255), grass[:r(2,5)], r(4,10))
    for j in range(16):
        x = int(126+28*math.sin(TAU*j/16))
        y = 16*j
        for d, u, v in wrap(im, x, y, 60):
            a, b = u-r(43,49), u+r(43,49)
            d.rectangle((a-5,v,b+5,v+15), '#160f1c')
            d.rectangle((a,v,b,v+14), pick(['#532531','#57252b','#682e30','#462330']))
            d.line((a+1,v,b-1,v),'#a3543d')
            d.line((a,v+13,b,v+13),'#371727')
            for _ in range(21):
                p, q = r(a,b-15), r(1,12)+v
                d.line((p,q,p+r(1,14),q),pick(['#47202a','#813732','#713133']))
            for p in (a+5,b-5):
                d.rectangle((p,v+6,p+2,v+8),'#291321')
                d.line((p,v+6,p+1,v+6),'#c46e47')
        for side in (-1, 1):
            for _ in range(5):
                tuft(im, x+side*r(45,58), y+r(1,15), grass, r(6,14))
    for _ in range(58):
        x, y = r(0,255), r(0,255)
        if abs(x-126-28*math.sin(TAU*y/256)) < 56:
            continue
        for d, u, v in wrap(im,x,y,17):
            d.line((u,v,u+2,v-10,u+6,v-14),'#bb4836')
            for j in range(4):
                d.line((u+j+2,v-9-j,u+j+4,v-8-j),'#fe8c4a')
    im = paint(np.asarray(im)*(.84+field(4,3)*.33)[...,None])
    for _ in range(96):
        im.putpixel((r(0,255), r(0,255)), (241, 150, 66))
    save(fireflies(im, [(r(0,255),r(0,255)) for _ in range(26)]), 'firefly-floor')


def shore():
    # The surf meets a double row of old breakwater stones.
    pool = field(6,7)
    ripples = field(15,86)*.54 + field(8,28)*.38 + field(31,128)*.17
    x = abs(X-128) + 10*np.sin(TAU*Y/128) + field(15,25)*6
    shallows = np.exp(-abs(x-80)/23)
    water = mix(rgb('0c2046'),rgb('247c9b'), np.round((.25+pool*.25+ripples*.43+shallows*.74)*8)/8)
    water[ripples+.4*shallows > .62] = rgb('469ab6')
    water[ripples+.4*shallows > .8] = rgb('a4dada')
    foam = x + ripples*10
    water[(foam>69) & (foam<81)] = rgb('51aabb')
    water[(foam>75) & (foam<79)] = rgb('afe4dc')
    im = paint(water)
    for j in range(10):
        for i in range(-2,2):
            x = 128+32*i+16+r(-3,3)
            y = int((j+.5*(i%2))*25.6)
            a, b = 16, 13
            if abs(x-128)>32:
                a += int(math.sin(TAU*y/128)*6)+r(-3,3)
            corners = [r(2,7) for _ in range(4)]
            base = pick(['#304465','#3c5378','#31496c','#3d5070'])
            flecks = [(r(-a+4,a-5),r(-8,7),r(0,4)) for _ in range(14)]
            for d, u, v in wrap(im,x,y,32):
                l, t, right, bottom = u-a,v-b,u+a,v+b
                p,q,s,k = corners
                points = [(l,t+p),(l+p,t),(right-q,t),(right,t+q),(right,bottom-s),
                          (right-s,bottom),(l+k,bottom),(l,bottom-k)]
                for dy, shade in [(4,'#0c1a34'),(2,'#192745'),(0,base)]:
                    d.polygon([(xx,yy+dy) for xx,yy in points],shade,'#101d37')
                d.line([(l+1,t+p),(l+p,t+1),(right-q,t+1),(right-1,t+q)],'#8195ac')
                d.line([(l+1,bottom-k),(l+k,bottom-1),(right-s,bottom-1)],'#233759')
                for dx,dy,w in flecks:
                    d.line((u+dx,v+dy,u+dx+w,v+dy),'#4a6081' if w%2 else '#293e60')
    for _ in range(55):
        x,y = 128+pick([-1,1])*r(52,68),r(0,255)
        tuft(im,x,y,['#122337','#155065','#1e696c','#49938a'],r(4,9))
    for x,y in [(68,43),(179,144),(84,214),(160,76)]:
        d=ImageDraw.Draw(im)
        for offset, hue in [(1,'#231d38'),(0,'#ef8b67')]:
            for i in range(5):
                theta = i*TAU/5+.4
                d.line((x,y+offset,x+5*math.cos(theta),y+offset+5*math.sin(theta)),hue,2)
        d.point((x,y),'#ffd79a')
    for _ in range(13):
        star(im, pick([r(2,44),r(211,250)]),r(0,255),'#c5efee',1)
    save(im,'coast-floor')


def wood(warm):
    base, top = (('2d1322','77322d') if warm else ('0d1f39','21516a'))
    grain = field(6,87)*.12 + field(21,180)*.09 + field(3,8)*.16
    a = mix(rgb(base),rgb(top),.43+grain)
    for i in range(8):
        y = 32*i
        a[y:y+32] += r(-5,5)
        a[y] *= .46
        a[y+1] += 14
        a[y+31] *= .74
    im = paint(a)
    for _ in range(8):
        x,y = r(0,255),32*r(0,7)+r(8,24)
        for d,u,v in wrap(im,x,y,23):
            dark,light = ('#401929','#62262a') if warm else ('#112843','#1e415b')
            d.ellipse((u-20,v-4,u+20,v+4),outline=dark)
            d.ellipse((u-14,v-3,u+14,v+3),outline=light)
            d.ellipse((u-8,v-2,u+8,v+2),fill=dark)
    light = np.cos(TAU*(X-128)/256)*.14+np.cos(TAU*(Y-128)/256)*.15
    return paint(np.asarray(im)*(1+light[...,None]))


def compass(im):
    d = ImageDraw.Draw(im)
    for x in (29,226):
        y = 128
        for radius, color in [(20,'#638188'), (18,'#456574'), (12,'#517484')]:
            d.ellipse((x-radius,y-radius,x+radius,y+radius),outline=color)
        for j in range(8):
            t = j*TAU/8
            dx,dy = math.cos(t),math.sin(t)
            length = 13 if j%2 else 24
            tip = (round(x+length*dx),round(y+length*dy))
            for side,color in [(-1,'#33566c'),(1,'#9b987f')]:
                d.polygon([(x,y),tip,(round(x+4*dx-4*side*dy),round(y+4*dy+4*side*dx))],color)
        d.ellipse((x-3,y-3,x+3,y+3),'#c4ab80','#152c43')
    # Repeating carved wave bands along the gunwales.
    for y in [12,243]:
        for x in range(0,257,32):
            for i in range(3):
                for pen,u,v in wrap(im,x,y,24):
                    pen.arc((u-16+i*3,v-8+i*2,u+16-i*3,v+8),180,360,'#396477')
    save(im,'coast-table')


def reeds(im):
    d = ImageDraw.Draw(im)
    dots = []
    for side in (-1,1):
        for h in (-1,1):
            for i in range(10):
                length,sway = r(37,111),r(8,39)
                x = r(2,13)
                line = [(int(127.5+side*(127.5-x-sway*k*k/1024)),
                         int(127.5+h*(100-k*length/32))) for k in range(33)]
                d.line(line,pick(['#7d3331','#b35237','#933a30']))
                for j in range(8,29,6):
                    u,v = line[j]
                    d.polygon([(u,v),(u-side*4,v-h*6),(u-side*12,v-h*10),(u-side*5,v-h*8)],'#893331')
                if i%2:
                    u,v = line[-1]
                    for j in range(6):
                        d.line((u-side*j,v-h*j,u-side*j-3*side,v-h*j+h), '#cf6e39')
                    dots.append((u+r(-4,4),v+r(-7,7)))
    save(fireflies(im,dots),'firefly-table')


def sky():
    a = aurora(np.zeros((N,N,3))) + rgb('101939')
    edge = 1 - np.sin(np.pi*X/N)*np.sin(np.pi*Y/N)
    im = paint(mix(rgb('202d54'),a,.19+.75*edge)+field(100,100)[...,None]*2)
    for _ in range(360):
        x,y = r(0,255),r(0,255)
        if edge[y,x] > .53:
            im.putpixel((x,y),pick([(132,174,223),(107,138,209),(192,231,247)]))
    d = ImageDraw.Draw(im)
    for side in (1,-1):
        for radius in (9,15,23):
            x = 128+side*104
            d.line([(x,128-radius*2),(x-radius,128),(x,128+radius*2),
                    (x+radius,128),(x,128-radius*2)],'#68a8c9' if radius==15 else '#466d9c')
        for y in (82,98,158,174):
            star(im,x,y,'#b3eff0',2)
        d.polygon([(x,112),(x+3,125),(x+8,128),(x+3,131),(x,144),(x-3,131),
                   (x-8,128),(x-3,125)],'#80e1e9')
        star(im,x,128,'#fffaff',3)
    save(im,'aurora-table')


if __name__ == '__main__':
    ice()
    meadow()
    shore()
    sky()
    reeds(wood(True))
    compass(wood(False))
