"""Run from repository root with Pillow and Node sharp installed."""
from PIL import Image
import sys, json, base64, io, importlib, subprocess, re
from pathlib import Path
from xml.etree import ElementTree
root=Path('avatars')
modules=['forest','fire','nature','thunder','ocean','crystal']
def raster(svg,size):
    render.stdin.write(json.dumps([size,svg])+'\n')
    render.stdin.flush()
    return Image.open(io.BytesIO(base64.b64decode(render.stdout.readline()))).convert('RGBA')
def palette(im):
    p=im.convert('RGB').quantize(127,dither=Image.Dither.NONE)
    p.putpalette(p.getpalette() + [0] * (768 - len(p.getpalette())))
    p.paste(255,mask=im.getchannel('A').point(lambda a: 255 if a<125 else 0))
    return p
def generate(path):
    id=path.stem
    if id in ('A1', 'A3', 'B2d', 'B3b', 'B3c', 'B2a', 'B2b', 'B6a', 'B6d', 'B9'):
        return  # Their designs are maintained alongside the JS animation generators.
    pixel=id.startswith('B')
    module=modules[(int(re.search(r'\d+',id)[0])+1)//2 if pixel else 0]
    art=importlib.import_module(module).art
    header,body=path.read_text().split('>',1)
    body=body.split('</svg>')[0]
    for level in range(0 if id == 'B5d' else 1, 4):
        if id in ('A6', 'B8') and level < 3:
            continue  # Keep the existing final form, redraw the earlier looks in JS.
        name=f'{id}-{level}' if level else id
        if level in (1, 2):
            # Keep each intermediate design intact. idle.cjs adds the original poses and expressions.
            svg = header + ">" + art(id, level, 0, body) + "</svg>"
            ElementTree.fromstring(svg)
            (root / (name + ".svg")).write_text(svg + "\n")
            continue
        frames=[]
        n=16 if pixel else 12
        for i in range(n):
            svg=header+'>'+art(id,level,i/n,body)+'</svg>'
            ElementTree.fromstring(svg)
            if not i: (root/(name+'.svg')).write_text(svg+'\n')
            frames.append(raster(svg,24 if pixel else 240))
        for size in (96,240):
            images=[palette(im.resize((size,size),Image.Resampling.NEAREST if pixel else Image.Resampling.LANCZOS)) for im in frames]
            dest=root/str(size)/(name+'.gif')
            while True:
                images[0].save(dest,save_all=True,append_images=images[1:],transparency=255,disposal=2,optimize=False,duration=round(180/len(images))*10,loop=0)
                if dest.stat().st_size<150000:break
                images=images[::2]
            if level==3: assert Image.open(dest).n_frames>1, name
    print(id,flush=True)
if __name__=='__main__':
    render=subprocess.Popen(['node','tools/render.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    for path in sorted(root.glob('*.svg')):
        if '-' not in path.name and (len(sys.argv)==1 or path.stem in sys.argv[1:]):generate(path)
    render.stdin.close()
    assert render.wait()==0
    subprocess.run(["node", "tools/idle.cjs", *sys.argv[1:]], check=True)
