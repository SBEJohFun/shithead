"""Generate the four material sets. Run with Python 3, NumPy and Pillow."""
from pathlib import Path
from math import sin, cos, tau
import numpy as np
from PIL import Image, ImageDraw, ImageColor

out = Path(__file__).resolve().parents[1] / "skins"
out.mkdir(exist_ok=True)
rng = np.random.default_rng(501)
N = 256
y, x = np.indices((N, N))
rand = rng.integers


def noise(width, height=None):
    """Bilinear noise with a periodic boundary in both directions."""
    u, v = x / width, y / (height or width)
    a = rng.normal(size=(int(v.max()+1), int(u.max()+1)))
    i, j = u.astype(int), v.astype(int)
    return sum(a[(j+dy) % a.shape[0], (i+dx) % a.shape[1]]
               * abs(1-dx-u+i) * abs(1-dy-v+j)
               for dx in (0, 1) for dy in (0, 1))


def rgb(color):
    return np.array(ImageColor.getrgb('#'+color), float)


def paint(base, light):
    return Image.fromarray((base + light[..., None]).clip(0, 255).astype('uint8'))


def save(name, img):
    img.resize((512, 512), Image.Resampling.NEAREST).save(
        out / (name+'.webp'), quality=91, method=6)


def stone(name, colors, gap):
    # Diagonally laid tiles, garden pavers, and hand-chipped slate.
    garden = name == 'jade'
    slate = name == 'obsidian'
    if garden:
        u, v = x + (y//32 % 2)*32, y
        size, height = 64, 32
    else:
        u, v = x+y, y-x
        size = height = 64
    a, b = u % size, v % height
    i, j = (u//size) % (N//size), (v//height) % (N//height)
    palette = np.array([rgb(c) for c in colors])
    base = palette[rand(len(colors), size=(N//size, N//height))[i, j]]
    if name == 'ancient':
        base[(i+j)%4 == 0] = rgb('a66041')
    edge = np.minimum.reduce([a, b, size-1-a, height-1-b])
    pits = noise(2) + noise(4)*.65
    edge = edge - (pits > .9) - 2*(pits > 1.65)
    light = np.where((a <= edge+3) | (b <= edge+3), 1, -1)
    grain = noise(8)*6 + noise(2)*3 + noise(1)*2 + noise(32)*9
    shade = np.round(grain/5)*5 + light*np.where(edge <= 1, 23, np.where(edge <= 3, 10, 0))
    base[edge <= 0] = rgb(gap)
    shade[edge <= 0] = grain[edge <= 0]*.5
    if garden:
        moss = noise(16) + pits*.6 - .17*edge
        base[moss > .22] = rgb('405530')
        base[moss > .76] = rgb('68823e')
        shade[moss > .22] = grain[moss > .22]+pits[moss > .22]*9
    if slate:
        shade *= .67
        veins = abs(noise(32)+noise(8)*.21+pits*.032)
        base[(veins < .045) & (noise(32) > -.18) & (edge > 0)] = rgb('947045')
        shade += np.where((veins < .16) & (edge > 0), 6, 0)
    return paint(base, shade)


def parquet():
    # Interlocking squares of four cherrywood strips with growth rings.
    flip = (x//64 + y//64) % 2 == 1
    u, v = np.where(flip, y, x), np.where(flip, x, y)
    a, b = u % 64, v % 16
    base = rgb('a95f46') + rand(-18, 19, (4, 16))[u//64, v//16, None]
    flow = np.where(flip, noise(4, 32), noise(32, 4))
    bands = np.sin(b*2.9+flow*3+np.sin(a*.075)*1.6)
    grain = np.where(flip, noise(1, 16), noise(16, 1))*5
    shade = np.round((bands*5+grain+noise(1)*2)/4)*4
    shade[(a==0)|(b==0)] -= 46
    shade[(a==1)|(b==1)] += 21
    shade[(a==63)|(b==15)] -= 16
    return paint(base, shade)


def foliage(img, blossom=False):
    draw = ImageDraw.Draw(img, 'RGBA')
    for _ in range(10 if blossom else 19):
        cx, cy = rand(12, 244, 2)
        if not blossom:
            cy = max(10, min(245, round(cy/32)*32))
        for _ in range(rand(2, 6)):
            px, py = cx+rand(-6, 7), cy+rand(-4, 5)
            angle = rng.random()*tau
            length = rand(4, 7) if blossom else rand(6, 11)
            def point(u, v):
                return (round(px+u*cos(angle)-v*sin(angle)),
                        round(py+u*sin(angle)+v*cos(angle)))
            poly = [point(0, 0), point(2, 2), point(length-2, 2),
                    point(length, 0), point(length-2, -2), point(2, -1)]
            draw.polygon([(i+1, j+2) for i, j in poly], (12, 15, 20, 90))
            draw.polygon(poly, '#dc8191' if blossom else '#2b562b')
            draw.polygon(poly[:4], '#ffccd1' if blossom else '#72a13c')
            draw.line([point(1, 0), point(length-2, 0)], '#fff1db' if blossom else '#bbcc5e')
    return img


save('jade-floor', foliage(stone('jade', ['576c59','526761','71816c','718470','66776c'], '23362b')))
save('ancient-floor', stone('ancient', ['ce9263','e2ad76','ce9862','d49b6a','c58456'], '67422d'))
save('obsidian-floor', stone('obsidian', ['302e3a','282833','383643','24232c'], '100e18'))
save('sakura-floor', foliage(parquet(), True))


def surface(color, kind):
    r = np.hypot(x-127.5, y-127.5)/128
    shade = 9 - r**2*14 + noise(32)*2.5 + noise(1)*1.5
    if kind == 'ancient':
        shade += noise(8)*3 + noise(2)*2
    if kind == 'emerald':
        shade += np.sin(y*.95 + noise(64, 8)*3)*1.6 + noise(32, 1)*2
    if kind == 'obsidian':
        shade += np.sin((x+y)*.04)*2 + noise(8)*1.6
    if kind == 'sakura':
        shade += noise(32, 1)*1.8 + np.cos((x-y)*.06)*2
    return paint(rgb(color), shade)


def sun():
    img = surface('78412b', 'ancient')
    d = ImageDraw.Draw(img, 'RGBA')
    gold, shadow = (255, 202, 112, 50), (36, 12, 4, 110)
    def radial(r, theta):
        return round(127.5+r*cos(theta)), round(127.5+r*sin(theta))
    for offset, color in [(1, gold), (0, shadow)]:
        for radius in (63, 67, 87, 90, 112):
            d.ellipse((128-radius,128-radius+offset,128+radius,128+radius+offset), outline=color)
        for i in range(32):
            a = tau*i/32
            seq = [(68,0), (76,-.065), (85,0), (76,.065), (68,0)]
            if i%2 == 0:
                seq += [(91,0), (94,-.09), (108,0), (94,.09), (91,0)]
            d.line([(u, v+offset) for u, v in [radial(r, a+b) for r,b in seq]], color)
    return img


def gems(kind):
    jade = kind == 'emerald'
    img = surface('0c513f' if jade else '292830', kind)
    d = ImageDraw.Draw(img, 'RGBA')
    ink = (186, 239, 167, 19) if jade else (238, 190, 108, 24)
    accent = (210, 241, 150, 66) if jade else (255, 194, 85, 77)
    for px in range(0, 257, 32):
        for py in range(0, 257, 32):
            if (px+py)%64:
                continue
            if jade:
                d.line([(px,py-32),(px,py+32)],ink)
                for side in (-1, 1):
                    for step in (0, 8, 16, 24):
                        d.line([(px,py+step),(px+side*(32-step),py-32+2*step)],ink)
            else:
                for r in (32, 28):
                    d.line([(px-r,py),(px,py-r),(px+r,py),(px,py+r),(px-r,py)],ink)
            if (px-128)**2+(py-128)**2 > 92**2:
                d.polygon([(px,py-5),(px+3,py),(px,py+5),(px-3,py)],accent)
    return img


def cherry():
    img = surface('944559', 'sakura')
    d = ImageDraw.Draw(img, 'RGBA')
    for py in range(0, 281, 12):
        for px in range((py//12%2)*16-32, 289, 32):
            for r in (16, 13, 10, 7, 4):
                d.arc((px-r,py-r,px+r,py+r), 195, 345, (255, 195, 176, 21))
    for px, py, size in [(21,48,13),(40,32,8),(59,24,5),(210,227,11),(229,207,8),(187,238,6)]:
        for i in range(5):
            a = tau*i/5
            d.polygon([(round(px+size*(u*cos(a)-v*sin(a))), round(py+size*(u*sin(a)+v*cos(a))))
                       for u,v in [(0,0),(.66,.36),(1,.22),(.84,0),(1,-.22),(.66,-.36)]],
                      (255, 175, 193, 91))
        d.ellipse((px-1,py-1,px+1,py+1), (255, 222, 140, 180))
    return img


save('ancient-table', sun())
save('emerald-table', gems('emerald'))
save('obsidian-table', gems('obsidian'))
save('sakura-table', cherry())
