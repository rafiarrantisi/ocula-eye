"""Exports the synthetic retinal vessel tree as a flow network (public/models/retina-flow.bin).

The same trees that are painted on the fundus plates (retina_tree.py), kept as graphs: every
branch is a polyline whose first point hangs on a node of its parent. Radii are not stored; the
app rebuilds them from the number of terminal branches downstream, the rule the plates use.
A small third tree is a cilioretinal artery, off unless a scene switches it on.
Usage: python retina_flow.py <models dir> [<fundus dir>]    the second also writes fundus-bare.webp,
the macular plate without vessels, so the app can draw the vessels itself.
Container: gzip( uint32 header length, JSON header, planar second differences of x then y ).
"""
import gzip, json, os, struct, sys, numpy as np
import retina_tree as T

Q = .002                         # coordinate quantum, mm
PLATE = np.array([1.55, .10]), 8.6   # keep every node here (fundus plate + margin), thin out elsewhere
CILIO = {'c': [(3.62, .42), (3.30, .62), (2.75, .78), (2.05, .80), (1.45, .66), (.95, .52)]}
CILIO_TIPS = [(2.65, 1.45), (2.2, .12), (1.65, 1.35), (1.35, .05), (1.0, 1.05), (.62, .72), (.72, .12), (2.95, .02), (1.9, 1.75), (2.35, -.42)]

def polylines(N, P, rad):
    """Same walk as retina_tree.chains, but keeps node ids so junctions stay connected."""
    kids = [[] for _ in N]
    for i, p in enumerate(P):
        if p >= 0: kids[p].append(i)
    out, stack = [], [(-1, i) for i in range(len(N)) if P[i] < 0][::-1]
    while stack:
        prev, i = stack.pop(); line = []
        while True:
            line.append(i)
            if not kids[i]: break
            ks = sorted(kids[i], key=lambda j: -rad[j])
            for j in ks[1:]: stack.append((i, j))
            i = ks[0]
        out.append((prev, line))
    return out, kids

def export(N, P, rad):
    lines, kids = polylines(N, P, rad); pos = N.copy()
    for prev, line in lines:
        L = ([prev] if prev >= 0 else []) + line; s = T.smooth(N[L]); pos[line] = s[1 if prev >= 0 else 0:]
    keep_id = -np.ones(len(N), int); chains = []; xy = []
    for prev, line in lines:
        sel = [i for k, i in enumerate(line) if k == 0 or k == len(line)-1 or len(kids[i]) > 1 or np.hypot(*(pos[i]-PLATE[0])) < PLATE[1] or k % 3 == 0]
        for i in sel: keep_id[i] = len(xy); xy.append(pos[i])
        chains.append((prev, len(sel)))
    # a parent chain is always emitted before its branches, so its ids are known
    return np.array(xy), [(int(keep_id[p]) if p >= 0 else -1, n) for p, n in chains]

def cilio():
    keep = T.terminals; T.terminals = lambda rng, n: [np.array(t) for t in CILIO_TIPS]
    try: return T.grow(CILIO, 5)
    finally: T.terminals = keep

def planes(a):
    """Second differences along the array, split in low and high bytes: compresses three times better."""
    d = np.diff(np.diff(a, prepend=0), prepend=0).astype(np.int64); z = ((d << 1) ^ (d >> 63)).astype(np.uint16)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()

def main(out):
    head, body = {'v': 1, 'q': Q, 'trees': []}, b''
    for name, (N, P, r) in (('artery', T.grow(T.ARTERIES, 11)), ('vein', T.grow(T.VEINS, 29)), ('cilio', cilio())):
        xy, ch = export(N, P, r); I = np.round(xy/Q).astype(int)
        head['trees'].append({'name': name, 'n': len(xy), 'parent': [c[0] for c in ch], 'len': [c[1] for c in ch]}); body += planes(I[:, 0]) + planes(I[:, 1])
    h = json.dumps(head, separators=(',', ':')).encode(); data = gzip.compress(struct.pack('<I', len(h)) + h + body, 9, mtime=0)
    with open(os.path.join(out, 'retina-flow.bin'), 'wb') as f: f.write(data)
    print('retina-flow.bin', len(data), 'bytes;', ', '.join(f"{t['name']} {t['n']} nodes {len(t['len'])} branches" for t in head['trees']))

def bare(out):
    import fundus as F
    P = F.Plate(1536, F.MAC['centre'], F.MAC['half']); F.save(f'{out}/fundus-bare.webp', F.grade(F.paint_disc(P, F.background(P))), q=80)
    print('fundus-bare.webp', os.path.getsize(f'{out}/fundus-bare.webp'), 'bytes')

if __name__ == '__main__':
    main(sys.argv[1])
    if len(sys.argv) > 2: bare(sys.argv[2])
