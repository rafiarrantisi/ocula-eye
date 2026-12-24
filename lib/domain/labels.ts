// Pure label layout for the teaching stage: textbook-style callouts in side
// columns with leader lines. Deterministic, no DOM. Guarantees: no overlap,
// inside the safe area, leaders never cross within a column, selection first.

export interface LabelIn { id: string; x: number; y: number; w: number; h: number; priority: number; visible: boolean; selected?: boolean; side?: 'left' | 'right' }
export interface LabelOut { id: string; side: 'left' | 'right'; x: number; y: number; w: number; h: number; ax: number; ay: number }
export interface Rect { left: number; top: number; right: number; bottom: number }
export interface LayoutOptions { safe: Rect; /** Screen bounds of the subject. */ body: Rect; gap: number; offset: number; max?: number; /** Raises the top of one column, e.g. to clear a heading. */ clear?: { left?: number; right?: number }; /** Lowers the floor of the left column, e.g. above an inset. */ floorLeft?: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Places boxes on a line at their desired y with a minimum gap (order preserved). */
export function stack(want: number[], heights: number[], top: number, bottom: number, gap: number): number[] {
  const y = want.map((v, i) => clamp(v - heights[i] / 2, top, bottom - heights[i]));
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 1; i < y.length; i++) { const need = y[i - 1] + heights[i - 1] + gap - y[i]; if (need > .01) { y[i - 1] -= need / 2; y[i] += need / 2; moved = true; } }
    for (let i = 0; i < y.length; i++) y[i] = clamp(y[i], top, bottom - heights[i]);
    if (!moved) break;
  }
  for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] + heights[i - 1] + gap);
  const over = y.length ? y[y.length - 1] + heights[y.length - 1] - bottom : 0;
  if (over > 0) { let lim = bottom; for (let i = y.length - 1; i >= 0; i--) { y[i] = Math.min(y[i], lim - heights[i]); lim = y[i] - gap; } }
  return y;
}

export function layoutLabels(input: readonly LabelIn[], o: LayoutOptions): LabelOut[] {
  const { safe, body, gap } = o, mid = (body.left + body.right) / 2;
  const live = input.filter(l => l.visible && l.x >= safe.left - 40 && l.x <= safe.right + 40 && l.y >= safe.top - 40 && l.y <= safe.bottom + 40);
  live.sort((a, b) => Number(!!b.selected) - Number(!!a.selected) || b.priority - a.priority || (a.id < b.id ? -1 : 1));
  const top = { left: Math.max(safe.top, o.clear?.left ?? 0), right: Math.max(safe.top, o.clear?.right ?? 0) }, floor = { left: Math.min(safe.bottom, o.floorLeft ?? 1e9), right: safe.bottom }, room = { left: floor.left - top.left, right: safe.bottom - top.right }, used = { left: 0, right: 0 }, col: Record<'left' | 'right', LabelIn[]> = { left: [], right: [] };
  for (const l of live.slice(0, o.max ?? 99)) {
    let s: 'left' | 'right' = l.side ?? (l.x < mid ? 'left' : 'right');
    if (used[s] + l.h + gap > room[s]) s = s === 'left' ? 'right' : 'left';
    if (used[s] + l.h > room[s]) continue; // density limit: lower priority labels wait
    used[s] += l.h + gap; col[s].push(l);
  }
  const out: LabelOut[] = [];
  for (const s of ['left', 'right'] as const) {
    const c = col[s].sort((a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : 1)); if (!c.length) continue;
    const ys = stack(c.map(l => l.y), c.map(l => l.h), top[s], floor[s], gap);
    c.forEach((l, i) => {
      const x = s === 'left' ? clamp(Math.min(body.left - o.offset, l.x - o.offset) - l.w, safe.left, safe.right - l.w) : clamp(Math.max(body.right + o.offset, l.x + o.offset), safe.left, safe.right - l.w);
      out.push({ id: l.id, side: s, x, y: ys[i], w: l.w, h: l.h, ax: l.x, ay: l.y });
    });
  }
  // The two columns may meet on narrow screens: drop the lower-priority one of any overlapping pair.
  const rank = new Map(live.map((l, i) => [l.id, i])), hit = (a: LabelOut, b: LabelOut) => a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h && b.y < a.y + a.h;
  const kept: LabelOut[] = [];
  for (const l of out.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)) if (!kept.some(k => hit(k, l))) kept.push(l);
  return kept;
}
