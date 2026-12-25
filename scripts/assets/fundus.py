"""Paints the SYNTHETIC educational fundus plates used by Ocula (no patient data).

Usage: python fundus.py <outdir> [name ...]    names: wide macula dr amd rd disc
Writes WebP textures plus fundus.json (geometry + lesion anchors, millimetres).
"""
import json, os, sys, numpy as np, cv2
from retina_tree import build, DISC, DISC_R, POLE

SS = 2
rng0 = np.random.default_rng

def noise(shape, scale, seed, octaves=4, gain=.5):
    """Smooth value noise in [-1,1]; `scale` = feature size in px."""
    r = rng0(seed); h, w = shape; out = np.zeros(shape, np.float32); a, tot = 1., 0.
    for _ in range(octaves):
        gh, gw = max(2, int(h/scale)+3), max(2, int(w/scale)+3)
        g = r.normal(0, 1, (gh, gw)).astype(np.float32)
        out += a*cv2.resize(g, (int(gw*scale)+1, int(gh*scale)+1), interpolation=cv2.INTER_CUBIC)[:h, :w]
        tot += a; a *= gain; scale = max(1.5, scale/2)
    return np.tanh(out/tot*.9)

def sstep(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, t): return a*(1-t[..., None]) + np.asarray(b, np.float32)*t[..., None]
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s) if s > .3 else a

class Plate:
    def __init__(s, size, centre, half):
        s.n, s.c, s.half = size, np.array(centre, float), half
        s.px = size/(2*half)
        g = (np.arange(size, dtype=np.float32)+.5)/s.px - half
        s.X, s.Y = np.meshgrid(g + s.c[0], -g + s.c[1])
    def to(s, p, ss=1): p = np.asarray(p); return np.stack([(p[..., 0]-s.c[0]+s.half), (s.half-(p[..., 1]-s.c[1]))], -1)*s.px*ss
    def dist(s, p, a=1, b=1): return np.hypot((s.X-p[0])/a, (s.Y-p[1])/b)

    def strokes(s, chains, levels=((1, .25), (.86, .5), (.68, .74), (.48, .9), (.28, 1.)), gain=1., rmin=0.):
        """Cylinder-like height map 0..1 for a set of (points, radius) chains."""
        n = s.n*SS; H = np.zeros((n, n), np.uint8)
        for f, v in levels:
            L = np.zeros((n, n), np.uint8)
            for p, r in chains:
                q = s.to(p, SS)
                if q[:, 0].max() < -60 or q[:, 1].max() < -60 or q.min(0).min() > n+60: continue
                if r.max() < rmin: continue
                iq = np.round(q*16).astype(np.int32); th = np.maximum(1, np.round(2*r*gain*s.px*SS*f)).astype(int)
                k = 0
                while k < len(iq)-1:          # runs of equal thickness are drawn together
                    j = k+1
                    while j < len(iq)-1 and th[j] == th[k]: j += 1
                    fade = min(1., .20+.80*(r[k]/.030)**.8)
                    cv2.polylines(L, [iq[k:j+1].reshape(-1, 1, 2)], False, int(255*v*fade), int(th[k]), cv2.LINE_AA, 4); k = j
            H = np.maximum(H, L)
        return cv2.resize(H, (s.n, s.n), interpolation=cv2.INTER_AREA).astype(np.float32)/255

ART, VEI = None, None
def tree():
    global ART, VEI
    if ART is None: ART, VEI = build()
    return ART, VEI

def background(P, seed=3, tess=1.):
    X, Y, px = P.X, P.Y, P.px; sh = X.shape
    r = np.hypot(X, Y)
    img = np.zeros(sh+(3,), np.float32); img[:] = (.83, .355, .205)
    far = sstep(3, 20, r); img = mix(img, (.74, .30, .165), far)
    # choroidal vascular pattern seen faintly through the RPE
    w1, w2 = noise(sh, 2.6*px, seed+1, 3), noise(sh, 2.6*px, seed+2, 3)
    a = noise(sh, 1.25*px, seed+3, 3); ridge = 1-np.abs(a + .25*w1)*2.4
    ridge = np.clip(ridge, 0, 1)**2
    img *= (1 + tess*(.05+.10*far)[..., None]*(ridge-.4)[..., None]*np.array([.9, 1.5, 1.2], np.float32))
    img *= (1 + .055*w2)[..., None]
    img *= (1 + .035*noise(sh, max(2, .05*px), seed+5, 2))[..., None]     # RPE granularity
    img *= (1 + .030*noise(sh, max(2, .16*px), seed+6, 2))[..., None]
    # nerve-fibre sheen: striations fanning from the disc, following the arcades
    dx, dy = X-DISC[0], Y-DISC[1]; rd = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx - .35*np.minimum(rd, 6)*np.sign(dx)*0)
    bend = np.where(dx < 0, np.sign(dy)*.9*np.clip(-dx/7, 0, 1), 0)
    u = ((ang+bend+np.pi)/(2*np.pi)*1400).astype(np.float32) % 1399; v = np.clip(rd*14, 0, 399).astype(np.float32)
    n1 = cv2.GaussianBlur(rng0(seed+9).normal(0, 1, (400, 1400)).astype(np.float32), (0, 0), sigmaX=1.6, sigmaY=22); n1 /= n1.std()
    fib = cv2.remap(n1, u, v, cv2.INTER_LINEAR)
    arc = np.exp(-((np.abs(np.arctan2(dy, -dx))-1.05)/.42)**2) + .45*np.exp(-((np.abs(np.arctan2(dy, dx))-.9)/.5)**2)
    env = np.exp(-(rd/3.6)**1.4)*np.clip(arc, 0, 1)*sstep(.7, 2.2, r)*sstep(.8, 1.15, rd)
    img += (env*(.075+.05*fib))[..., None]*np.array([.75, 1., .82], np.float32)
    # macula: luteal pigment and foveal depression
    img *= (1 - .20*np.exp(-(r/1.55)**2)[..., None]*np.array([.75, 1.15, 1.2], np.float32))
    img *= (1 - .34*np.exp(-(r/.42)**2)[..., None]*np.array([.62, 1.25, 1.1], np.float32))
    img += (.045*np.exp(-((r-.95)/.16)**2)*(.6+.4*noise(sh, .5*px, seed+8, 2)))[..., None]*np.array([.8, .8, .6], np.float32)
    img += (.35*np.exp(-(P.dist((.02, .02))/.045)**2))[..., None]*np.array([1, .8, .6], np.float32)
    return np.clip(img, 0, 1.2)

def paint_disc(P, img, cup=(.30, .27), notch=0., seed=5):
    """cup = (vertical, horizontal) ratio; notch thins the inferior rim."""
    dx, dy = P.X-DISC[0], P.Y-DISC[1]; sh = dx.shape
    wob = 1 + .022*noise(sh, .8*P.px, seed, 2)
    e = np.hypot(dx/DISC_R[0], dy/DISC_R[1])*wob
    # peripapillary: slight halo and a thin temporal pigment crescent
    img = mix(img, (.90, .52, .32), .30*np.exp(-np.clip(e-1, 0, 9)**2/.02)*(e > .9))
    cres = np.exp(-((e-1.055)/.028)**2)*sstep(.35, .9, -dx/DISC_R[0]/np.maximum(e, .2))
    img = mix(img, (.36, .17, .10), .62*cres*(1+.3*noise(sh, .12*P.px, seed+3, 2)).clip(0, 1.4))
    m = 1-sstep(.955, 1.03, e)
    rim = np.zeros_like(img); rim[:] = (.93, .60, .41)
    rim = mix(rim, (.97, .73, .52), .75*sstep(-.1, .9, -dx/DISC_R[0]))         # temporal rim is paler
    th = np.arctan2(dy, dx); rr = np.hypot(dx, dy)
    st = cv2.GaussianBlur(rng0(seed+7).normal(0, 1, (1, 720)).astype(np.float32), (0, 0), 1.1); st /= st.std()
    stri = np.interp(th, np.linspace(-np.pi, np.pi, 720), st[0]).astype(np.float32)
    rim *= (1+.028*stri*sstep(.1, .6, rr))[..., None]; rim *= (1.05-.13*e**2)[..., None]
    cx, cy = dx+.03, dy-.02+notch*.10
    lo = 1 + notch*.42*np.exp(-((th+np.pi*.60)/.34)**2)
    c = np.hypot(cx/(DISC_R[0]*cup[1]), cy/(DISC_R[1]*cup[0]))/lo*(1+.05*noise(sh, .35*P.px, seed+4, 2))
    soft = .26 if max(cup) < .5 else .11
    cm = 1-sstep(1-soft, 1+soft, c)
    cupc = np.zeros_like(img); cupc[:] = (1.0, .885, .70)
    lam = 0*e; g = rng0(seed+6)
    for _ in range(170):
        px_, py_ = g.normal(0, .30, 2); lam = np.maximum(lam, np.exp(-(np.hypot((dx-px_)/1.0, (dy-py_)/1.3)/.021)**2)) if max(cup) > .5 else lam
    cupc *= (1 - (.26 if max(cup) > .5 else 0)*np.clip(lam, 0, 1)*(c < .84))[..., None]        # laminar pores
    cupc *= (1-.17*np.exp(-((c-.94)/.10)**2)*(max(cup) > .5))[..., None]
    rim = mix(rim, cupc, cm)
    return mix(img, rim, m)

def vessels(P, img, art, vei, rmin=0., beads=None):
    va = P.strokes(art, rmin=rmin); vv = P.strokes(vei, rmin=rmin)
    s = .010*P.px
    for h, col, k in ((vv, (.60, .245, .275), 1.), (va, (.80, .385, .33), .92)):
        sh = blur(h, max(.6, s*3)); img = img*(1-.07*sh[..., None])
        a = np.clip(h*1.25, 0, 1)*k; core = .84+.16*(1-h)
        img = img*(1-a[..., None]) + img*np.array(col, np.float32)*core[..., None]*a[..., None]
        img = img + (a*.018)[..., None]*np.array([1, .2, .2], np.float32)
    ref = P.strokes(art, levels=((.30, 1.),), rmin=.022); img += (blur(ref, max(.5, s))*.135)[..., None]*np.array([1, .8, .62], np.float32)
    ref = P.strokes(vei, levels=((.16, 1.),), rmin=.034); img += (blur(ref, max(.5, s))*.055)[..., None]*np.array([1, .7, .65], np.float32)
    return img

def grade(img): return np.clip(img, 0, 1)

def save(path, rgb, alpha=None, q=84):
    from PIL import Image
    a = (np.clip(rgb, 0, 1)*255+.5).astype(np.uint8)
    if alpha is not None: a = np.dstack([a, (np.clip(alpha, 0, 1)*255+.5).astype(np.uint8)])
    Image.fromarray(a).save(path, 'WEBP', quality=q, method=5, alpha_quality=88); print(os.path.basename(path), os.path.getsize(path)//1024, 'KB')

# ─────────────── lesion painters: each returns (rgb, alpha) ───────────────
class Layer:
    def __init__(s, P, col): s.P = P; s.a = np.zeros((P.n, P.n), np.float32); s.rgb = np.zeros((P.n, P.n, 3), np.float32); s.rgb[:] = col
    def box(s, p, rad):
        q = s.P.to(p); r = int(rad*s.P.px)+4; x, y = int(q[0]), int(q[1])
        ys, xs = slice(max(0, y-r), min(s.P.n, y+r)), slice(max(0, x-r), min(s.P.n, x+r)); return ys, xs
    def blob(s, p, rad, seed, irregular=.25, edge=.25, amp=1., ang=0., asp=1.):
        ys, xs = s.box(p, rad*1.7*max(asp, 1/asp))
        X, Y = s.P.X[ys, xs]-p[0], s.P.Y[ys, xs]-p[1]
        if X.size == 0: return
        c, sn = np.cos(ang), np.sin(ang); U, V = (X*c+Y*sn)/asp, (-X*sn+Y*c)*asp
        th = np.arctan2(V, U); r = rng0(seed); k = np.arange(2, 8)
        w = sum(r.normal(0, 1)/j**.8*np.cos(j*th+r.random()*6.3) for j in k)
        e = np.hypot(U, V)/(rad*(1+irregular*w*.5)); m = 1-sstep(1-edge, 1+edge, e)
        s.a[ys, xs] = np.maximum(s.a[ys, xs], m*amp)

def main_dir(p):
    """Local direction of the nerve-fibre layer, taken from the nearest trunk."""
    best = None
    for q, r in ART+VEI:
        if r.max() < .03: continue
        d = np.hypot(*(q-p).T); i = int(d.argmin())
        if best is None or d[i] < best[0]:
            t = q[min(i+3, len(q)-1)]-q[max(i-3, 0)]; best = (d[i], np.arctan2(t[1], t[0]))
    return best[1]

def flame(L, p, length, seed):
    r = rng0(seed); a = main_dir(np.array(p))
    for k in range(int(15+length*16)):
        o = r.normal(0, .15*length+.02); ln = length*(.45+.6*r.random())*(1-abs(o)/(.6*length+.05))*.5
        if ln <= .02: continue
        c = np.array(p)+np.array([-np.sin(a), np.cos(a)])*o + np.array([np.cos(a), np.sin(a)])*r.normal(0, .12*length)
        w = .012+.018*r.random()
        L.blob(c, np.sqrt(ln*w), seed*97+k, .15, .5, .9, a+r.normal(0, .05), np.sqrt(ln/w))

def tuft(start, heading, reach, seed, n=16, r0=.013, spread=1.1):
    """Fine, tortuous, looping new vessels; returns chains."""
    r = rng0(seed); out = []
    for k in range(n):
        a = heading + r.uniform(-spread, spread); p = np.array(start, float)+r.normal(0, .05, 2); pts = [p.copy()]; curl = r.normal(0, .35)
        steps = int(reach*r.uniform(.45, 1)/.028)
        for i in range(steps):
            curl += r.normal(0, .15); curl *= .86; a += curl*.24
            if i > steps*.80: a += np.sign(curl or 1)*.17        # loops back at the tip
            p = p+.028*np.array([np.cos(a), np.sin(a)]); pts.append(p.copy())
        out.append((np.array(pts), np.full(len(pts), r0*r.uniform(.6, 1.2))))
        for b in range(3 if n > 1 else 1):
            if len(pts) < 16: break
            j = r.integers(5, len(pts)-5); out += tuft(pts[j], a+r.choice([-1, 1])*.7, reach*.40, seed*31+k*5+b, 1, r0*.7, .2)
    return out

def vessel_layer(P, chains, col=(.66, .07, .06), gain=1.):
    h = P.strokes(chains, levels=((1, .7), (.6, 1.)), gain=gain); L = Layer(P, col); L.a = np.clip(h*1.25, 0, 1)*.9; return L

def trunk(chains, near):
    big = [c for c in chains if c[1].max() > .035]; best = min(big, key=lambda c: np.hypot(*(c[0]-near).T).min()); return best

# ─────────────── plates ───────────────
def do_wide(o):
    P = Plate(2048, POLE, 24.0); a, v = tree()
    img = background(P, tess=.42); img = paint_disc(P, img); img = vessels(P, img, a, v, rmin=.0085); save(f'{o}/retina-wide.webp', grade(img), q=82)
    return P, img

MAC = dict(size=2048, centre=(1.55, .1), half=7.9)
def macula_plate():
    P = Plate(**{'size': MAC['size'], 'centre': MAC['centre'], 'half': MAC['half']}); a, v = tree()
    base = paint_disc(P, background(P)); return P, vessels(P, base, a, v)
def do_macula(o): P, img = macula_plate(); save(f'{o}/fundus-normal.webp', grade(img), q=86)

DRPOS = dict(
    ma=[(-1.35,-.75),(-1.75,-.35),(-1.1,.85),(-2.2,.6),(-.75,-1.35),(.9,1.45),(-2.6,-1.1),(1.2,-1.55),(-1.9,1.5),(-3.2,.2),(.2,2.1),(-.4,-2.2),(-2.9,-2.1),(-1.55,-1.05),(-2.0,-.9)],
    blot_mod=[(-2.1,1.9,.13),(1.3,2.35,.10),(-3.3,-1.4,.14),(.35,-2.4,.11),(-1.0,2.5,.08),(-4.1,1.2,.12)],
    flame_mod=[(2.6,3.05,.55),(3.1,-2.6,.5)],
    blot_sev=[(-4.6,2.6,.19),(-2.9,3.1,.16),(-5.1,-.6,.17),(-4.2,-2.9,.20),(-1.6,-4.6,.17),(1.1,-4.9,.16),(2.0,5.2,.18),(-.6,5.4,.16),(6.8,3.2,.17),(7.4,-2.5,.18),(6.3,-4.4,.15),(6.5,1.5,.13),(-3.6,4.9,.15),(-5.4,1.1,.13)],
    flame_sev=[(5.6,2.2,.62),(5.5,-1.85,.55),(.6,4.35,.6),(-1.9,-3.45,.6),(-3.9,3.6,.5)],
    he=(-1.75,-.62,.62), cws=[(2.55,2.05,.36),(3.0,-1.55,.30),(1.2,3.0,.28)], cws_sev=[(5.9,3.9,.34),(-1.1,-3.0,.30)],
    irma=[(-4.35,.95),(-3.9,-2.0)], beads=[(-2.9,4.3),(-3.2,-3.9)], nve=(-3.55,4.45), nvd=(4.45,.4), pre=(.35,-4.35))

def do_dr(o):
    tree(); P = Plate(MAC['size']*3//4, MAC['centre'], MAC['half']); D = DRPOS; r = rng0(4); out = {}
    dark, red = (.40, .045, .04), (.52, .05, .045)
    L = Layer(P, red)
    for i, p in enumerate(D['ma']): L.blob(p, .030+.022*r.random(), 100+i, .10, .30, .95)
    for i in range(30):                                     # finer companions around the main clusters
        c = D['ma'][r.integers(len(D['ma']))]; L.blob(np.array(c)+r.normal(0, .38, 2), .014+.014*r.random(), 300+i, .1, .4, .85)
    out['dr-ma'] = L
    for tag, bl, fl, sd in (('dr-haem-moderate', D['blot_mod'], D['flame_mod'], 500), ('dr-haem-severe', D['blot_sev'], D['flame_sev'], 700)):
        L = Layer(P, dark)
        for i, (x, y, s) in enumerate(bl):
            L.blob((x, y), s, sd+i, .26, .42, .90)
            for k in range(3): L.blob((x+r.normal(0, s*2.2), y+r.normal(0, s*2.2)), s*r.uniform(.2, .45), sd*3+i*7+k, .35, .35, .9)
        for i, (x, y, s) in enumerate(fl): flame(L, (x, y), s, sd+60+i)
        L.a = blur(L.a, .008*P.px); out[tag] = L
    # hard exudates: waxy, sharp-edged lipid in a partial ring around a leaking focus
    L = Layer(P, (.99, .89, .55)); x, y, R = D['he']
    for i in range(120):
        a = r.uniform(-.4, 4.9); rr = R*(1+r.normal(0, .13)); s = .018+.05*r.random()**2
        L.blob((x+rr*np.cos(a), y+rr*np.sin(a)*.86), s, 900+i, .5, .16, .96)
    for i in range(26): L.blob((-.95+r.normal(0, .22), .95+r.normal(0, .16)), .015+.032*r.random()**2, 1200+i, .5, .16, .95)
    out['dr-exudate'] = L
    for tag, items, sd in (('dr-cws', D['cws'], 1500), ('dr-cws-severe', D['cws_sev'], 1600)):
        L = Layer(P, (.97, .915, .80))
        for i, (x, y, s) in enumerate(items):
            a = main_dir(np.array([x, y]))
            for k in range(9): L.blob((x+r.normal(0, s*.33), y+r.normal(0, s*.24)), s*r.uniform(.3, .62), sd+i*17+k, .4, .85, .80, a, 1.18)
        n = noise(L.a.shape, .07*P.px, 77, 2); L.a = np.clip(blur(L.a, .035*P.px)*(1+.22*n), 0, .93); out[tag] = L
    # venous beading: sausage-like calibre change of an arcade vein, plus IRMA
    bead = []
    for q in D['beads']:
        p, rr = trunk(VEI, np.array(q)); d = np.hypot(*(p-q).T); i = int(d.argmin()); w = slice(max(0, i-22), min(len(p), i+22)); s = np.arange(len(p[w]))
        env = np.sin(np.pi*s/max(1, len(s)-1))**.5; bead.append((p[w], rr[w]*(1.12+.55*env*np.maximum(0, np.sin(s*2*np.pi/6.2)))))
    h = P.strokes(bead); L = Layer(P, (.44, .075, .085)); L.a = np.clip(h*1.5, 0, 1)*.94; out['dr-beading'] = L
    ch = []
    for i, c in enumerate(D['irma']):
        for k in range(4): ch += tuft(np.array(c)+r.normal(0, .18, 2), r.uniform(0, 6.3), .95, 1800+i*9+k, 2, .0135, .5)
    out['dr-irma'] = vessel_layer(P, ch, (.60, .08, .07))
    nv = tuft(D['nve'], 1.2, 1.25, 2100, 15, .0125, 1.0); nd = tuft(D['nvd'], 2.6, 1.3, 2200, 24, .0125, 3.1)
    for tag, c, ctr, R in (('dr-nve', nv, (-3.2, 4.95), .7), ('dr-nvd', nd, (4.3, .45), .95)):
        L = vessel_layer(P, c, (.74, .07, .06)); haze = .22*np.exp(-(P.dist(ctr)/R)**4)*(1+.5*noise(L.a.shape, .3*P.px, 91, 3)); a2 = np.clip(haze, 0, .4)
        L.rgb = mix(L.rgb*0+np.array((.90, .72, .58), np.float32), (.74, .07, .06), np.clip(L.a*1.4, 0, 1)); L.a = np.maximum(L.a, a2); out[tag] = L
    # preretinal haemorrhage: boat shape with a level superior border (blood settles)
    L = Layer(P, (.30, .02, .025)); x, y = D['pre']; U, V = P.X-x, P.Y-y; wob = .03*noise(L.a.shape, .8*P.px, 41, 2)
    boat = (1-sstep(-.02, .02, V-.02-wob*.4))*(1-sstep(.97, 1.03, np.hypot(U/1.35, V/.72)+wob*3.2)); L.a = blur(boat, .014*P.px)*(.86+.10*np.clip(-V/.7, 0, 1)); L.rgb = mix(L.rgb*0+np.array((.50, .05, .045), np.float32), (.27, .02, .025), sstep(-.05, .6, -V)); out['dr-preretinal'] = L
    for k, L in out.items(): save(f'{o}/{k}.webp', L.rgb, L.a, q=80)

def do_amd(o):
    P, img = macula_plate(); r = rng0(8); sh = P.X.shape; rr = np.hypot(P.X, P.Y)
    a, v = tree()
    L = Layer(P, (.95, .80, .47))
    for i in range(210):
        d = abs(r.normal(0, 1.05)); t = r.random()*6.3; s = .035+.12*r.random()**2.2*np.exp(-(d/1.6)**2)
        L.blob((d*np.cos(t), d*np.sin(t)*.9), s, 3000+i, .28, .55, .55+.33*r.random())
    L.a = blur(L.a, .012*P.px); save(f'{o}/amd-drusen.webp', L.rgb, L.a, q=78)
    L = Layer(P, (.17, .075, .055))
    for i in range(26): L.blob((r.normal(0, .8), r.normal(0, .7)), .02+.045*r.random(), 3300+i, .7, .4, .75)
    save(f'{o}/amd-pigment.webp', L.rgb, L.a, q=78)
    # geographic atrophy: sharp scalloped window onto the choroid
    w = .16*noise(sh, .9*P.px, 61, 3); e = np.hypot((P.X+.15)/1.55, (P.Y+.05)/1.25)+w; m = 1-sstep(.97, 1.03, e)
    ch = noise(sh, .42*P.px, 62, 2); ves = np.clip(1-np.abs(ch)*3.2, 0, 1)**1.5
    col = np.zeros(sh+(3,), np.float32); col[:] = (.93, .72, .50); col = mix(col, (.80, .40, .27), .75*ves)
    edge = np.exp(-((e-1)/.035)**2); col = mix(col, (.45, .20, .13), .45*edge); save(f'{o}/amd-atrophy.webp', col, np.clip(m+.5*edge*(e > 1), 0, 1)*.97, q=82)
    # neovascular: grey-green membrane, subretinal blood, exudate, subretinal fluid
    L = Layer(P, (.34, .03, .035)); w = .22*noise(sh, 1.0*P.px, 71, 3); e = np.hypot((P.X-.1)/1.55, (P.Y+.55)/1.15)+w; bl = (1-sstep(.93, 1.05, e))
    hole = np.exp(-(P.dist((.1, .1), .75, .6))**4); alpha = bl*(1-.95*hole)*.9; rgb = L.rgb.copy()
    mem = np.exp(-(P.dist((.1, .1), .62, .5))**4); rgb = mix(rgb, (.50, .46, .33), mem); alpha = np.maximum(alpha, mem*.72)
    X = Layer(P, (.98, .87, .52))
    for i in range(90): t = r.uniform(.2, 2.9); d = 1.55+r.normal(0, .12); X.blob((d*np.cos(t)+.1, d*np.sin(t)*.92-.1), .02+.045*r.random()**2, 3600+i, .5, .16, .95)
    rgb = mix(rgb, (.98, .87, .52), X.a); alpha = np.maximum(alpha, X.a); save(f'{o}/amd-neovascular.webp', rgb, alpha, q=80)

def do_rd(o):
    """Superotemporal rhegmatogenous detachment on the wide field."""
    P = Plate(2048, POLE, 24.0); a, v = tree(); sh = P.X.shape; X, Y = P.X, P.Y
    img = background(P, tess=.42); img = paint_disc(P, img)
    w = .10*noise(sh, 5*P.px, 81, 3)
    e = np.hypot((X+12)/14.2, (Y-13)/12.4)+w; m = 1-sstep(.96, 1.02, e)
    ph = np.hypot(X+7, Y-19)*1.35+2.2*noise(sh, 6*P.px, 82, 2)+.9*noise(sh, 2.2*P.px, 83, 2); fold = np.sin(ph)
    grey = np.zeros(sh+(3,), np.float32); grey[:] = (.70, .60, .53); grey *= (1+.17*fold)[..., None]; grey *= (1+.05*noise(sh, .5*P.px, 85, 3))[..., None]
    def bend(cs):
        out = []
        for p, r in cs:
            q = p.copy(); ins = np.hypot((p[:, 0]+12)/14.2, (p[:, 1]-13)/12.4) < .97
            s = np.arange(len(p)); q[ins] += np.c_[.16*np.sin(s*.55), .16*np.cos(s*.47)][ins]; out.append((q, r*np.where(ins, 1.12, 1)))
        return out
    att = vessels(P, img, a, v, rmin=.0085); d1 = 1-.18*np.exp(-((e-1.02)/.02)**2)
    ba, bv = bend(a), bend(v); det = grey.copy(); h = np.maximum(P.strokes(ba, rmin=.011), P.strokes(bv, rmin=.011)); det = mix(det, (.33, .10, .11), np.clip(h*1.4, 0, 1)*.88)
    out = att*(1-m[..., None])+det*m[..., None]; out *= d1[..., None]
    out += (.10*np.exp(-((e-.95)/.02)**2)*m)[..., None]
    # horseshoe tear: flap attached on the vitreous-base (peripheral) side
    c = np.array([-11.4, 14.6]); d = c-POLE; ax = np.arctan2(d[1], d[0]); U = (X-c[0])*np.cos(ax)+(Y-c[1])*np.sin(ax); V = -(X-c[0])*np.sin(ax)+(Y-c[1])*np.cos(ax)
    hole = np.maximum(np.hypot(np.minimum(U, 0)/1.5, V/1.25), np.where(U > 0, np.maximum(np.abs(V)/(1.25+.12*U), U/1.7), 0)); hm = 1-sstep(.95, 1.03, hole)
    red = np.zeros_like(out); red[:] = (.72, .22, .12); red *= (1+.08*noise(sh, .4*P.px, 88, 3))[..., None]; out = mix(out, red, hm)
    fl = np.where(U > -.35, np.maximum(np.abs(V)/(.80+.22*U), np.maximum(U/1.7, -U/.35)), 9); fm = 1-sstep(.93, 1.03, fl); out = mix(out, (.82, .73, .65), fm*.96)
    out *= (1-.25*np.exp(-((hole-1.04)/.05)**2))[..., None]
    save(f'{o}/retina-detached.webp', grade(out), q=82); save(f'{o}/rd-mask.webp', np.dstack([m, hm, fm]).astype(np.float32), q=70)

def do_disc(o):
    a, v = tree(); 
    for tag, cup, notch in (('disc-normal', (.34, .30), 0.), ('disc-glaucoma', (.82, .72), 1.)):
        P = Plate(1536, DISC, 2.35)
        def shift(cs):
            out = []
            for p, r in cs:
                q = p.copy(); d = q-DISC; e = np.hypot(d[:, 0]/(DISC_R[0]*cup[1]), d[:, 1]/(DISC_R[1]*cup[0]))
                if cup[0] > .5:      # nasalised trunks that kink at the cup margin
                    k = (1-sstep(.75, 1.35, e))[:, None]; q = q + k*np.array([.26, 0])*(r.max() > .02)
                out.append((q, r))
            return out
        img = background(P, tess=.8)
        if notch:      # inferotemporal nerve-fibre-layer defect: the sheen is missing
            dx, dy = P.X-DISC[0], P.Y-DISC[1]; t = np.arctan2(dy, dx); w = np.exp(-((t+np.pi*.66)/.13)**4)*sstep(.9, 1.2, np.hypot(dx, dy)); img *= (1-.15*w)[..., None]
        img = vessels(P, paint_disc(P, img, cup, notch), shift(a), shift(v))
        if notch:
            L = Layer(P, (.45, .04, .04)); t = -np.pi*.70; c = DISC+np.array([np.cos(t)*DISC_R[0], np.sin(t)*DISC_R[1]])*1.02; r = rng0(5)
            for i in range(16): L.blob(c+r.normal(0, .035, 2), .055*r.uniform(.6, 1), 4000+i, .2, .5, .85, t+r.normal(0, .08), 2.1)
            img = mix(img, (.45, .04, .04), L.a)
        save(f'{o}/{tag}.webp', grade(img), q=86)

def do_bare(o):
    """Peripapillary retina without vessels or disc: the ground on which the 3D optic disc is modelled."""
    P = Plate(1024, DISC, 3.2); img = background(P, tess=.8); e = np.hypot((P.X-DISC[0])/DISC_R[0], (P.Y-DISC[1])/DISC_R[1])
    img = mix(img, (.90, .52, .32), .30*np.exp(-np.clip(e-1, 0, 9)**2/.02)); save(f'{o}/disc-bare.webp', grade(img), q=80)

if __name__ == '__main__':
    o = sys.argv[1]; os.makedirs(o, exist_ok=True); names = sys.argv[2:] or ['wide', 'macula', 'dr', 'amd', 'rd', 'disc']
    for n in names: globals()['do_'+n](o)
    j = lambda x: {k: j(v) for k, v in x.items()} if isinstance(x, dict) else np.round(np.array(x, float), 3).tolist()
    with open(f'{o}/fundus.json', 'w') as f: json.dump(j({'disc': DISC, 'discR': DISC_R, 'pole': POLE, 'macula': {'centre': MAC['centre'], 'half': MAC['half']}, 'wideHalf': 24., 'discHalf': 2.35, 'dr': DRPOS}), f, separators=(',', ':'))
