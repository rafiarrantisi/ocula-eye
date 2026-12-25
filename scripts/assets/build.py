"""Regenerates every generated asset (fundus plates and sculpted meshes) into public/.
Deterministic: fixed seeds, no downloads, no patient data. Needs numpy, scipy, opencv, pillow.
Usage: python scripts/assets/build.py [fundus|orbit|brain ...]"""
import os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); pub = os.path.abspath(os.path.join(here, '..', '..', 'public')); want = sys.argv[1:] or ['fundus', 'orbit', 'brain']; jobs = []
os.makedirs(f'{pub}/fundus', exist_ok=True); os.makedirs(f'{pub}/models', exist_ok=True)
if 'fundus' in want: jobs += [['fundus.py', f'{pub}/fundus', n] for n in ('wide', 'macula', 'dr', 'amd', 'rd', 'disc', 'bare')]
if 'orbit' in want: jobs.append(['orbit.py', f'{pub}/models'])
if 'brain' in want: jobs.append(['brain.py', f'{pub}/models'])
for i in range(0, len(jobs), 4):       # a few at a time: each plate needs about 1 GB
    ps = [subprocess.Popen([sys.executable, os.path.join(here, j[0]), *j[1:]], cwd=here) for j in jobs[i:i+4]]
    if any(p.wait() for p in ps): sys.exit('asset build failed')
meta = f'{pub}/fundus/fundus.json'
if os.path.exists(meta): os.replace(meta, os.path.join(here, '..', '..', 'content', 'fundus.json'))
