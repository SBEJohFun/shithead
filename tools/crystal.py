"""Relikte and Crystal. Small pixel motifs share the base palette."""
from math import cos, sin, tau

COLORS = dict(zip("kwhgobrpvuitmse", (
    "150f2d fffdf6 fff48d ffbe45 d87830 963832 fc3867 ffa0d5 9750e6 "
    "593099 a0f9ff 46c1ed 4174c8 27e39c 126466").split()))


def art(id, level, t, body):
    full = level == 3
    a = tau*t if full else 0
    pulse = round(sin(a))
    back, front = [], []

    def sprite(x, y, rows, mirror=False, behind=False):
        for j, row in enumerate(rows.split('/')):
            for i, c in enumerate(row):
                if c == '.':
                    continue
                X = round(x)+i
                for xx in ([X, 23-X] if mirror else [X]):
                    yy = round(y)+j
                    if 0 <= xx < 24 and 0 <= yy < 24:
                        (back if behind else front).append((xx, yy, c))

    def paths(layer):
        runs = {}
        for (x,y), c in {(x,y): c for x,y,c in layer}.items():
            runs.setdefault(c, []).append(f'M{x} {y}h1v1h-1Z')
        return ''.join(f'<path fill="#{COLORS[c]}" d="{"".join(parts)}"/>'
                       for c, parts in runs.items())

    def glint(x,y,c='h',big=True):
        sprite(x-1,y-1,f'.{c}./{c}w{c}/.{c}.' if big else '.../.w.')

    def move(dx=0,dy=0,sx=1,sy=1,angle=0):
        nonlocal body
        body = (f'<g transform="translate({12+dx} {12+dy}) rotate({angle}) '
                f'scale({sx} {sy}) translate(-12 -12)">{body}</g>')

    if id == 'B9':
        # The lid and jaws are separate rows in the source.
        rise = round(1+cos(a)) if full else 0
        if rise:
            body = (f'<clipPath id="lid"><path d="M0 0H24V11H0Z"/></clipPath>'
                    f'<clipPath id="jaw"><path d="M0 11H24V24H0Z"/></clipPath>'
                    f'<g transform="translate(0 {-rise})"><g clip-path="url(#lid)">{body}</g></g>'
                    f'<g clip-path="url(#jaw)">{body}</g>')
        for x in [3,16]:
            sprite(x,5-rise,'khk/hwg/kob')
        if level >= 2:
            for x in [0,19]:
                sprite(x,8-rise,'ggg/g.o/hoo/.g./.h./ggg/g.o/hoo/.g./.h.')
            sprite(9,6-rise,'.rrr./rpwwr/.brb.')
            glint(12,6-rise,'p')
        if full:
            sprite(6,9-rise,'hhhhhhhhhh/googgggoog/.og.h.ggo./..ohhhho../...oooo...')
            for n in range(3):
                q=(t+n/3)%1
                sprite(3+n*5+4*q,10-8*4*q*(1-q),'.h./hwg/hgo/.o.')
            glint(21,3+pulse)
    elif id == 'B9a':
        for y in [6,14]:
            sprite(6,y,'.o./ohg/.o.',True)
        sprite(9,4,'..h../.hgh./oh.gho')
        sprite(9,17,'oh.gho/.hgh./..o..')
        if level >= 2:
            sprite(9,4,'..bo../.bhhg./ohwttg/bhtmmo/.bggo./..bo..')
            sprite(10,18,'ohho/oggo/.oo.')
        if full:
            body += paths(front)
            front.clear()
            move(sx=round(.3+.7*abs(cos(a)),2))
            for n in range(12):
                u=tau*n/12
                x,y=11.5+10*cos(u),12+10*sin(u)
                sprite(x-1,y-1,'.h./hgo/.o.',behind=True)
                sprite(x+1.5*cos(u),y+1.5*sin(u),'w')
            sprite(5,0,'hgo/.gg/.ho/..g/..ho/..go',True,True)
            glint(12+7*cos(a),5+4*sin(a))
    elif id == 'B9b':
        sprite(10,6,'hwhg/.hg./.go./.h.')
        sprite(11,10+int(a*4/tau)%4,'h/g')
        sprite(9,14,'..h../.hhg./hhggg')
        if level >= 2:
            sprite(4,5,'ohhg/.go./.hg./.go./.hg./ohhg/.go./.hg./.go./.hg./.go./ohhg',True)
        if full:
            sprite(0,4+pulse,'kkkkkk/kwwwwh/kiiiiw/.kwwwi/..ktww/..kiii/...kwt/....kt',True)
            for x in [4,19]:
                sprite(x-2,11,'.ggg./ghhhg/ghkhg/ghhhg/.ggg.')
                for n in range(6):
                    u=(a if x==4 else -a)+tau*n/6
                    sprite(x+3*cos(u),13+3*sin(u),'h')
            body=paths(back)+body+paths(front)
            back.clear()
            front.clear()
            move(angle=0)  # Keep the frame still. personality.cjs animates the sand.
            glint(2,18+pulse)
            glint(21,5-pulse)
    elif id == 'B9c':
        sprite(0,6,'.gggg/ghhho/hg..o/go.../og.../.oggg/..boo',True)
        if level >= 2:
            sprite(5,6,'ohhhhhhhhhhhgo/.gogggogggogo./..o...o...o..')
            for x in [6,10,14]:
                sprite(x,6,'.h./hito/.mo.')
        if full:
            sprite(6,1+pulse,'g....hh....g/hg..hwwh..gh/.ghhgrrghhg./.oggggggggo./hhhhhhhhhhhh')
            sprite(6,16,'g...ghhg...g/.hghgttghgh./..ghgmmghg../...oghhgo.../..oggggggo..')
            body+=paths(front)
            front.clear()
            move(angle=5*pulse)
            for n in range(2):
                sprite(2+n*17,2+2*cos(a+3*n),'.p./prr/.b.')
    elif id == 'B9d':
        sprite(9,6,'..h../.hih./hwtmg/.gtg./..o..')
        if level >= 2:
            # A narrow burnished rim with inset stones, below the smile.
            sprite(3,18,'ohhhhhhhh/ogooooooo/.booooooo',True)
            sprite(5,18,'hgo/gro',True)
            sprite(10,18,'ghhg/orro' if full else 'ghhg/oggo')
            sprite(5,1,'.w./whh/.o.',True)
            sprite(11,1,'wh/ho')
        if full:
            sprite(6,2,'....gg/...hhg/..hg../.hg.../hg..hg/g...go',True,True)
            sprite(9,1+pulse,'..hh../..gg../hgrrgh/hgprgh/..gg../..oo..')
            body=paths(back)+body+paths(front)
            back.clear()
            front.clear()
            move(dy=pulse)
            glint(3+2*cos(a),6-3*sin(a))
            glint(20-2*cos(a),4+3*sin(a))
    elif id == 'B10':
        glint(8,7,'p')
        sprite(5,9,'.w/w.')
        sprite(13,15,'..p/.p./p..')
        if level >= 2:
            sprite(0,4+pulse,'.i./iwt/itm/.tm/.m.',True)
            sprite(1,16-pulse,'.p./pwv/.vu',True)
        if full:
            sprite(3,1,'h......./gh....../.gh...../.ogh..../..ogh.../...oghh./....oggg',True,True)
            sprite(3,16,'....hggg/...hggo./..hgo.../.hgo..../hgo...../go......',True,True)
            for n in range(7):
                c='roghsit'[n]
                sprite(8+n,8-abs(n-3),c+'/'+c)
                phase=a+n*tau/7
                glint(11.5+10*cos(phase),11.5+10*sin(phase),c,n%3==0)
    elif id == 'B10a':
        glint(6,7,'p')
        sprite(7,5,'www')
        if level >= 2:
            # Follow the gem's bevel and overlap the edge by one pixel.
            sprite(3,11,'h./gh/oh/.gh/..gh/...gh/....gh/.....gh/......gh',True)
            sprite(10,18,'ghhg/hrrh/gprg/.go.')
        if full:
            sprite(4,0,'h......hh......h/gh....hwwh....hg/ohh..hgrrgh..hho/.ohhhgprrpghhhho./..hggggggggggh../..ohhhhhhhhhho..')
            beat=abs(sin(a*2))
            sprite(9,6,'.ww.ww./wppwppw/wprrrpw/.wrrrw./..wrw../...w...' if beat>.6 else '.pp.pp./.wrwrw./..wrw../...p...')
            for i in range(6):
                q=(t+i/6)%1
                glint(2+(i%2)*19,21-16*q,'r',i%3==0)
    elif id == 'B10b':
        sprite(1,6,'i../it./itm/itm/.tm/.tm',True,True)
        if level >= 2:
            sprite(7,2,'.i./.it/iwt/itm/.tm',True,True)
            glint(12,4,'i')
            sprite(5,7,'w/i/i',True)
        if full:
            sprite(2,1+pulse,'..i../.iw../.iwt./.itm./.itm./.itm./..tm.',True,True)
            sprite(3,15,'.i.../iwt../iitm./.itm./..itm/...tm/....m',True)
            sprite(10,16,'..w../.iwt./.itm./.itm./..m..')
            for n in range(4):
                glint(2+6*n,4+3*sin(a+n),'i',n%2==0)
    elif id == 'B10c':
        glint(12,4)
        sprite(9,5,'wh',True)
        if level >= 2:
            sprite(4,14,'h.../gh../.hgg/..oh/...g',True)
            sprite(9,17,'.ohho./ohssho/.oggo.')
        if full:
            sprite(1,0,'..h../..g../h.hg./ghgo./.oghg/..ogo/...go',True)
            sprite(0,6,'h..../gh.../.ghgg/..ogo/.ghgo/ho...',True,True)
            sprite(1,13+pulse,'.hh...../hg.gh.../h...ghhh/.....ogo',True)
            sprite(9,14,'hh..hh/.ghhg./..gg../..ho..')
            sprite(0,18+pulse,'..s.../.ss.../sse.../seesss/.eeee.',behind=True)
            body=paths(back)+body+paths(front)
            back.clear()
            front.clear()
            move(angle=4*pulse)
            sprite(10+9*cos(a),17+3*sin(a),'.hh./hwwg/hwig/.go.')
            glint(3,3-pulse)
    elif id == 'B10d':
        glint(6,6,'p')
        glint(18,16,'v')
        sprite(9,3,'wpp',True)
        if level >= 2:
            sprite(2,2,'.p../.wv./.pvu/..vu/..vu',True)
            sprite(3,16,'..vp/.vpu/vpu./vu..',True)
        if full:
            sprite(7,1+pulse,'p...p/wv..w/pvu.p/.vupp/..uvu',True)
            sprite(0,8,'p.../wvp./pvvv/.uvu',True)
            sprite(7,17,'..upp/.vuvp/pvu.p/wv..w/p...p',True)
            sprite(8,6,'...hh.../.hhwwhh./hwitmtwh/.hhwwhh./...gg...')
            if cos(a)<-.75:
                sprite(8,6,'...uu.../.uuuuuu./hhhhhhhh/.uuuuuu./...uu...')
            for n in range(4):
                glint(1+21*(n%2),5+12*(n//2)+2*sin(a+n),'p',n%2==0)
    return paths(back)+body+paths(front)
