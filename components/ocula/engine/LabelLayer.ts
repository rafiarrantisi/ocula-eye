import { layoutLabels, type LabelOut } from '../../../lib/domain/labels';
import type { LabelSpec, Stage } from './Stage';
import type { LabelMode } from '../../../lib/domain/teach/sceneState';

// Imperative label DOM: external callouts with precise leaders. Layout is the
// pure solver in lib/domain/labels; occlusion comes from the stage's id buffer.
interface Item { spec: LabelSpec; el: HTMLButtonElement; path: SVGPathElement; halo: SVGPathElement; dot: SVGCircleElement; w: number; h: number; x: number; y: number; on: boolean; seen: boolean }
const NS = 'http://www.w3.org/2000/svg';

export class LabelLayer {
  private items = new Map<string, Item>(); private svg = document.createElementNS(NS, 'svg'); private mode: LabelMode = 'main'; private selected: string | null = null;
  onSelect?: (id: string) => void; body: () => { left: number; top: number; right: number; bottom: number } = () => ({ left: 0, top: 0, right: 1, bottom: 1 }); planar = false;
  constructor(private root: HTMLElement, private stage: Stage) { this.svg.setAttribute('class', 'lb-lines'); this.svg.setAttribute('aria-hidden', 'true'); root.appendChild(this.svg); }
  set(specs: LabelSpec[], mode: LabelMode, selected: string | null) {
    this.mode = mode; this.selected = selected; const keep = new Set<string>();
    for (const s of specs) {
      const key = `${s.pane ?? 0}:${s.id}`; keep.add(key); let it = this.items.get(key);
      if (!it) { const el = document.createElement('button'); el.type = 'button'; el.className = 'lb'; el.addEventListener('click', () => this.onSelect?.(this.items.get(key)?.spec.id ?? s.id)); const halo = document.createElementNS(NS, 'path'), path = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3.2'); halo.setAttribute('class', 'halo'); this.svg.appendChild(halo); this.svg.appendChild(path); this.svg.appendChild(dot); this.root.appendChild(el); it = { spec: s, el, path, halo, dot, w: 0, h: 0, x: NaN, y: NaN, on: false, seen: true }; this.items.set(key, it); }
      const html = s.text + '\u0000' + (s.sub ?? ''); if (it.el.dataset.t !== html) { it.el.dataset.t = html; it.el.textContent = s.text; if (s.sub) { const i = document.createElement('i'); i.textContent = s.sub; it.el.appendChild(i); } it.w = 0; }
      it.spec = s; it.el.dataset.id = s.id; for (const e of [it.el, it.path, it.dot]) e.setAttribute('data-tone', s.tone ?? ''); it.el.classList.toggle('is-sel', s.id === selected);
    }
    for (const [k, it] of this.items) if (!keep.has(k)) { it.el.remove(); it.path.remove(); it.halo.remove(); it.dot.remove(); this.items.delete(k); }
    this.update(true);
  }
  private lastMode = '';
  remeasure() { for (const it of this.items.values()) it.w = 0; }
  update(settle = false) {
    this.root.classList.toggle('moving', !settle);
    const st = this.stage, { w: W, h: H } = st.size, ins = st.insets, list = [...this.items.values()]; if (!list.length) { return; } if (st.mode !== this.lastMode) { this.lastMode = st.mode; this.remeasure(); }
    for (const it of list) if (!it.w) { it.el.style.display = ''; it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
    const side = st.mode === 'side', panes = side ? 2 : 1, out: LabelOut[] = [], GUT = 12;
    for (let p = 0; p < panes; p++) {
      const input = list.filter(it => !side || (it.spec.pane ?? 0) === p).map(it => {
        const s = it.spec, q = st.project(s.at, s.pane ?? 0), sel = s.id === this.selected; let vis = q.z < 1 && (this.mode === 'all' || (this.mode === 'main' && ((s.priority ?? 5) >= 5 || sel)) || (this.mode === 'sel' && sel));
        if (vis && st.mode === 'wipe' && s.pane !== undefined) { const cut = W * st.wipe; vis = s.pane === 0 ? q.x < cut : q.x > cut; }
        if (st.idsReady) it.seen = s.always || !s.pick || st.seen(s.pick, q.x, q.y); if (!it.seen) vis = false;
        return { id: `${s.pane ?? 0}:${s.id}`, x: q.x, y: q.y, w: it.w, h: it.h, priority: s.priority ?? 5, visible: vis, selected: sel, side: side ? (st.gutter === 'outer' ? (p ? 'right' as const : 'left' as const) : 'left' as const) : s.side };
      });
      const b = this.body(), rg = st.region, pw = (W - rg.l - rg.r) / 2, x0 = side ? rg.l + p * pw : 0, x1 = side ? rg.l + (p + 1) * pw : W, off = p && st.gutter === 'outer' ? st.insets.right - st.insets.left : 0, sb = side ? { left: b.left + p * pw + off, right: b.right + p * pw + off } : b;
      out.push(...layoutLabels(input, { safe: { left: (p ? x0 : this.uiLeft) + GUT, right: Math.min(x1 - GUT, W - this.uiRight - GUT), top: ins.top + 4, bottom: H - ins.bottom - 4 }, body: { left: sb.left, right: sb.right, top: b.top, bottom: b.bottom }, gap: 9, offset: 30, clear: p === 0 ? { left: this.titleBottom } : undefined, floorLeft: this.floor || undefined }));
    }
    const live = new Map(out.map(o => [o.id, o]));
    for (const [k, it] of this.items) {
      const o = live.get(k), on = !!o; if (on !== it.on) { it.on = on; for (const e of [it.el, it.path, it.halo, it.dot]) e.classList.toggle('on', on); if (on) it.x = NaN; } it.el.tabIndex = on ? 0 : -1; if (!o) continue;
      const e = settle || Number.isNaN(it.x) || st.reduced ? 1 : .35; it.x = Number.isNaN(it.x) ? o.x : it.x + (o.x - it.x) * e; it.y = e === 1 || Number.isNaN(it.y) ? o.y : it.y + (o.y - it.y) * e;
      if (st.idsReady && settle) it.el.classList.toggle('over', st.covers(o.x, o.y, o.w, o.h)); it.el.style.transform = `translate(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px)`; const ex = o.side === 'left' ? it.x + it.w + 5 : it.x - 5, ey = it.y + it.h / 2, kx = ex + (o.side === 'left' ? 12 : -12);
      const d = `M${ex.toFixed(1)},${ey.toFixed(1)}L${kx.toFixed(1)},${ey.toFixed(1)}L${o.ax.toFixed(1)},${o.ay.toFixed(1)}`; it.path.setAttribute('d', d); it.halo.setAttribute('d', d); it.dot.setAttribute('cx', o.ax.toFixed(1)); it.dot.setAttribute('cy', o.ay.toFixed(1));
    }
  }
  /** Bottom of the scene heading; left-hand labels stay below it. */
  titleBottom = 0; /** Top of an inset in the lower left corner; 0 = none. */ floor = 0; uiLeft = 0; uiRight = 0;
  /** For QA: every shown label box and its anchor. */
  report() { return [...this.items.values()].filter(i => i.on).map(i => ({ id: i.spec.id, pane: i.spec.pane ?? 0, x: i.x, y: i.y, w: i.el.offsetWidth, h: i.el.offsetHeight, ax: Number(i.dot.getAttribute('cx')), ay: Number(i.dot.getAttribute('cy')), pick: i.spec.pick })); }
  dispose() { this.svg.remove(); for (const i of this.items.values()) i.el.remove(); this.items.clear(); }
}
