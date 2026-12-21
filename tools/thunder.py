"""Thunder and Myzel upgrades. One tile character is a source pixel."""
from math import cos, sin, tau

COLORS = dict(k='150f2d', w='fffde6', y='ffe132', o='fba813', c='c06618',
              a='65f2cd', b='61caff', s='c6eaff', n='5462a0', p='ad84ff',
              v='57449f', r='f64a44', f='ff8660', d='942447', g='37b375',
              l='beff61', h='fff89b', m='ff97bc', u='182e63', i='2c53a4')


def tiles(x, y, pattern, flip=False):
    runs = {}
    for j, row in enumerate(pattern.split('/')):
        for i, key in enumerate(row[::-1] if flip else row):
            if key != '.':
                runs.setdefault(key, []).append(f'M{x+i} {y+j}h1v1h-1Z')
    return ''.join(f'<path fill="#{COLORS[k]}" d="{"".join(parts)}"/>' for k, parts in runs.items())


def move(body, x=0, y=0, scale=1):
    return f'<g transform="translate({x} {y}) scale({scale})">{body}</g>'


def art(id, level, t, body):
    if id == "B5d":
        return lynx(level, t)
    elite = level == 3
    mid = level >= 2
    t = t if elite else 0
    wave = sin(t*tau)
    beat = round(wave)
    pulse = round(cos(t*tau))
    front = behind = ''
    if id == 'B5':
        front += tiles(8, 2, '....ww/...ww/..ww/.ww/ww') + tiles(10, 7, '.w./whw/.w.') + tiles(5, 6, '...w/..ww/.ww/w')
        if mid:
            wing = '...kk/..kwk/.kwyk/kwyokk/kyyyyk/kkoyk/.kyk/.kk'
            for i in (0, 1):
                behind += tiles(18*i, 3+beat*(1-2*i), wing, not i)
            front += tiles(13, 16, '...kk/..kyk/.kyokk/kyyyyk/kkoyk/.kyk/.kk')
        if elite:
            body = move(body + front, 2+round(sin(t*2*tau)), 4, .82)
            front = tiles(5,1,'.kk..kkkk..kk./ksskkwwwskkssk/ksnsssssnnssnk/.knnnvnnnnvnk./..kkkykkkykk./....kyk.kyk')
            for x in (4,17):
                front += tiles(x, 5, 'w./.y/ww/y.' if pulse else '.w/y./ww/.y')
    elif id == 'B5a':
        front += tiles(7, 6, 'kkkkkkkkkk/kggggggggk/kaaaaaaaak/kkkkkkkkkk')
        front += tiles(8, 7, 'l' * (2+int(t*7) if elite else 8))
        if mid:
            front += tiles(10, 2, 'hfooc/foocc/occcc') + tiles(10, 17, '.h./hwh/.h.')
            front += tiles(7, 10, 'co' * 5)
        if elite:
            behind += tiles(0, 3, '..kkk/.kookk/kwhoyyk/kyyyoyk/kyyyoyk/koyooyk/kccooyk/kccooyk/.kccck/..kkk')
            for i in (0, 1):
                front += tiles(17*i, 8+i+beat, 'kk...../kbkkkk./ksbbssk/kbkkkk./ksbak../.kkbk../...kk..',bool(i))
            front += tiles(7+round(t*8),0,'.w./ywy/.w.')
    elif id == 'B5b':
        front += tiles(4,2,'.kkk./kwhyk/kyook/.kkk./..ck')
        if mid:
            front += tiles(8,11,'aa....aa/ws....ws/ab....ab/aa....aa')
            front += tiles(9,18,'nabban')
        if elite:
            front += tiles(9,0,'..kkk../.kawwk./.kabbk./kkssskk/.kcnck./kkssskk/.kcnck./kkssskk')
            for i in (0,1):
                front += tiles(19*i,11+beat,'..kk./.ksbk/kccck/kswbk/kccck/kswbk/kccck/.kbk./..k..',bool(i))
                front += tiles(16*i,3,'......ww/....ww../.....w../...ww.../..w...../...w..../..w...../..w.....' if beat>=0 else '......wa/.....w../....w.../.....w../...ww.../.ww...../..w...../..w.....',bool(i))
    elif id == 'B5c':
        body = body.replace('#a895dc','#7761aa')
        front += tiles(3,8,'ohhh..........hhho') + tiles(3,16,'oyyyyyyyyyyyyyyyyo')
        if mid:
            front += tiles(8,17,'..kyyyk/.kwhyk/kyyykk/kkoyk/.kyk/.kk')
            front += tiles(4,14,'pnp..p......p.pn')
        if elite:
            behind += tiles(2,0,'......rrrrrrrr....../....rrooohhooorr..../...royyyyyyyyyyor.../..royggggggggggyor../.roygbbbbbbbbbbgyor./.oygbppppppppppbgyo./roygbp........pbgyor/oygbp..........pbygo')
            for i in range(7):
                front += tiles(1+i*3,17+int((t*8+i*3)%6),'s/b' if i%2 else 'w')
            if pulse>=0:
                front += tiles(10,17,'..www/.ww./wwww/..w./.w../w...')
    elif id == 'B6':
        front += tiles(5,3,'...w....../..ww..aww./.ww...www./ww.....wa.') + tiles(9,9,'...a./..awa/.awww/..wa')
        if mid:
            for x in (1,18):
                front += tiles(x,11+beat,'.kkk./kwwrk/krfrk/.kwk./.kyk./..k..')
        if elite:
            body = move(body,0,beat)
            front += tiles(1,10+beat,'...a.....ww........a../.aggggaaawwaaaaagggga./kaawwaaawwaaawwwaaawak/.kvvpvvpvvpvvpvvpvvvk./..kp.p.v.p..p.v.p.pk../...a.a...a..a...a.a/.....a..........a')
            for i in range(7):
                front += tiles(2+3*i, int((i*3-10*t)%10), 'w' if i%2 else 'a')
    elif id == 'B6a':
        front += tiles(17,14,'.kkk./kfrwk/krwrk/.kwk./.kyk.')
        if mid:
            front += tiles(4,0,'.kk./klgk/kagk/.kgk/..kgk/...kk')
            front += tiles(6,16,'glg.....glg/.g.......g./..g.....g..')
        if elite:
            front += tiles(7,0,'..kk...kk../.kyk.k.kyk./.koykykyok./.kyywayyyk./.kcooyoock.')
            front += tiles(0,6+beat,'.kkk./.kwk./.kwk./.kwk./.kak./.kak./.kak./.kak./.kak./.kak./kywyk/.kok.')
            for i in range(5):
                front += tiles((i*3)%6, int((5*i-t*9)%10), 'a' if i%2 else 'h')
    elif id == 'B6b':
        for i in (0,1):
            front += tiles(3+14*i,6,'.w./wyw/.w.') + tiles(4+13*i,14,'.a./awa/.a.')
            if mid:
                front += tiles(5+i*9,0,'.kkk./kwmrk/kfrwk/.kyk.')
            if elite:
                front += tiles(1+15*i,4+beat,'..ww.../.wpma../.wmpva./.apvva./..vva../...ag../....a..',bool(i))
                front += tiles(2+14*i,14-beat,'..kaa./.kawpk/kappvk/.avvk./..ak..',bool(i))
        if elite:
            body = move(body+front,0,beat)
            front = ''.join(tiles(8+i*2+beat,18+int((t*5+2*i)%6),'a' if i%2 else 'h') for i in range(5))
    elif id == 'B6c':
        front += tiles(1,9,'..llgg..lg.../glgggllgggglg/gg.g.g...g.gg/.g...g.....g')
        if mid:
            front += tiles(4,1,'..kkk../.kwfrk./kwrrwrk/krwrdrk/.kccck./.kyhyk./.kyhyk./.kccck.')
        if elite:
            for x,y in ((0,3),(10,2)):
                front += tiles(x,y,'..k../.krk./kwrrk/krdrk/.kck./.kyk./.kck.')
            front += tiles(4,12,'kkkkk/khyok/khyok/kkkkk' if pulse>=0 else 'kkkkk/knvck/knvck/kkkkk')
            front += tiles(15,4+beat,'.kkk./khyok/khyok/.kkk.')
            for i in range(4):
                angle=tau*(t+i/4)
                front += tiles(15+round(6*cos(angle)),5+round(4*sin(angle)),'l')
            return move(body+front,beat,0)
    elif id == 'B6d':
        front += tiles(3,13,'v...v....v...v/p...p....p...p')+tiles(5,16,'pp.pp.pp.pp.pp') + tiles(0,11,'vppv................vppv')
        if mid:
            front += tiles(7,7,'kkk....kkk/kwlk..klwk/kkk....kkk')
            for i in (0,1):
                front += tiles(i*19,3,'kk.../klk../.kgk./..kkk',bool(i))
        if elite:
            for i in (0,1):
                front += tiles(i*16,13+beat,'.kkk..../klagk.../kgkkk.../kgk...../kgk...../.kgk..../.kggkkk./..kallgk/...kkkk.',bool(i))
                if beat>0:
                    front += tiles(2+i*14,13,'dddddd/wppwpp/ppwppw')
            for i in range(7):
                front += tiles(1+3*i, int((i*4-12*t)%10), 'l' if i%2 else 'a')
    else:
        raise ValueError(id)
    return behind+body+front

def lynx(level, t):
    """Mirrored ear tufts, cheek ruffs and fangs on a thunder lynx."""
    def pair(x, y, tile):
        width = len(tile.split('/')[0])
        return tiles(x, y, tile) + tiles(24-x-width, y, tile, True)

    face = pair(0, 0, '/'.join([
        '............',
        '............',
        '..k.........',
        '..ku........',
        '..kukk......',
        '..kuyyk...kk',
        '..kyuoykkkyy',
        '..kyimoyyhhy',
        '..kyiimyhyyo',
        '..kyooyyyyou',
        '...kyyyoyyyo',
        '...kyykkkyyy',
        '..koyykwkyyy',
        '..kuyyubuyyy',
        '.kuiyykkkyhh',
        '..koymmhhwwk',
        '.kkhhyhhwwwk',
        '..kuwhhwwkkw',
        '...kkowwwwww',
        '.....kkhwhhh',
        '.......kkkoo',
        '..........kk',
    ]))
    if level >= 1:
        face += pair(0, 0, 'k...../ku..k./.kuuk./.kiyk./..kyyk/..kyyy')
        face += pair(0, 12, '....ou/.kuuu./kuib../.bbuu./..uyy./.uy...')
        face += tiles(10, 5, '..kk./.kuyk/kuyy./.yyu./..yu./.yu..')
    if level >= 2:
        face += pair(0, 12, 'kk..../kykk../.kyyk./..kyyk/kkoyyh/khyhww/.khwwu/..kuui/..kiiy/.kuyyo/..kkku/.....k')
        face += pair(6, 16, '.ukk./.kwwk/.kswk/.kuwk/..kk.')
        face += pair(4, 9, 'uyyy./.uuuy/..kkk')
        face += tiles(9, 2, '...kkk/..kyyk/.kyyk./kyyyyk/kkwyk./.kyk../.kk...')
    if level == 3:
        face += pair(6, 16, '.ukk./.kwwk/.kswk/.kswk/.kswk/..kwk/..kk.')
        face += pair(0, 7, 'k...../kik.../kbyk../.kyyk./..kbyk/.kbyy./kbyyu./.wui../..iib./...uwb')
        face += pair(0,0,'kk.../kyk.k/.kyky/.kbyy/..kwy')
        face += pair(8, 3, '...k/..ku/.kuu/kuuy/kiby/.kuy/..ky')
        face += tiles(9,0,'....kk/...kwk/..kwyk/.kwyk./.kyykk/kwyyyk/.kwyk./.kyk../.kk...')
        for i in range(2):
            arc = ('...bwwb./..w....w/...wb.../.bw...../w.......',
                   '..b...bw/...wwb../..w...../..wb..../bw......',
                   '.wwb..bw/w...ww../..w...../.w....../w.......')[int(t*12+i)%3]
            face += tiles(1+14*i, 1, arc, bool(i))
            face += tiles(i*19, 17, '...bw/..w../.ww../w....' if int(t*8)%2 else '.bw../..w../.bw../w....', bool(i))
        for i in range(6):
            face += tiles((i*5)%22, int((i*4-t*12)%12), 'w' if i%2 else 'b')
    if 0.68 <= t < 0.8:
        face += pair(6, 11, 'yyy/yyy/kkk/yyy')
    if level == 0:
        face += tiles(10,6,'..hh/.hh./hhh./.h..')
        face += tiles(19, 3, '.w./whw/.w.' if 0.2 < t < 0.5 else '.h.')
        face = move(face, 0, round(sin(t*tau)))
    return face
