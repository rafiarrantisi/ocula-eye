"""Right orbit in millimetres (+x anterior, +y superior, +z temporal; globe centre at x = -0.84).
Pyramidal cavity ~45 mm deep, opening ~40 x 35 mm, lateral rim behind the medial rim."""
import sys, numpy as np
from sdf import *
APEX = np.array([-38., 1.5, -15.]); MOUTH = np.array([3., .4, -.8])

def cavity(P):
    t = np.clip((P[0]-APEX[0])/(MOUTH[0]-APEX[0]), 0, 1.25); cy = APEX[1]+(MOUTH[1]-APEX[1])*t; cz = APEX[2]+(MOUTH[2]-APEX[2])*np.minimum(t, 1)**.9
    k = np.minimum(1, t/.80); a = 3.2+(20.2-3.2)*k**.82-1.1*np.clip((t-.8)/.3, 0, 1); b = 3.2+(18.4-3.2)*k**.82-1.6*np.clip((t-.8)/.3, 0, 1)
    q = (np.abs((P[2]-cz)/a)**2.35+np.abs((P[1]-cy)/b)**2.35)**(1/2.35); return smax((q-1)*np.minimum(a, b), APEX[0]-2-P[0], 3)
rim = lambda P: 1.6+.20*P[1]-.215*P[2]-.004*P[2]**2         # tilted orbital margin

def bone(P, cut):
    d = cavity(P); e = P[0]-rim(P); n = .35*noise3(P, 7, 1)+.16*noise3(P, 2.6, 2); wall = np.abs(d-1.35)-1.25-n*.35
    w = smax(wall, e, 1.2); lip = np.sqrt((d-2.3)**2+(e+1.8)**2)-(2.9+.5*n); w = smin(w, lip, 2.4)
    w = smax(w, -(np.sqrt((P[0]-6.5)**2/6.5+(P[2]+19.5)**2/3.4)*1.9-3.2+np.maximum(0, np.abs(P[1]-1)-5)), 1.4)          # lacrimal fossa
    w = smax(w, -capsule(P, (-41, 2.2, -16.2), (-33, 1.8, -13), 2.7), .8)                                              # optic canal
    w = smax(w, -(capsule(P, (-37, .5, -11), (-22, 7.5, 5), 1.5)), .9)                                                 # superior orbital fissure
    w = smax(w, -(capsule(P, (-35, -4, -10), (-13, -12.5, 9), 1.4)), .9)                                               # inferior orbital fissure
    if not cut:      # facial fragment around the orbital opening: brow, zygoma, maxilla and nasal side
        X = rim(P); brow = 3.2*np.exp(-((P[1]-19.5)/5)**2)*np.exp(-((P[2]+2)/19)**2); cheek = 2.6*np.exp(-((P[1]+19)/7)**2-((P[2]-13)/10)**2); nose = 6*np.exp(-((P[2]+27)/6)**2)*np.exp(-((P[1]-1)/17)**2)
        s_ = P[0]-(X+brow+cheek+nose-.35)-n*.6; slab = smax(s_, -9.5-np.clip(P[2]-8, 0, 9)*.5-s_, 3); q = np.sqrt((np.maximum(np.abs(P[1]+1)-18, 0))**2+(np.maximum(np.abs(P[2]+3)-19, 0))**2)-8.5; slab = smax(smax(slab, q+.8*noise3(P, 9, 12), 2.5), -(d+.2), 3.2); w = smin(w, slab, 2.5)
    if cut: w = smax(w, smin(P[2]-(-3.5+.10*P[0]), P[1]-(-13.2+.10*P[0]), .3), .5)                                    # keep medial wall and floor
    return w
def fat(P):
    g = np.sqrt((P[0]+.84)**2+P[1]**2+P[2]**2)-12.0; d = cavity(P)+1.1; n = np.abs(noise3(P, 3.1, 5)); lob = .85*(1-np.minimum(1, n*1.9))
    f = smax(d, 1.3-g, 1.); f = smax(f, P[0]-rim(P)+3.5, 1.5); f = smax(f, P[2]+4.6-.23*(P[0]+12)*(P[0] < -12)-.8*noise3(P, 6, 6), 1.5)
    for a, b, r in (((-36, 2, -14), (-12, .5, -4.5), 3.4), ((-35, 1.2, -16.6), (-4, .2, -14), 4.6), ((-35, 5, -16), (1, 13, -14.5), 2.6), ((-35, 4, -14), (-6, 13.4, -3), 4.2), ((-35, -1, -14), (-6, -13.6, -3), 4.4)): f = smax(f, -capsule(P, a, b, r), 1.2)
    return f+lob
def gland(P):       # almond-shaped, moulded between the globe and the superotemporal roof
    q = [P[0]+.84, P[1], P[2]]; g = np.sqrt(sum(x*x for x in q)); d = np.array([.13, .80, .585]); d /= np.linalg.norm(d); e1 = np.array([1., 0, 0])-d*d[0]; e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1)
    u, v, w = [sum(q[i]*e[i] for i in range(3))/g*14.8 for e in (e1, e2, d)]; r = np.where(w > 0, np.sqrt((u/5.2)**2+(v/7.8)**2), 9); n = np.abs(noise3(P, 1.05, 8)); lob = .42*(1-np.minimum(1, n*2.2))
    return smax((r-1)*5, np.abs(g-14.9-.5*np.clip(1-r, 0, 1))-1.75*np.clip(1.15-r*.55, .3, 1), 1.6)+lob
def lids(P, upper, droop=0.):  # skin follows the globe near the fissure and meets the orbital margin at its edge
    y, z = P[1], P[2]; w = np.clip(1-((z-.3)/14.6)**2, 0, None); up = 5.0*w**.62*(1+.10*(z-.3)/14); lo = -5.3*w**.72*(1-.10*(z-.3)/14); r2 = y*y+z*z; out = 1.1*(1-np.clip(w*7, 0, 1)); up = up-out; lo = lo+out; up = up-droop*w**.5
    ball = -.14+np.sqrt(np.maximum(14.35**2-np.minimum(r2, 178), 1)); face = rim(P)+.4; e = np.sqrt((np.abs(z+.8)/20.5)**2+(np.abs(y)/17.5)**2); t = np.clip((e-.44)/.36, 0, 1); t = t*t*(3-2*t); xs = ball*(1-t)+face*t
    groove = .55*np.exp(-((e-.80)/.13)**2)*(.6+.4*(y > 0)); xs = xs-groove; gx = np.gradient(xs[0], axis=(0, 1)); h = float(P[1][0, 1, 0]-P[1][0, 0, 0]); c = 1/np.sqrt(1+np.clip((gx[0]/h)**2+(gx[1]/h)**2, 0, 6))
    s = np.abs(P[0]-xs)*c[None]-1.30; s = smax(s, (e-1.0)*13, 1.6)
    if upper: s = smax(s, up-y, .7); s = s+.40*np.exp(-((y-up-3.6)/.5)**2)*np.clip(w*1.4, 0, 1)*(P[0] > xs)
    else: s = smax(s, y-lo, .7)
    return s
if __name__ == '__main__':
    o = sys.argv[1]; parts = {}
    P, lo, h = grid((-44, -29, -32), (15, 29, 28), .85)
    for n, f in (('bone', lambda: bone(P, False)), ('boneCut', lambda: bone(P, True)), ('fat', lambda: fat(P))): parts[n] = mesh(f(), lo, h, 6)
    P, lo, h = grid((-8, 2, 2), (11, 19, 21), .42); parts['gland'] = mesh(gland(P), lo, h, 2.2)
    P, lo, h = grid((-7, -20, -24), (17.5, 20, 23), .6); parts['upperLid'] = mesh(lids(P, True), lo, h, 2.5); parts['lowerLid'] = mesh(lids(P, False), lo, h, 2.5)
    P, lo, h = grid((-7, -20, -24), (17.5, 20, 23), 1.05); lite = {k: mesh(lids(P, u, d), lo, h, 2.5) for k, u, d in (('upper', True, 0), ('lower', False, 0), ('ptosis', True, 6.2))}; pack(f'{o}/lids.bin', lite)
    pack(f'{o}/bone.bin', {'bone': parts.pop('bone')}); pack(f'{o}/orbit.bin', parts)
