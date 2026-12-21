"""B2d – a rising firebird with a swept crest and articulated flight feathers."""
from math import sin, cos, tau

def flight(level, t):
    parts = []
    colors = dict(k='270f32', b='a01d43', r='ee3431', o='ff7923', y='ffcf39', w='fffbc2')
    def shape(c, points):
        parts.append(f'<path fill="#{colors[c]}" d="M{points}Z"/>')
    def dot(c,x,y):
        shape(c,f'{x} {y}h1v1h-1')
    lift = round(1.5*sin(t*tau))
    parts.append(f'<g transform="translate(0 {-lift})">')
    for mirror in (False, True):
        parts.append('<g transform="translate(24 0) scale(-1 1)">' if mirror else '<g>')
        if level >= 2:
            sway=round(2*sin(t*tau))
            shape('b', f'12 14L10 19 3 {21+sway} 6 18 2 18 7 15')
            shape('r', f'11 15L9 18 4 {20+sway} 7 17 4 17 8 16')
            shape('y', '10 15L7 18 8 16')
        # Pivot the wing around the shoulder, fanning out with each evolution.
        dx = 3-level
        dy = (3-level)*2 + round(2*(1-cos(t*tau)))
        parts.append(f'<g transform="translate(11 14) scale({(11-dx)/11} {(14-dy)/14}) translate(-11 -14)">')
        shape('k','12 12L8 6 5 5 1 0 1 6 3 8 0 6 1 10 4 12 1 12 4 15 9 16 12 15')
        shape('b','11 12L7 7 4 6 2 3 2 6 6 10 1 8 3 11 7 13 3 13 6 15 11 15')
        shape('r','11 12L7 7 4 6 1 1 2 6 7 11 1 8 4 11 9 14 11 14')
        shape('o','10 11L7 7 4 6 1 1 3 6 8 11 4 10 9 13')
        shape('y','9 10L6 7 4 6 1 1 5 5 7 5')
        if level==3:
            shape('y','11 11L8 6 8 2 10 6 11 5')
            shape('w','10 10L9 6 10 7')
            shape('y','2 9L6 10 8 12')
            shape('w','1 1L4 4 4 6')
        parts.append('</g></g>')
    shape('k','9 15L15 15 14 20 12 23 10 20')
    shape('r','10 15L14 15 13 20 12 23 11 20')
    shape('y','11 16L13 16 12 22')
    # Breast, neck, hooked bill and brow.
    shape('k','8 12L11 10 12 7 10 5 15 6 18 8 18 10 22 12 18 13 16 12 15 16 12 19 8 16')
    shape('r','9 12L12 10 12 6 16 6 18 10 15 12 14 16 12 18 9 15')
    shape('o','10 12L14 9 17 10 14 13 14 15 12 17')
    shape('y','11 13L16 10 14 14 12 16')
    shape('w','12 13L15 11 13 14')
    shape('y','17 9L23 12 17 12')
    shape('o','17 11L22 12 17 13')
    shape('k','13 8L17 8 17 11 15 11')
    dot('w',16,9)
    if level>=2:
        shape('r','17 8L12 7 9 3 13 5 12 1 16 5')
        shape('y','16 7L11 4 14 5 13 2')
    if level==3:
        shape('w','13 7L15 7 17 8')
        shape('y','12 7L10 9 14 8')
    parts.append('</g>')
    if level==3:
        for i in range(8):
            f=(i/8+t)%1
            x=round(2+1.7*sin(tau*f+i))
            dot('wyoo'[i%4],x if i%2 else 23-x,int(23-17*f))
    return ''.join(parts)
