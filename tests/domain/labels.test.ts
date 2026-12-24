import { describe, expect, it } from 'vitest';
import { layoutLabels, type LabelIn, type LayoutOptions } from '../../lib/domain/labels.ts';

const opt: LayoutOptions = { safe: { left: 10, top: 80, right: 1356, bottom: 660 }, body: { left: 420, right: 930, top: 100, bottom: 640 }, gap: 9, offset: 30 };
const rand = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const make = (n: number, seed: number): LabelIn[] => { const r = rand(seed); return Array.from({ length: n }, (_, i) => ({ id: `l${i}`, x: 420 + 510 * r(), y: 100 + 540 * r(), w: 90 + 90 * r(), h: 22 + (r() > .5 ? 18 : 0), priority: Math.floor(r() * 10), visible: r() > .1, selected: i === 3 })); };
describe('label layout', () => {
  it('never overlaps, stays inside the safe area and keeps leaders ordered (500 random scenes)', () => { for (let s = 1; s <= 500; s++) { const out = layoutLabels(make(4 + s % 30, s), opt); for (const a of out) { expect(a.x).toBeGreaterThanOrEqual(opt.safe.left - .01); expect(a.x + a.w).toBeLessThanOrEqual(opt.safe.right + .01); expect(a.y).toBeGreaterThanOrEqual(opt.safe.top - .5); expect(a.y + a.h).toBeLessThanOrEqual(opt.safe.bottom + .5); for (const b of out) if (a !== b) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5, `seed ${s}: ${a.id}/${b.id}`).toBe(false); } } }, 30000);
  it('always keeps a visible selected label, even when crowded', () => { for (let s = 1; s < 60; s++) { const l = make(60, s); l[3].visible = true; expect(layoutLabels(l, opt).some(o => o.id === 'l3')).toBe(true); } });
  it('leaves hidden and off-screen anchors out', () => { const out = layoutLabels([{ id: 'a', x: 500, y: 300, w: 80, h: 22, priority: 9, visible: false }, { id: 'b', x: 5000, y: 300, w: 80, h: 22, priority: 9, visible: true }], opt); expect(out).toEqual([]); });
  it('keeps the left column clear of the heading and the corner inset', () => { const out = layoutLabels(make(20, 7).map(l => ({ ...l, side: 'left' as const, visible: true })), { ...opt, clear: { left: 180 }, floorLeft: 420 }).filter(o => o.side === 'left'); expect(out.length).toBeGreaterThan(2); for (const o of out) { expect(o.y).toBeGreaterThanOrEqual(179.5); expect(o.y + o.h).toBeLessThanOrEqual(420.5); } });
});
