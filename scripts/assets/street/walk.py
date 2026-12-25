"""Cuts the pedestrian out of the walk renders and packs a 12-frame atlas.
  python walk.py <work> <day|night> <exposure> <out.webp> <ground line, px from the top of a cell>
Each frame was rendered with and without the figure. Colour = the figure alone; alpha also carries the shadow it
throws on the road, as black. Straight alpha: L = mix(background, figure, alpha) in linear light."""
import sys, json, numpy as np, cv2
from PIL import Image
w, t, ex, out, foot = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4], float(sys.argv[5]); COLS, ROWS = 4, 3
def raw(n, k): m = json.load(open(f'{w}/{n}.meta')); return np.fromfile(f'{w}/{n}.{k}.f32', np.float32).reshape(m['H'], m['W'], 4)[::-1]
clean = lambda n: raw(n, 'clean')[..., :3]; mask = lambda n: (raw(n+'A', 'albedo')[..., 3]+raw(n+'B', 'albedo')[..., 3])/2; lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
E = clean(f'w-{t}-lite'); H, W = E.shape[:2]; atlas = np.zeros((H*ROWS, W*COLS, 4), np.float32)
for i in range(12):
    F, m = clean(f'w-{t}-walk{i}'), np.clip(mask(f'w-{t}-walk{i}'), 0, 1); r = np.clip(lum(F)/np.maximum(lum(E), 1e-6), 0, 1); free = (m < .01).astype(np.float32); r = np.where(r > .93, 1, r)
    g = cv2.GaussianBlur(r*free, (0, 0), 1.1)/np.maximum(cv2.GaussianBlur(free, (0, 0), 1.1), 1e-3); far = cv2.GaussianBlur(r*free, (0, 0), 5)/np.maximum(cv2.GaussianBlur(free, (0, 0), 5), 1e-4); s = np.where(free > 0, g, far); s = np.clip((s-.02)/.95, 0, 1)
    y = np.arange(H, dtype=np.float32)[:, None]; x = np.arange(W, dtype=np.float32)[None]; keep = np.clip((y-(foot-150))/25, 0, 1)*np.clip(np.minimum(np.minimum(x, W-1-x), H-1-y)/14, 0, 1)
    if t == 'night': keep = keep*np.clip(1-(y-foot-4)/34, 0, 1)*np.clip((y-foot+26)/12, 0, 1)
    s = 1-(1-s)*keep; P = np.maximum(F-((1-m)*s)[..., None]*E, 0)*(m > .004)[..., None]; A = 1-(1-m)*s; col = P/np.maximum(A, 1e-4)[..., None]
    k = (m > .5).astype(np.float32); solid = cv2.GaussianBlur(F*k[..., None], (0, 0), 1.5)/np.maximum(cv2.GaussianBlur(k, (0, 0), 1.5), 1e-3)[..., None]; edge = (m > .004) & (m < .9); col[edge] = np.minimum(col[edge], solid[edge]*m[edge][:, None]/np.maximum(A[edge], 1e-3)[:, None]*1.25+1e-6)
    a, b = (i//COLS)*H, (i % COLS)*W; atlas[a:a+H, b:b+W, :3] = col; atlas[a:a+H, b:b+W, 3] = A
L = atlas[..., :3]*ex; v = L/(1+L); v = np.where(v <= .0031308, v*12.92, 1.055*np.power(np.maximum(v, 1e-9), 1/2.4)-.055); q = np.dstack([v, np.where(atlas[..., 3] < .012, 0, atlas[..., 3])])
Image.fromarray(np.clip(q*255+.5, 0, 255).astype(np.uint8), 'RGBA').save(out, quality=84, alpha_quality=90, method=6); print(out.split('/')[-1], q.shape, 'alpha mean', q[..., 3].mean().round(3))
