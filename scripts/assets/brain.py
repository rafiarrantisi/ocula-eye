"""Stylised cerebrum for the visual-pathway scene (mm; +x patient's right, +y superior, -z anterior).
Overall 167 x 140 x 93 mm. The folding is a Swift-Hohenberg pattern on the surface: it
gives orientation, not an atlas of named gyri."""
import sys, numpy as np, scipy.sparse as sp
from sdf import *
def hemi(P):       # right hemisphere, mirrored later
    a = ell(P, (30, 23, 4), (37, 41, 84)); b = ell(P, (27, 13, -45), (28, 27, 36)); c = ell(P, (25, 10, 62), (26, 24, 32)); f = smin(smin(a, b, 14), c, 14)
    f = smax(f, -(P[1]+6+.10*np.maximum(0, P[2]-20)), 10); t = smin(ell(P, (49, -11, -9), (18.5, 16, 33)), ell(P, (47, -9, 24), (17, 14, 30)), 10)
    syl = capsule(P, (72, 6, -38), (66, 22, 34), 2.2); f = smax(f, -syl, 5); f = smin(f, t, 3.2); return smax(f, 1.1-P[0], 1.2)
if __name__ == '__main__':
    o = sys.argv[1]; P, lo, h = grid((-2, -34, -90), (76, 70, 100), 1.9); V, T, N, ao = mesh(hemi(P), lo, h, 10); n = len(V)
    e = np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]], 1), axis=0); W = sp.coo_matrix((np.ones(len(e)*2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); D = sp.diags(1/np.asarray(W.sum(1)).ravel()); L = (D@W-sp.identity(n))*(4/(h*h)); k2 = (2*np.pi/11.5)**2
    u = np.random.default_rng(3).normal(0, .1, n); A = L/k2+sp.identity(n); M = sp.identity(n)*(1-.05*.7)+.05*(A@A); from scipy.sparse.linalg import factorized
    solve = factorized(M.tocsc())
    for _ in range(420): u = solve(u+.05*(.55*u*u-u**3))
    u = np.clip(u/np.percentile(np.abs(u), 92), -1, 1); d = 1.1*np.tanh(2.2*u)-2.5*np.clip(-u-.05, 0, 1)**.7; med = np.clip((V[:, 0]-1.5)/5, 0, 1); V2 = V+N*(d*(.3+.7*med))[:, None]
    fn = np.cross(V2[T[:, 1]]-V2[T[:, 0]], V2[T[:, 2]]-V2[T[:, 0]]); vn = np.zeros_like(V2)
    for i in range(3): np.add.at(vn, T[:, i], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True)+1e-9; vn *= np.sign((vn*N).sum(1, keepdims=True)); a2 = np.clip(ao*(.60+.40*np.clip(u+.5, 0, 1)), 0, 1)
    m = lambda x: x*np.array([-1, 1, 1]); pack(f'{o}/brain.bin', {'right': (V2.astype(np.float32), T, vn, a2), 'left': (m(V2).astype(np.float32), T[:, ::-1], m(vn), a2)})
