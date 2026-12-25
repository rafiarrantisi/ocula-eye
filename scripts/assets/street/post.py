"""Encodes the denoised linear renders written by render.mjs (row 0 = bottom, rgb + 1/distance).
  python post.py still <work> <name> <out.webp> <exposure> <quality>    value = sRGB_OETF(L / (1 + L)), L = radiance * exposure
  python post.py depth <work> <name> <out.webp>                         1/distance, 0..2.5 dioptres -> 0..255, lossless"""
import sys, json, numpy as np, cv2
from PIL import Image
mode, w, n, out = sys.argv[1:5]; m = json.load(open(f'{w}/{n}.meta')); a = np.fromfile(f'{w}/{n}.clean.f32', np.float32).reshape(m['H'], m['W'], 4)[::-1]
if mode == 'still':
    L = np.maximum(a[..., :3], 0)*float(sys.argv[5]); v = L/(1+L); v = np.where(v <= .0031308, v*12.92, 1.055*np.power(np.maximum(v, 1e-9), 1/2.4)-.055)
    Image.fromarray(np.clip(v*255+np.random.default_rng(1).random(v.shape, np.float32)*.8+.1, 0, 255).astype(np.uint8)).save(out, quality=int(sys.argv[6]), method=6); y = L @ np.array([.2126, .7152, .0722], np.float32); print(out.split('/')[-1], 'L percentiles 5/50/95/99.9', np.percentile(y, [5, 50, 95, 99.9]).round(3), 'max', y.max().round(1))
else:
    z = cv2.resize(a[..., 3].copy(), (1024, 576), interpolation=cv2.INTER_AREA); v = np.clip(z/2.5*255+.5, 0, 255).astype(np.uint8); Image.fromarray(v).save(out, lossless=True, method=6); print('vergence max', float(z.max()), 'levels', len(np.unique(v)))
