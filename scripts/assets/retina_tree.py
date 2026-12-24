"""Synthetic retinal vascular tree (right eye). Units: millimetres on the retina.

Origin = fovea, +x = nasal, +y = superior (examiner view of a RIGHT eye puts nasal
on the right). The four major arcades are hand-placed from anatomical descriptions;
finer branches are added hierarchically (each leaves its parent at an acute angle),
calibres follow Murray's law. Nothing
here is traced from a patient image.
"""
import numpy as np
from scipy.interpolate import splprep, splev

DISC = np.array([4.5, 0.35])     # disc centre
DISC_R = (0.88, 0.96)            # half-width, half-height of the disc
FAZ_R = 0.28                     # avascular zone radius
POLE = np.array([1.25, 0.30])    # posterior pole of the globe relative to the fovea
R_ORA = 22.5                     # vessels end short of the ora serrata

ARTERIES = {
    'st': [(4.45,.45),(4.55,1.15),(3.95,2.35),(2.5,3.35),(.4,3.75),(-2.4,3.55),(-5.4,3.9),(-9,4.9),(-13,5.6),(-17,7.6)],
    'it': [(4.45,.3),(4.5,-.5),(3.9,-1.75),(2.5,-2.85),(.4,-3.3),(-2.2,-3.15),(-5.2,-3.7),(-9,-4.4),(-13,-5.7),(-16.5,-8)],
    'sn': [(4.53,.95),(5.0,1.7),(5.9,2.9),(7.4,4.9),(9.4,7.3),(11.6,10),(13,13)],
    'in': [(4.5,-.35),(5.0,-1.05),(5.9,-2.2),(7.5,-4.3),(9.6,-6.6),(12,-9.2),(13.8,-12)],
    'st2': [(3.95,2.35),(3.4,3.9),(2.2,5.8),(.6,8.2),(-1.2,11.2),(-2.5,15)],
    'it2': [(3.9,-1.75),(3.5,-3.4),(2.4,-5.5),(.9,-8),(-.6,-11.2),(-1.4,-15)],
    'n': [(4.7,.38),(5.7,.62),(7.6,.95),(10,.9),(13,1.4),(16,1.5)],
}
VEINS = {
    'st': [(4.4,.4),(4.25,1.35),(3.35,2.75),(1.7,3.95),(-.6,4.35),(-3.2,4.25),(-6.2,4.75),(-9.5,4.1),(-13.5,4.5),(-17.5,5.8)],
    'it': [(4.4,.32),(4.2,-.75),(3.35,-2.2),(1.7,-3.45),(-.5,-3.95),(-3,-3.85),(-6,-4.5),(-9.4,-5.6),(-13,-7.3),(-16,-10)],
    'sn': [(4.33,.95),(5.2,1.75),(6.5,2.6),(8.3,4.3),(10.5,6.3),(13,8.2),(15,10)],
    'in': [(4.30,-.25),(5.3,-1.0),(6.6,-1.8),(8.4,-3.5),(10.8,-5.4),(13.2,-7.4),(15,-9.4)],
    'st2': [(3.35,2.75),(2.5,4.6),(.9,6.7),(-1,9.2),(-3.2,12.2),(-5,15.6)],
    'it2': [(3.35,-2.2),(2.7,-4.3),(1.2,-6.6),(-.9,-9.2),(-3,-12.4),(-4.4,-15.4)],
    'n': [(4.7,.3),(5.8,.12),(7.7,-.12),(10,-.6),(13,-.7),(16,-1.6)],
}

def _spline(pts, step=.12, rng=None, wob=.09):
    p = np.array(pts, float).T
    tck, _ = splprep(p, s=0, k=3)
    u = np.linspace(0, 1, 600); xy = np.array(splev(u, tck)).T
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    s = np.arange(0, d[-1], step)
    out = np.c_[np.interp(s, d, xy[:, 0]), np.interp(s, d, xy[:, 1])]
    t = np.gradient(out, axis=0); n = np.c_[-t[:, 1], t[:, 0]] / (np.hypot(*t.T)[:, None] + 1e-9)
    off = np.zeros(len(s))
    for f in (1/1.9, 1/3.7, 1/7.):   # natural low-amplitude meander
        off += rng.normal(0, 1) * np.sin(2*np.pi*(s*f + rng.random())) * wob / (f*3.7)**.6
    return out + n * (off * np.clip(s/2.5, 0, 1))[:, None]

ATTACH = {'st2': 'st', 'it2': 'it', 'sn': 'st', 'in': 'it'}

def terminals(rng, n):
    """Progressively refined targets: early ones are far apart, later ones fill the gaps."""
    pts = []; spacing = 6.5
    while len(pts) < n:
        k = 0
        while k < 90 and len(pts) < n:
            mac = rng.random() < (.10 if spacing > 3 else .34)
            r = (5.2 if mac else R_ORA)*np.sqrt(rng.random()); t = rng.random()*2*np.pi
            p = np.array([r*np.cos(t), r*np.sin(t)]) + (0 if mac else POLE); k += 1
            q = np.hypot(*p)
            if q < FAZ_R*1.25 or np.hypot((p[0]-DISC[0])/1.3, (p[1]-DISC[1])/1.4) < 1: continue
            if p[0] < -1 and abs(p[1]) < .16: continue
            loc = spacing*(.42 + .58*min(1, max(0, (q-1.0)/9)))
            if pts and np.hypot(*(np.array(pts)-p).T).min() < loc: continue
            pts.append(p); k = 0
        spacing *= .80
    return pts

def grow(trunks, seed, n_term=640, step=.12):
    rng = np.random.default_rng(seed); nodes, parent = [], []
    for k in trunks:
        s = _spline(trunks[k], step, rng); prev = -1
        if k in ATTACH:
            j = int(np.argmin(np.hypot(*(np.array(nodes) - s[0]).T))); prev = j; s = s[1:]
        for p in s: nodes.append(p); parent.append(prev); prev = len(nodes) - 1
    nodes = np.array(nodes); parent = np.array(parent); own = np.zeros(len(nodes), int)
    for ti, t in enumerate(terminals(rng, n_term)):
        d = t - nodes; L = np.hypot(*d.T)
        pd = nodes - nodes[np.maximum(parent, 0)]; pl = np.hypot(*pd.T); pd = pd/(pl[:, None]+1e-9)
        cosb = (d*pd).sum(1)/(L+1e-9)
        cost = L*(1 + .75*np.clip(.55-cosb, 0, 2)) + 5*(np.hypot(*(nodes-DISC).T) < .95)
        cross = (t[0] < 0) & (nodes[:, 0] < 0) & (np.sign(t[1]) != np.sign(nodes[:, 1])); cost = cost + 9*cross
        j = int(cost.argmin()); D = L[j]
        if D < .25: continue
        p0, h = nodes[j], pd[j] if pl[j] > 0 else d[j]/D
        side = np.sign(h[0]*d[j][1]-h[1]*d[j][0]) or 1; u = d[j]/D
        # leave the parent at an acute angle, then curve towards the target
        ang = side*rng.uniform(.55, .95); e = np.array([h[0]*np.cos(ang)-h[1]*np.sin(ang), h[0]*np.sin(ang)+h[1]*np.cos(ang)])
        c1 = p0 + e*D*.36; c2 = t - (u*.72+e*.28)*D*.34
        n = max(4, int(D*1.08/step)); s = np.linspace(0, 1, n+1)[1:, None]
        path = (1-s)**3*p0 + 3*(1-s)**2*s*c1 + 3*(1-s)*s**2*c2 + s**3*t
        q = np.gradient(path, axis=0); nn = np.c_[-q[:, 1], q[:, 0]]/(np.hypot(*q.T)[:, None]+1e-9); ss = s[:, 0]*D
        w = sum(rng.normal(0, 1)*np.sin(2*np.pi*(ss/l+rng.random()))*a for l, a in ((2.6, .055), (1.1, .026), (.55, .010)))
        path = path + nn*(w*np.sin(np.pi*np.clip(s[:, 0], 0, 1))**.5)[:, None]
        far = np.hypot(*path.T) > FAZ_R
        if not far.all(): path = path[:int(np.argmin(far))]
        if len(path) < 3: continue
        i0 = len(nodes); nodes = np.r_[nodes, path]; parent = np.r_[parent, np.r_[j, np.arange(i0, i0+len(path)-1)]]
    N, P = nodes, parent; m = 2.75; w = np.zeros(len(N)); kids = np.zeros(len(N), int); np.add.at(kids, P[P >= 0], 1)
    for k in range(len(N)-1, -1, -1):
        if kids[k] == 0: w[k] += 1
        if P[k] >= 0: w[P[k]] += w[k]
    return N, P, w**(1/m)

def chains(N, P, rad):
    """Split the tree into polylines, following the widest child."""
    kids = [[] for _ in N]
    for i, p in enumerate(P):
        if p >= 0: kids[p].append(i)
    out, stack = [], [(-1, i) for i in range(len(N)) if P[i] < 0]
    while stack:
        prev, i = stack.pop(); line = [prev] if prev >= 0 else []
        while True:
            line.append(i)
            if not kids[i]: break
            ks = sorted(kids[i], key=lambda j: -rad[j])
            for j in ks[1:]: stack.append((i, j))
            i = ks[0]
        L = np.array(line); r = rad[L].copy()
        if prev >= 0: r[0] = r[min(1, len(r)-1)]
        out.append((smooth(N[L]), np.array(smooth(r[:, None])[:, 0])))
    return out

def smooth(a, n=3):
    a = a.copy()
    for _ in range(n):
        if len(a) > 2: a[1:-1] = .25*a[:-2] + .5*a[1:-1] + .25*a[2:]
    return a

def build():
    art = chains(*grow(ARTERIES, 11)); vei = chains(*grow(VEINS, 29))
    def cal(cs, target):        # scale so trunks at the disc margin have a realistic calibre
        mx = max(c[1].max() for c in cs); return [(p, r*target/mx) for p, r in cs]
    return cal(art, .060), cal(vei, .078)   # radii in mm (≈125 / 160 µm trunks)

if __name__ == '__main__':
    import time; t = time.time(); a, v = build()
    print(len(a), len(v), sum(len(c[0]) for c in a+v), round(time.time()-t, 1), 's')
