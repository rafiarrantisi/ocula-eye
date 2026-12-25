'use client';
/* eslint-disable react-hooks/refs -- extras receive visit(), which reads refs only when called, never during render */
/* eslint-disable react-hooks/set-state-in-effect -- stored preferences, WebGL support and idle state exist only in the browser */
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, Contrast, Eraser, EyeOff, Flashlight, Info, Layers, Link2, Maximize, MoveHorizontal, Pause, PenLine, Play, Pointer as PointerIcon, RotateCcw, Rotate3d, SlidersHorizontal, Tag, Trash2, Undo2, X } from 'lucide-react';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/plus-jakarta-sans/wght-italic.css';
import './ocula.css';
import { defaultState, parseTeachUrl, serializeTeachUrl, type LabelMode, type ParamValues, type SceneShape, type TeachState } from '../../lib/domain/teach/sceneState';
import { parseAtlasUrl, serializeAtlasUrl } from '../../lib/domain/atlasUrl';
import { tr, type SceneDef } from '../../content/scenes/types';
import { lectures, lectureItem } from '../../content/lectures';
import { GROUPS, TOPICS, topicOf, type Topic } from './catalog';
import { REPRESENTATION, SHORTCUTS, UI } from './strings';
import { Annotation, Controls, Fold, IconButton, Laser, MenuItem, Sheet, Spot, type Pointer, type Stroke } from './Pieces';
import { Mark } from './Mark';
import type { SceneHost, SceneInput } from './engine/host';
import type { ExtraProps } from './extras';

const References = lazy(() => import('./References'));
const SAVED = 'ocula-bookmarks', THEME = 'ocula-theme', MODES: LabelMode[] = ['main', 'all', 'sel', 'off'];
interface Saved { title: string; search: string; path?: string }
const shapeOf = (d: SceneDef): SceneShape => ({ id: d.id, steps: d.steps.length, params: d.params, stepSets: d.steps.map(s => s.set ?? {}) });
type Extras = { Inset?: ComponentType<ExtraProps>; Panel?: ComponentType<ExtraProps>; about?: (p: Pick<ExtraProps, 'input'>) => { title: string; sub?: string; lead: string; folds: { title: string; text: string }[]; claims: string[] } | null; known?: readonly string[]; /** Parameters implied by a selection. */ onSelect?: (id: string | null) => ParamValues };
const extrasOf: Record<string, () => Promise<{ default: Extras }>> = { atlas: () => import('./extras/atlas'), 'visual-pathway': () => import('./extras/fields'), imaging: () => import('./extras/fields'), glaucoma: () => import('./extras/glaucoma'), 'patient-view': () => import('./extras/perception'), 'retinal-flow': () => import('./extras/flow'), 'pupil-dynamics': () => import('./extras/dynamics'), 'eye-movement': () => import('./extras/dynamics'), 'live-retina': () => import('./extras/retina'), 'own-eyes': () => import('./extras/own') };
interface Live { topic: Topic; def: SceneDef; extras: Extras; state: TeachState; lecture: { id: string; pos: number } | null }

/** Native history calls: the framework wraps history on the window object and would turn a topic change into a page load. */
const go2 = (kind: 'pushState' | 'replaceState', url: string) => History.prototype[kind].call(window.history, { ocula: 1 }, '', url);
const pathFor = (id: string) => (id === 'atlas' ? '/' : '/ajar');
const searchFor = (l: Live) => { const base = l.topic.id === 'atlas' ? serializeAtlasUrl(l.state, shapeOf(l.def)) : serializeTeachUrl(l.state, shapeOf(l.def)); return l.lecture ? `${base}${base ? '&' : '?'}lecture=${l.lecture.id}&pos=${l.lecture.pos}` : base; };

/** Fetched alongside the scene definition instead of after it, so nothing waits in a queue. */
const engine = () => import('./engine/host');
async function open(id: string, search?: string, keep?: { lang: TeachState['lang']; labels: LabelMode }, step = 0): Promise<Live> {
  const topic = topicOf(id) ?? TOPICS[0]; if (typeof window !== 'undefined') { void engine(); void topic.view(); } const [{ default: def }, ex] = await Promise.all([topic.def(), extrasOf[topic.id]?.() ?? Promise.resolve({ default: {} as Extras })]), shape = shapeOf(def);
  const q = search ?? '', state = q ? (topic.id === 'atlas' ? parseAtlasUrl(q, shape, ex.default.known ?? []) : parseTeachUrl(q, [shape]).state) : defaultState(shape, step);
  if (!state.selected && def.steps[state.step].select) state.selected = def.steps[state.step].select!;
  return { topic, def, extras: ex.default, state: { ...state, ...keep, params: { ...state.params, ...(ex.default.onSelect?.(state.selected) ?? {}) } }, lecture: null };
}
async function fromUrl(path: string, search: string): Promise<Live> {
  const q = new URLSearchParams(search), lec = lectures.find(l => l.id === q.get('lecture'));
  if (lec) { const pos = Math.max(0, Math.min(lec.items.length - 1, Number(q.get('pos') ?? 0) || 0)), it = lectureItem(lec, pos), same = q.get('scene') === it.scene && Number(q.get('step') ?? 0) === it.step, live = await open(it.scene, same ? search : undefined, same ? undefined : { lang: q.get('lang') === 'en' ? 'en' : 'id', labels: 'main' }, it.step); return { ...live, lecture: { id: lec.id, pos } }; }
  const id = q.get('scene'); return open(id && topicOf(id) ? id : path.startsWith('/ajar') ? 'optics' : 'atlas', search);
}

export default function OculaApp() {
  const [live, setLive] = useState<Live | null>(null), [booted, setBooted] = useState(false), [status, setStatus] = useState<'loading' | 'ready' | 'nogl' | 'error'>('loading'), [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [gallery, setGallery] = useState<null | 'topics' | 'lectures' | 'saved'>(null), [pop, setPop] = useState<null | 'labels' | 'draw' | 'quiz'>(null), [panel, setPanel] = useState(false), [presenting, setPresenting] = useState(false), [bare, setBare] = useState(false), [quiet, setQuiet] = useState(false);
  const [playing, setPlaying] = useState(true), [answers, setAnswers] = useState<Record<string, number | 'shown'>>({}), [tool, setTool] = useState<Pointer>('none'), [ink, setInk] = useState<Record<string, Stroke[]>>({}), [saved, setSaved] = useState<Saved[]>([]), [toast, setToast] = useState(''), [wipe, setWipe] = useState(.5), [size, setSize] = useState({ w: 0, h: 0 });
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null), titleRef = useRef<HTMLElement>(null), host = useRef<SceneHost | null>(null), shown = useRef(''), liveRef = useRef<Live | null>(null), navToken = useRef(0);
  useLayoutEffect(() => { liveRef.current = live; }, [live]);

  // Two narrow panes side by side waste a portrait screen: show the same comparison as a wipe there.
  const raw = live?.state, portrait = size.w > 0 && size.w - (raw && raw.drawer !== 'none' && size.w >= 760 ? 464 : 0) < size.h * .82, s = useMemo(() => (raw && portrait && raw.params.cmp === 'side' ? { ...raw, params: { ...raw.params, cmp: 'wipe' } } : raw), [raw, portrait]), def = live?.def, step = def && s ? def.steps[s.step] : null, lang = s?.lang ?? 'id', t = UI[lang], key = def && step ? `${def.id}:${step.id}` : '', answer = answers[key], revealed = !step?.prediction || answer !== undefined;
  const input: SceneInput | null = useMemo(() => (s ? { step: s.step, params: s.params, lang: s.lang, labels: s.labels, selected: s.selected, playing, revealed } : null), [s, playing, revealed]);
  const flash = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast(''), 1700); }, []);
  const patch = useCallback((p: Partial<TeachState>) => setLive(l => (l ? { ...l, state: { ...l.state, ...p } } : l)), []);
  const setParams = useCallback((p: ParamValues) => setLive(l => (l ? { ...l, state: { ...l.state, params: { ...l.state.params, ...p }, selected: 'ctx' in p ? null : l.state.selected, view: 'cam' in p || 'ctx' in p ? null : l.state.view } } : l)), []);

  /* ── start, URL and navigation ── */
  useEffect(() => {
    const th = (() => { try { return localStorage.getItem(THEME); } catch { return null; } })(); if (th === 'dark' || th === 'light') setTheme(th); try { setSaved(JSON.parse(localStorage.getItem(SAVED) ?? '[]')); } catch { /* start empty */ }
    let off = false; const load = () => { const n = ++navToken.current; fromUrl(location.pathname, location.search).then(l => { if (!off && n === navToken.current) setLive(l); }).catch(() => setStatus('error')); }; load();
    // Back/forward stay inside the running app: app/layout.tsx calls this ahead of the framework router.
    const w = window as Window & { __oculaBack?: () => boolean }; w.__oculaBack = () => { if (location.pathname !== '/' && location.pathname !== '/ajar') return false; load(); return true; }; return () => { off = true; delete w.__oculaBack; };
  }, []);
  useEffect(() => { if (!live) return; const u = pathFor(live.topic.id) + searchFor(live); if (u !== location.pathname + location.search) go2('replaceState', u); document.title = `${tr(live.topic.title, live.state.lang)} · Ocula`; document.documentElement.lang = live.state.lang; }, [live]);
  const visit = useCallback(async (id: string, search?: string, stepNo = 0, lecture: Live['lecture'] = null, sel?: string) => {
    const n = ++navToken.current, cur = liveRef.current; setGallery(null); setPop(null); setPanel(false);
    try { const next = await open(id, search, cur ? { lang: cur.state.lang, labels: cur.state.labels } : undefined, stepNo); if (n !== navToken.current) return; if (sel) next.state.selected = sel; next.lecture = lecture; if (cur && cur.topic.id !== id) go2('pushState', pathFor(id) + searchFor(next)); setLive(next); } catch { setStatus('error'); }
  }, []);

  /* ── WebGL host: created once, survives every topic change ── */
  useEffect(() => {
    let dead = false; const probe = document.createElement('canvas'); if (!(probe.getContext('webgl2'))) { setStatus('nogl'); return; }
    engine().then(({ SceneHost }) => { if (dead) return; const h = new SceneHost(canvas.current!, stage.current!, layer.current!); host.current = h; (window as unknown as { ocula: SceneHost }).ocula = h; h.onSelect = id => { const l = liveRef.current; if (!l) return; const sel = id && id !== l.state.selected ? id : null; patch({ selected: sel, params: { ...l.state.params, ...(l.extras.onSelect?.(sel) ?? {}) } }); }; h.onPose = p => patch({ view: p }); h.onParams = p => setParams(p); h.open = (path, search) => { const n = ++navToken.current; void fromUrl(path, search).then(l => { if (n === navToken.current) setLive(l); }); }; setSize({ w: innerWidth, h: innerHeight }); }).catch(() => setStatus('error'));
    return () => { dead = true; host.current?.dispose(); host.current = null; };
  }, [patch, setParams]);
  useEffect(() => {
    const h = host.current; if (!h || !live || !input) return; h.theme = theme;
    if (shown.current !== live.topic.id) { shown.current = live.topic.id; setStatus('loading'); h.show(live.topic.id, live.topic.view, input, live.state.view).then(ok => { if (ok) { setStatus('ready'); setBooted(true); } }).catch(e => { console.error(e); shown.current = ''; setStatus('error'); }); }
    else h.update(input).catch(e => { console.error(e); setStatus('error'); });
  }, [live, input, size.w === 0, theme]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { host.current?.setTheme(theme); try { localStorage.setItem(THEME, theme); } catch { /* private mode */ } }, [theme, size.w === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { host.current?.stage.setWipe(wipe); }, [wipe]);
  useEffect(() => { const f = () => setSize({ w: innerWidth, h: innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  // Safe area for the subject: chrome, open sheets, then label gutters.
  const sheet = s ? s.drawer !== 'none' : false, small = size.w < 760, labelled = s?.labels !== 'off';
  useEffect(() => {
    const h = host.current; if (!h || !size.w) return; const ro = new ResizeObserver(() => apply()); const g0 = () => (!labelled ? 24 : small ? 12 : Math.min(320, size.w * .135) * (presenting ? 1.2 : 1)) + (sheet || small ? 0 : 34); const apply = () => {
      const dockH = bare ? 0 : (dock.current?.offsetHeight ?? 60) + (small ? 36 : 20), mob = small && (sheet || panel), wide = Math.min(320, size.w * .135) * (presenting ? 1.2 : 1), R = !small && sheet ? 464 : bare ? 0 : small ? 0 : 62, L = !small && panel ? 356 : 0, side = s?.params.compare || (s?.params.cmp === 'side'), sh = !small && sheet ? 464 : 0;
      h.labels.uiLeft = L; h.labels.uiRight = R; const ins = small ? undefined : root.current?.querySelector('.oc-inset[data-floor]')?.getBoundingClientRect(), tr0 = titleRef.current?.getBoundingClientRect(), pi = g0(); root.current?.style.setProperty('--dock', `${dock.current?.offsetHeight ?? 60}px`); root.current?.style.setProperty('--ps', String(side ? (pi - 10) / 2 : 0)); h.labels.titleBottom = bare || !tr0 ? 0 : (small ? root.current?.querySelector('.oc-inset[data-floor]')?.getBoundingClientRect().bottom ?? tr0.bottom : tr0.bottom) + 10; h.labels.floor = ins && !bare ? ins.top - 8 : 0; const g = !labelled ? 24 : small ? (side ? 12 : 74) : wide; h.stage.setInsets(side ? { left: pi, right: 10, top: small ? 104 : 78, bottom: dockH + 44 } : { left: L + g, right: R + g, top: bare ? 24 : presenting ? 40 : small ? 104 : 78, bottom: mob ? size.h * .62 : dockH + (small ? 66 : 14) }, side ? { l: L, r: sh } : { l: 0, r: 0 });
    }; apply(); if (dock.current) ro.observe(dock.current); return () => ro.disconnect();
  }, [size, sheet, panel, small, bare, presenting, labelled, def, s, status]);
  useEffect(() => { host.current?.labels.remeasure(); host.current?.labels.update(true); }, [presenting, size]);
  useEffect(() => { document.fonts?.ready.then(() => { host.current?.labels.remeasure(); host.current?.labels.update(true); }); }, [status]);

  /* ── teaching actions ── */
  const go = useCallback((d: number) => { const l = liveRef.current; if (!l) return; setPop(null);
    if (l.lecture) { const lec = lectures.find(x => x.id === l.lecture!.id)!, pos = Math.max(0, Math.min(lec.items.length - 1, l.lecture.pos + d)); if (pos === l.lecture.pos) return; const it = lectureItem(lec, pos); if (it.scene !== l.topic.id) { void visit(it.scene, undefined, it.step, { id: lec.id, pos }); return; } setLive({ ...l, lecture: { id: lec.id, pos }, state: stepTo(l, it.step) }); return; }
    const n = Math.max(0, Math.min(l.def.steps.length - 1, l.state.step + d)); if (n !== l.state.step) setLive({ ...l, state: stepTo(l, n) }); }, [visit]);
  const restart = useCallback(() => { const l = liveRef.current; if (!l) return; setAnswers({}); setInk({}); setWipe(.5); setPop(null); setLive({ ...l, state: { ...defaultState(shapeOf(l.def), 0), lang: l.state.lang } }); host.current?.recentre(); }, []);
  const recentre = useCallback(() => { patch({ view: null }); host.current?.recentre(); }, [patch]);
  const bookmark = useCallback(() => { const l = liveRef.current; if (!l) return; const e = { title: `${tr(l.topic.title, l.state.lang)} · ${tr(l.def.steps[l.state.step].title, l.state.lang)}`, search: searchFor(l), path: pathFor(l.topic.id) }; setSaved(b => { const n = [e, ...b.filter(x => x.search !== e.search || x.path !== e.path)].slice(0, 40); try { localStorage.setItem(SAVED, JSON.stringify(n)); } catch { /* storage blocked */ } return n; }); flash(UI[l.state.lang].saved); }, [flash]);
  const share = async () => { try { await navigator.clipboard.writeText(location.href); flash(t.copied); } catch { flash(location.href); } };
  const present = useCallback((on: boolean) => { setPresenting(on); setBare(false); setGallery(null); if (on) { patch({ drawer: 'none' }); setPanel(false); document.documentElement.requestFullscreen?.().catch(() => { /* still presents in the window */ }); } else if (document.fullscreenElement) void document.exitFullscreen().catch(() => { /* already left */ }); }, [patch]);
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setPresenting(false); }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => { if (!presenting && !bare) { setQuiet(false); return; } let id = 0; const f = () => { setQuiet(false); clearTimeout(id); id = window.setTimeout(() => setQuiet(true), 2600); }; f(); window.addEventListener('pointermove', f); window.addEventListener('focusin', f); return () => { clearTimeout(id); window.removeEventListener('pointermove', f); window.removeEventListener('focusin', f); }; }, [presenting, bare]);
  useEffect(() => { const f = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement, l = liveRef.current; if (!l || el.closest('input,select,textarea')) return; const k = e.key.toLowerCase();
    if (k === 'escape') { if (pop) setPop(null); else if (gallery) setGallery(null); else if (tool !== 'none') setTool('none'); else if (bare) setBare(false); else if (l.state.drawer !== 'none') patch({ drawer: 'none' }); else if (panel) setPanel(false); else if (presenting) present(false); else if (l.state.selected) patch({ selected: null }); return; }
    if (e.ctrlKey && k === 'z') { setInk(x => ({ ...x, [key]: (x[key] ?? []).slice(0, -1) })); e.preventDefault(); return; } if (e.ctrlKey || e.metaKey || e.altKey || (gallery && k !== 't')) return;
    const m: Record<string, () => void> = { arrowright: () => go(1), pagedown: () => go(1), arrowleft: () => go(-1), pageup: () => go(-1), ' ': () => { if (!el.closest('button,summary')) setPlaying(p => !p); }, p: () => present(!presenting), f: () => present(!presenting), h: () => setBare(b => !b), l: () => patch({ labels: MODES[(MODES.indexOf(l.state.labels) + 1) % 4] }), i: () => patch({ drawer: l.state.drawer === 'none' ? 'info' : 'none' }), s: () => patch({ drawer: l.state.drawer === 'source' ? 'none' : 'source' }), n: () => patch({ drawer: l.state.drawer === 'notes' ? 'none' : 'notes' }), t: () => setGallery(g => (g ? null : 'topics')), d: () => setTool(x => (x === 'pen' ? 'none' : 'pen')), a: () => setTool(x => (x === 'pen' ? 'none' : 'pen')), x: () => setTool(x => (x === 'laser' ? 'none' : 'laser')), o: () => setTool(x => (x === 'spot' ? 'none' : 'spot')), c: () => setInk(x => ({ ...x, [key]: [] })), b: bookmark, r: restart, '0': recentre };
    if (m[k]) { m[k](); if (k !== ' ' || !el.closest('button,summary')) e.preventDefault(); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });

  const lec = live?.lecture ? lectures.find(l => l.id === live.lecture!.id) : null, total = lec ? lec.items.length : def?.steps.length ?? 0, idx = lec ? live!.lecture!.pos : s?.step ?? 0;
  const ep: ExtraProps | null = live && input ? { input, def: live.def, set: setParams, select: id => patch({ selected: id }), visit, t } : null, about = live && input ? live.extras.about?.({ input }) : null, Inset = live?.extras.Inset, Panel = live?.extras.Panel;
  const guarded = !!def?.guard && !revealed, reads = def?.readout && s && !guarded ? def.readout(s.params, s.step) : [], ctl = def?.controls?.filter(c => !c.when || c.when(s!.params, s!.step)) ?? [], cmp = s?.params.cmp ?? (s?.params.compare ? 'side' : null), wiping = cmp === 'wipe' && !!def?.compare?.(s!.params, s!.step), halves = cmp === 'side' || wiping;
  const names = (def?.paneNames ?? (() => [{ id: 'Normal', en: 'Normal' }, { id: 'Patologis', en: 'Disease' }]))(s?.params ?? {}, s?.step ?? 0);
  const pl = panel && !small ? 356 : 0, pr = sheet && !small ? 400 : 0, mid = (pl + size.w - pr) / 2;
  const title = about && s?.selected ? about.title : step ? tr((s!.step === 0 && def!.titleFor?.(s!.params, s!.step)) || step.title, lang) : 'Ocula', preload = (x: Topic) => { void x.def(); void x.view(); };

  return <div ref={root} className={`oc ${presenting ? 'presenting' : ''} ${bare ? 'bare' : ''} ${quiet ? 'quiet' : ''} ${tool === 'laser' ? 'oc-point' : ''}`} data-theme={theme} data-topic={live?.topic.id} data-step={s?.step} data-status={status} data-cmp={cmp ?? undefined} style={{ '--fit': size.w ? Math.max(1, Math.min(1.4, size.w / 1440, size.h / 860)).toFixed(3) : 1 } as React.CSSProperties}>
    <a className="oc-skip" href="#oc-stage">{t.skip}</a>
    <main id="oc-stage" className="oc-stage" ref={stage} aria-label={title}><canvas ref={canvas} tabIndex={0} aria-label={title} />{live && (status === 'nogl' || !booted) && <div className="oc-poster" data-wait={status !== 'nogl' || undefined}><img src={`/posters/${live.topic.id === 'atlas' && live.state.params.ctx === 'orbit' ? 'orbit' : live.topic.id}${status === 'nogl' ? '' : '-s'}.webp`} alt={status === 'nogl' ? title : ''} /></div>}</main>
    <div className="oc-labels" ref={layer} />
    {status === 'loading' && <p className="oc-load" role="status"><i />{t.loading}</p>}{status === 'nogl' && <p className="oc-note" role="status">{t.noGl}</p>}{status === 'error' && <p className="oc-note" role="alert">{t.failed} <button type="button" className="oc-act" onClick={() => location.reload()}>{t.retry}</button></p>}
    <Annotation tool={tool} strokes={ink[key] ?? []} onChange={x => setInk(m => ({ ...m, [key]: x }))} />{tool === 'laser' && <Laser />}{tool === 'spot' && <Spot />}
    {wiping && <div className="oc-wipe" role="slider" aria-label={lang === 'id' ? 'Batas normal dan patologis' : 'Normal and disease boundary'} aria-valuenow={Math.round(wipe * 100)} aria-valuemin={4} aria-valuemax={96} tabIndex={0} style={{ left: `${wipe * 100}%` }} onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { setWipe(w => Math.max(.04, Math.min(.96, w + (e.key === 'ArrowLeft' ? -.03 : .03)))); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); } }} onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e => { if (e.buttons) setWipe(Math.max(.04, Math.min(.96, e.clientX / size.w))); }}><span><MoveHorizontal /></span></div>}
    {cmp === 'side' && <div className="oc-split" style={{ left: mid, bottom: 'calc(var(--dock,60px) + 34px)' }} />}
    {halves && !guarded && <div className="oc-panes" style={{ bottom: 'calc(var(--dock,60px) + 40px)' }}><span className="oc-pane" style={{ left: wiping ? `${wipe * 50}%` : (pl + mid) / 2 }}>{tr(names[0], lang)}</span><span className="oc-pane" style={{ left: wiping ? `${50 + wipe * 50}%` : (mid + size.w - pr) / 2, color: 'var(--lesion)' }}>{tr(names[1], lang)}</span></div>}

    <header className="oc-top">
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="oc-brand" href="/" onClick={e => { e.preventDefault(); void visit('atlas'); }}><Mark /><span>Ocula</span></a>
      <button type="button" className="oc-topic" aria-expanded={gallery !== null} onClick={() => setGallery(g => (g ? null : 'topics'))} title={`${t.topics} (T)`}><b>{lec ? tr(lec.title, lang) : live ? tr(live.topic.title, lang) : t.topics}</b><ChevronDown /></button>
      <span className="oc-gap" />
      <IconButton className="hide-s" label={t.share} onClick={share}><Link2 /></IconButton><IconButton label={t.save} keys="B" onClick={bookmark}><Bookmark /></IconButton><IconButton label={t.theme} onClick={() => setTheme(x => (x === 'light' ? 'dark' : 'light'))}><Contrast /></IconButton>
      <button type="button" className="oc-ib oc-lang" aria-label={t.lang} title={t.lang} onClick={() => patch({ lang: lang === 'id' ? 'en' : 'id' })}>{lang === 'id' ? 'ID' : 'EN'}</button>
      <button type="button" className="oc-cta" onClick={() => present(true)} title={`${t.present} (P)`} aria-label={t.present}><Maximize /><span>{t.present}</span></button>
    </header>

    {live && !gallery && <section ref={titleRef} className="oc-title" key={`${live.topic.id}:${s!.step}:${s!.selected ?? ''}`} style={panel && !small ? { left: 380 } : undefined}><h1>{title}</h1>{about?.sub && s?.selected && <p className="lat">{about.sub}</p>}
      {reads.length > 0 && <dl className="oc-reads" aria-live="polite">{reads.map(r => <div key={r.label.id} className={r.tone ?? ''}><dt>{tr(r.label, lang)}</dt><dd>{typeof r.value !== 'string' ? tr(r.value, lang) : lang === 'id' ? r.value.replace(/(\d)\.(\d)/g, '$1,$2') : r.value}</dd></div>)}</dl>}</section>}
    {Inset && ep && !gallery && <Inset {...ep} />}

    {live && <nav className="oc-rail" aria-label={t.tools} style={sheet && !small ? { right: 418 } : undefined}>
      {Panel && <IconButton label={t.structures} active={panel} onClick={() => setPanel(p => !p)}><Layers /></IconButton>}
      <IconButton label={t.info} keys="I" active={sheet} onClick={() => patch({ drawer: sheet ? 'none' : 'info' })}><Info /></IconButton>
      <IconButton label={t.labels} keys="L" expanded={pop === 'labels'} onClick={() => setPop(p => (p === 'labels' ? null : 'labels'))}><Tag /></IconButton>
      <IconButton className="hide-s" label={t.annotate} keys="D" expanded={pop === 'draw'} active={tool !== 'none' || undefined} onClick={() => setPop(p => (p === 'draw' ? null : 'draw'))}><PenLine /></IconButton>
      <IconButton label={t.fit} keys="0" onClick={recentre}><Rotate3d /></IconButton><IconButton className="hide-s" label={t.hideUi} keys="H" onClick={() => setBare(true)}><EyeOff /></IconButton>
      {pop === 'labels' && <div className="oc-pop" role="menu">{([['off', t.labelOff], ['main', t.labelMain], ['sel', t.labelSel], ['all', t.labelAll]] as const).map(([m, n]) => <MenuItem key={m} on={s!.labels === m} onClick={() => { patch({ labels: m }); setPop(null); }}>{n}</MenuItem>)}</div>}
      {pop === 'draw' && <div className="oc-pop" role="menu">{([['pen', t.pen, PenLine], ['laser', t.laser, PointerIcon], ['spot', t.spot, Flashlight]] as const).map(([m, n, I]) => <MenuItem key={m} icon={<I />} on={tool === m} onClick={() => { setTool(x => (x === m ? 'none' : m)); setPop(null); }}>{n}</MenuItem>)}<MenuItem icon={<Undo2 />} onClick={() => setInk(x => ({ ...x, [key]: (x[key] ?? []).slice(0, -1) }))}>{t.undo}</MenuItem><MenuItem icon={<Eraser />} onClick={() => { setInk(x => ({ ...x, [key]: [] })); setPop(null); }}>{t.clear}</MenuItem></div>}
    </nav>}

    {live && s && <div className="oc-dock" ref={dock} style={small ? undefined : { marginLeft: ((panel ? 356 : 0) - (sheet ? 400 : 0)) / 2 }}>
      {pop === 'quiz' && step?.prediction && <div className="oc-quiz" role="dialog" aria-label={t.ask}><h2>{tr(step.prediction.question, lang)}</h2><div className="opts">{step.prediction.options.map((o, i) => <button type="button" key={i} disabled={revealed} className={revealed && i === step.prediction!.answer ? 'right' : answer === i ? 'wrong' : ''} onClick={() => setAnswers(a => ({ ...a, [key]: i }))}>{tr(o, lang)}</button>)}{!revealed && <button type="button" className="show" onClick={() => setAnswers(a => ({ ...a, [key]: 'shown' }))}>{t.reveal}</button>}</div>{revealed && <p aria-live="polite">{tr(step.prediction.reveal, lang)}</p>}</div>}
      {ctl.length > 0 && !guarded && pop !== 'quiz' && <div className="oc-ctl" role="group" aria-label={t.controls}><Controls specs={def!.params} defs={ctl} params={s.params} step={s.step} lang={lang} set={setParams} trigger={n => host.current?.trigger(n)} visit={(id, q, n) => void visit(id, q, n)} /></div>}
      <div className="oc-nav"><IconButton label={t.prev} keys="←" onClick={() => go(-1)} disabled={idx === 0}><ChevronLeft /></IconButton>
        {total > 9 ? <span className="oc-count">{idx + 1} / {total}</span> : <div className="oc-dots">{Array.from({ length: total }, (_, i) => <button type="button" key={i} aria-current={i === idx ? 'step' : undefined} aria-label={`${i + 1}${lec ? '' : `. ${tr(def!.steps[i].title, lang)}`}`} title={lec ? undefined : tr(def!.steps[i].title, lang)} onClick={() => go(i - idx)} />)}</div>}
        <IconButton label={t.next} keys="→" onClick={() => go(1)} disabled={idx >= total - 1}><ChevronRight /></IconButton>
        {def!.animated && <IconButton label={playing ? t.pause : t.play} keys="Space" onClick={() => setPlaying(p => !p)}>{playing ? <Pause /> : <Play />}</IconButton>}<IconButton label={t.reset} keys="R" onClick={restart}><RotateCcw /></IconButton>
        {step?.prediction && <button type="button" className="oc-ask" aria-expanded={pop === 'quiz'} onClick={() => setPop(p => (p === 'quiz' ? null : 'quiz'))}>{t.ask}</button>}
        {lec && <IconButton label={t.exitLecture} onClick={() => setLive({ ...live, lecture: null })}><X /></IconButton>}</div>
    </div>}
    {live && !(sheet && size.w < 1200) && <button type="button" className="oc-tag" onClick={() => patch({ drawer: 'info' })} title={tr(def!.cue, lang)}><SlidersHorizontal />{tr(REPRESENTATION[def!.representation], lang)}</button>}

    {panel && Panel && ep && <Sheet left title={t.structures} onClose={() => setPanel(false)} close={t.close}><Panel {...ep} /></Sheet>}
    {live && s && s.drawer !== 'none' && step && <Sheet key={`${live.topic.id}${s.selected}${s.drawer}`} title={about && s.selected ? about.title : tr(step.title, lang)} sub={about && s.selected ? about.sub : tr(live.topic.title, lang)} onClose={() => patch({ drawer: 'none' })} close={t.close}>
      <p className="oc-lead">{about ? about.lead : guarded ? tr(step.prediction!.question, lang) : tr(step.body, lang)}</p>
      {about?.folds.map((f, i) => <Fold key={f.title} title={f.title} open={i === 0 && s.drawer === 'info'}>{f.text}</Fold>)}
      {!about && step.prediction && revealed && <Fold title={t.explain} open={s.drawer === 'info'}>{tr(step.prediction.reveal, lang)}</Fold>}
      <Fold title={t.notes} open={s.drawer === 'notes'}><dl><dt>{t.objective}</dt><dd>{tr(def!.objective, lang)}</dd><dt>{t.question}</dt><dd>{tr(def!.question, lang)}</dd><dt>{t.answer}</dt><dd>{tr(def!.reveal, lang)}</dd><dt>{t.misconception}</dt><dd>{tr(def!.misconception, lang)}</dd></dl></Fold>
      <Fold title={t.limits}>{tr(def!.cue, lang)}</Fold><Fold title={t.refs} open={s.drawer === 'source'}><Suspense fallback={null}><References claims={about && s.selected ? about.claims : step.claims} lang={lang} t={t} /></Suspense></Fold>
      <Fold title={t.shortcuts}><div className="oc-keys">{SHORTCUTS.map(([k, d]) => <span key={k} style={{ display: 'contents' }}><kbd>{k}</kbd><span>{tr(d, lang)}</span></span>)}</div></Fold>
    </Sheet>}

    {gallery && <div className="oc-gal" role="dialog" aria-label={t.topics}><header><span className="oc-brand"><Mark /></span><div className="oc-seg" role="tablist">{([['topics', t.topics], ['lectures', t.lectures], ['saved', t.bookmarks]] as const).map(([k, n]) => <button type="button" role="tab" key={k} aria-selected={gallery === k} aria-pressed={gallery === k} onClick={() => setGallery(k)}>{n}</button>)}</div><span className="oc-gap" /><IconButton label={t.close} keys="Esc" onClick={() => setGallery(null)}><X /></IconButton></header>
      {gallery === 'topics' && GROUPS.map(g => { const xs = TOPICS.filter(x => x.group === g.id); return xs.length > 0 && <section key={g.id}><h2>{tr(g.title, lang)}</h2><div className="oc-cards">{xs.map(x => { const on = live?.topic.id === x.id && !x.search; return <button type="button" key={x.poster ?? x.id} className="oc-card" aria-current={on || undefined} onPointerEnter={() => preload(x)} onFocus={() => preload(x)} onClick={() => void visit(x.id, x.search)}><img src={`/posters/${x.poster ?? x.id}-s.webp`} alt="" loading="lazy" width={320} height={200} /><span>{tr(x.title, lang)}</span></button>; })}</div></section>; })}
      {gallery === 'lectures' && <section><h2>{t.lectures}</h2><div className="oc-cards">{lectures.map(l => <button type="button" key={l.id} className="oc-card" onClick={() => void visit(l.items[0].scene, undefined, l.items[0].step, { id: l.id, pos: 0 })}><img src={`/posters/${topicOf(l.items[0].scene)?.poster ?? l.items[0].scene}-s.webp`} alt="" loading="lazy" width={320} height={200} /><span>{tr(l.title, lang)}<small>{l.items.length} {t.steps}</small></span></button>)}</div></section>}
      {gallery === 'saved' && <section><h2>{t.bookmarks}</h2>{saved.length === 0 ? <p className="oc-lead" style={{ maxWidth: 520 }}>{t.noSaved}</p> : <ul className="oc-saved">{saved.map(b => <li key={(b.path ?? '') + b.search}><button type="button" onClick={async () => { setGallery(null); const n = ++navToken.current, l = await fromUrl(b.path ?? '/ajar', b.search); if (n !== navToken.current) return; const same = liveRef.current?.topic.id === l.topic.id; setLive(l); if (same) { if (l.state.view) host.current?.stage.setPose(l.state.view); else host.current?.recentre(); } }}>{b.title}</button><IconButton label={t.remove} onClick={() => setSaved(x => { const n = x.filter(y => y !== b); try { localStorage.setItem(SAVED, JSON.stringify(n)); } catch { /* storage blocked */ } return n; })}><Trash2 /></IconButton></li>)}</ul>}</section>}
    </div>}
    {(presenting || bare) && <span className="oc-exit"><IconButton label={presenting ? t.exitPresent : t.showUi} keys="Esc" onClick={() => (bare ? setBare(false) : present(false))}><X /></IconButton></span>}
    {toast && <p className="oc-toast" role="status">{toast}</p>}
  </div>;
}
function stepTo(l: Live, n: number): TeachState { const st = l.def.steps[n]; return { ...l.state, step: n, view: null, selected: st.select ?? (l.topic.id === 'atlas' ? null : l.state.selected), params: { ...l.state.params, ...(st.set ?? {}) } }; }
