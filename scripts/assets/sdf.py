"""Small signed-distance modelling kit: naive surface nets, normals and ambient
occlusion from the field, and the quantised gzip container read by the app."""
import gzip, json, struct, numpy as np

def grid(lo, hi, h):
    ax = [np.arange(a, b+h, h, dtype=np.float32) for a, b in zip(lo, hi)]
    return np.meshgrid(*ax, indexing='ij'), np.array(lo, np.float32), h
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k-np.abs(a-b), 0)**2/(4*k)
smax = lambda a, b, k: -smin(-a, -b, k)
def ell(P, c, r):
    q = [(p-c[i])/r[i] for i, p in enumerate(P)]; k0 = np.sqrt(sum(x*x for x in q)); k1 = np.sqrt(sum((x/r[i])**2 for i, x in enumerate(q)))
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def capsule(P, a, b, r):
    a, b = np.array(a, float), np.array(b, float); d = b-a; t = np.clip(sum((P[i]-a[i])*d[i] for i in range(3))/(d@d), 0, 1)
    return np.sqrt(sum((P[i]-a[i]-t*d[i])**2 for i in range(3))) - r
def noise3(P, scale, seed):
    from scipy.ndimage import map_coordinates
    g = np.random.default_rng(seed).normal(0, 1, (24, 24, 24)).astype(np.float32); return map_coordinates(g, [p/scale for p in P], order=2, mode='grid-wrap')

def surface_nets(F, lo, h):
    s = F < 0; nx, ny, nz = F.shape; cnt = np.zeros((nx-1, ny-1, nz-1), np.int8); acc = np.zeros((nx-1, ny-1, nz-1, 3), np.float32)
    I = np.indices((nx-1, ny-1, nz-1)).astype(np.float32); sl = lambda o: tuple(slice(o[i], F.shape[i]-1+o[i]) for i in range(3))
    for ax in range(3):
        o2 = [i for i in range(3) if i != ax]
        for a in (0, 1):
            for b in (0, 1):
                p = [0, 0, 0]; p[o2[0]], p[o2[1]] = a, b; q = p.copy(); q[ax] = 1; f0, f1 = F[sl(p)], F[sl(q)]; x = (f0 < 0) != (f1 < 0); t = np.where(x, f0/np.where(x, f0-f1, 1), 0)
                cnt += x; off = [np.full_like(t, p[i]) for i in range(3)]; off[ax] = t
                for i in range(3): acc[..., i] += np.where(x, off[i], 0)
    act = cnt > 0; idx = np.full(act.shape, -1, np.int32); idx[act] = np.arange(act.sum()); V = np.stack([I[i][act]+acc[..., i][act]/cnt[act] for i in range(3)], 1)*h+lo; T = []
    for ax in range(3):
        a, b = [i for i in range(3) if i != ax]; f0 = s.take(range(F.shape[ax]-1), ax); f1 = s.take(range(1, F.shape[ax]), ax); sel = f0 != f1; k = np.argwhere(sel); k = k[(k[:, a] > 0) & (k[:, b] > 0) & (k[:, a] < F.shape[a]-1) & (k[:, b] < F.shape[b]-1)]
        def c(da, db): q = k.copy(); q[:, a] -= da; q[:, b] -= db; return idx[q[:, 0], q[:, 1], q[:, 2]]
        A, B, C, D = c(1, 1), c(0, 1), c(0, 0), c(1, 0); fl = f0[tuple(k.T)] ^ (ax == 1); q1 = np.where(fl[:, None], np.c_[A, B, C], np.c_[A, C, B]); q2 = np.where(fl[:, None], np.c_[A, C, D], np.c_[A, D, C]); T += [q1, q2]
    return V.astype(np.float32), np.concatenate(T).astype(np.int32)

def sample(F, V, lo, h):
    from scipy.ndimage import map_coordinates
    return map_coordinates(F, ((V-lo)/h).T, order=1, mode='nearest')
def shade(F, V, lo, h, reach=4.):
    G = np.stack([sample(g, V, lo, h) for g in np.gradient(F, h)], 1); N = G/(np.linalg.norm(G, axis=1, keepdims=True)+1e-9); o = np.zeros(len(V)); w = 0
    for k in range(1, 6): d = reach*k/5; o += np.maximum(0, d-sample(F, V+N*d, lo, h))/d*.72**k; w += .72**k
    return N, np.clip(1-1.25*o/w, 0, 1)
def mesh(F, lo, h, reach=4., snap=2):
    V, T = surface_nets(F, lo, h)
    for _ in range(snap):       # pull vertices onto the true zero level
        G = np.stack([sample(g, V, lo, h) for g in np.gradient(F, h)], 1); V = V - (np.clip(sample(F, V, lo, h), -h, h)[:, None]*G/np.maximum((G**2).sum(1, keepdims=True), .2)).astype(np.float32)
    N, ao = shade(F, V, lo, h, reach); return V, T, N, ao

def order(V, T):               # cache- and gzip-friendly: spatially sorted triangles, first-use vertices
    c = V[T].mean(1); lo, hi = c.min(0), c.max(0); q = ((c-lo)/(hi-lo+1e-9)*31).astype(int); key = np.zeros(len(T), np.int64)
    for b in range(5):
        for i in range(3): key |= ((q[:, i] >> b) & 1).astype(np.int64) << (3*b+i)
    T = T[np.argsort(key, kind='stable')]; f = T.ravel(); u, first = np.unique(f, return_index=True); o = u[np.argsort(first)]; m = np.empty(len(V), np.int32); m[o] = np.arange(len(o)); return o, m[T]
def pack(path, parts):
    """Per mesh: byte planes of delta-coded uint16 positions, delta-coded int8 normals + AO,
    and high-water-mark coded indices. Delta + planes roughly halve the gzip size."""
    head, body = [], b''; planes = lambda x, w: b''.join(((x >> (8*k)) & 255).astype(np.uint8).tobytes() for k in range(w))
    for name, (V, T, N, ao) in parts.items():
        o, T = order(V, T); V, N, ao = V[o], N[o], ao[o]; mn = V.min(0); sc = float((V.max(0)-mn).max()/16383); f = T.ravel()
        q = np.round((V-mn)/sc).astype(np.int64); q = np.diff(q, axis=0, prepend=0).T.ravel() & 65535; n = np.c_[np.round(N*63), np.round(ao*127)].astype(np.int64); n = np.diff(n, axis=0, prepend=0).T.ravel() & 255
        hw = np.maximum.accumulate(np.r_[0, f[:-1]+1]); w = 4 if len(V) > 65535 else 2; code = (hw-f).astype(np.int64)
        head.append(dict(name=name, v=len(V), i=int(f.size), w=w, min=[round(float(x), 4) for x in mn], scale=sc, off=len(body))); body += planes(q, 2)+planes(n, 1)+planes(code, w)
    hj = json.dumps(head, separators=(',', ':')).encode()
    with open(path, 'wb') as fh: fh.write(gzip.compress(struct.pack('<I', len(hj))+hj+body, 9, mtime=0))
    import os; print(os.path.basename(path), os.path.getsize(path)//1024, 'KB', {h['name']: h['i']//3 for h in head})
