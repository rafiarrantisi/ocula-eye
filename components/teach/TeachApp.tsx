'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Tag, BookOpen, NotebookPen, PenLine, Undo2, Eraser, Bookmark, Share2, Maximize2, Minimize2, Box, X, ListOrdered } from 'lucide-react';
import EvidenceInspector from '../atlas/EvidenceInspector';
import { parseTeachUrl, serializeTeachUrl, defaultState, type TeachState, type TeachLang } from '../../lib/domain/teach/sceneState';
import { tr, type SceneDef } from './types';
import { UI, GROUPS } from './ui';
import { lectures, lectureItem, type Lecture } from './lectures';
import { AnnotationLayer, type Stroke } from './AnnotationLayer';
import './teach.css';

const BOOKMARK_KEY = 'ocula-bookmarks';
interface BookmarkEntry { title: string; search: string }

function shapeOf(s: SceneDef) { return { id: s.id, steps: s.steps.length, params: s.params, stepSets: s.steps.map(st => st.set ?? {}) }; }

export default function TeachApp({ scenes }: { scenes: SceneDef[] }) {
  const shapes = useMemo(() => scenes.map(shapeOf), [scenes]);
  const [state, setState] = useState<TeachState>(() => defaultState(shapes[0]));
  const [lecture, setLecture] = useState<{ id: string; pos: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | 'shown'>>({});
  const [projector, setProjector] = useState(false);
  const [annotate, setAnnotate] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [menu, setMenu] = useState<'none' | 'lectures' | 'bookmarks'>('none');
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [toast, setToast] = useState('');
  const drawerReturn = useRef<HTMLElement | null>(null);

  const scene = scenes.find(s => s.id === state.scene) ?? scenes[0];
  const step = scene.steps[state.step];
  const lang: TeachLang = state.lang;
  const t = UI[lang];
  const answerKey = `${scene.id}:${step.id}`;
  const answer = answers[answerKey];
  const revealed = !step.prediction || answer !== undefined;

  // Restore from URL (hydration-safe) and remember bookmarks.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const lec = lectures.find(l => l.id === q.get('lecture'));
    const { state: s } = parseTeachUrl(window.location.search, shapes);
    if (lec) {
      // A lecture link opens its item; explicit scene/step in the URL win only if they match that item.
      const pos = Math.max(0, Math.min(lec.items.length - 1, Number(q.get('pos') ?? 0) || 0));
      const item = lectureItem(lec, pos);
      const shape = shapes.find(x => x.id === item.scene)!;
      const matches = s.scene === item.scene && s.step === item.step;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(matches ? s : { ...defaultState(shape, item.step), lang: s.lang, labels: s.labels });
      setLecture({ id: lec.id, pos });
    } else setState(s);
    try { setBookmarks(JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? '[]')); } catch { /* empty list */ }
    setReady(true);
  }, [shapes]);

  const search = useMemo(() => {
    const base = serializeTeachUrl(state, shapeOf(scene));
    return lecture ? `${base}&lecture=${lecture.id}&pos=${lecture.pos}` : base;
  }, [state, scene, lecture]);
  useEffect(() => { if (ready && search !== window.location.search) window.history.replaceState(window.history.state, '', window.location.pathname + search); }, [ready, search]);

  const enter = useCallback((sceneId: string, stepIndex: number, keep?: Partial<TeachState>) => {
    const target = scenes.find(s => s.id === sceneId) ?? scenes[0];
    setState(prev => {
      const base = prev.scene === target.id ? prev : { ...defaultState(shapeOf(target)), lang: prev.lang, labels: prev.labels };
      const st = target.steps[stepIndex];
      return { ...base, ...keep, scene: target.id, step: stepIndex, params: { ...base.params, ...(st?.set ?? {}) } };
    });
    setPhase(0);
  }, [scenes]);

  const go = useCallback((delta: number) => {
    if (lecture) {
      const lec = lectures.find(l => l.id === lecture.id)!;
      const pos = Math.max(0, Math.min(lec.items.length - 1, lecture.pos + delta));
      const item = lectureItem(lec, pos);
      setLecture({ id: lec.id, pos });
      enter(item.scene, item.step);
      return;
    }
    const n = Math.max(0, Math.min(scene.steps.length - 1, state.step + delta));
    enter(scene.id, n);
  }, [lecture, scene, state.step, enter]);

  const reset = useCallback(() => {
    setPlaying(false); setPhase(0); setAnswers({}); setStrokes([]);
    if (lecture) { const lec = lectures.find(l => l.id === lecture.id)!; setLecture({ id: lec.id, pos: 0 }); const item = lectureItem(lec, 0); setState(prev => ({ ...defaultState(shapeOf(scenes.find(s => s.id === item.scene)!)), lang: prev.lang })); enter(item.scene, item.step); return; }
    setState(prev => ({ ...defaultState(shapeOf(scene)), lang: prev.lang }));
  }, [lecture, scene, scenes, enter]);

  const setParam = useCallback((key: string, value: number | string | boolean) => setState(s => ({ ...s, params: { ...s.params, [key]: value } })), []);
  const openDrawer = useCallback((d: TeachState['drawer']) => { drawerReturn.current = document.activeElement as HTMLElement; setState(s => ({ ...s, drawer: s.drawer === d ? 'none' : d })); }, []);
  const closeDrawer = useCallback(() => { setState(s => ({ ...s, drawer: 'none' })); requestAnimationFrame(() => drawerReturn.current?.focus()); }, []);
  const flash = (msg: string) => { setToast(msg); window.setTimeout(() => setToast(''), 1800); };

  const addBookmark = () => {
    const entry = { title: `${tr(scene.short, lang)} · ${state.step + 1}. ${tr(step.title, lang)}`, search };
    const next = [entry, ...bookmarks.filter(b => b.search !== search)].slice(0, 20);
    setBookmarks(next);
    try { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
    flash(t.bookmarked);
  };
  const openSearch = (s: string) => {
    const { state: st } = parseTeachUrl(s, shapes);
    const q = new URLSearchParams(s);
    const lec = lectures.find(l => l.id === q.get('lecture'));
    setLecture(lec ? { id: lec.id, pos: Number(q.get('pos') ?? 0) || 0 } : null);
    setState(st); setMenu('none'); setPhase(0);
  };
  const share = async () => {
    const url = window.location.origin + window.location.pathname + search;
    try { await navigator.clipboard.writeText(url); flash(t.copied); } catch { flash(url); }
  };

  // Illustrative animation clock (not a clinical time course).
  useEffect(() => {
    if (!playing || !scene.animated) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => { setPhase(p => (p + (now - last) / 6000) % 1); last = now; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, scene.animated]);

  // Projector mode also asks for fullscreen; leaving fullscreen ends it.
  useEffect(() => {
    if (!projector) return;
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { /* optional */ });
    const onFs = () => { if (!document.fullscreenElement) setProjector(false); };
    document.addEventListener('fullscreenchange', onFs);
    return () => { document.removeEventListener('fullscreenchange', onFs); if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* left */ }); };
  }, [projector]);

  // Keyboard-only lecturing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, select, textarea, [role=slider]')) return;
      if (e.key === 'Escape') {
        if (state.drawer !== 'none') closeDrawer(); else if (menu !== 'none') setMenu('none'); else if (annotate) setAnnotate(false); else if (projector) setProjector(false);
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'z') { setStrokes(s => s.slice(0, -1)); e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowright' || k === 'pagedown') { go(1); e.preventDefault(); }
      else if (k === 'arrowleft' || k === 'pageup') { go(-1); e.preventDefault(); }
      else if (k === ' ' && scene.animated) { setPlaying(p => !p); e.preventDefault(); }
      else if (k === 'r') reset();
      else if (k === 'l') setState(s => ({ ...s, labels: !s.labels }));
      else if (k === 's') openDrawer('source');
      else if (k === 'n') openDrawer('notes');
      else if (k === 'a') setAnnotate(a => !a);
      else if (k === 'c') setStrokes([]);
      else if (k === 'p' || k === 'f') setProjector(p => !p);
      else if (k === 'b') addBookmark();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const Visual = scene.Visual, Controls = scene.Controls;
  const vprops = { step: state.step, params: state.params, labels: state.labels, lang, phase, setParam, revealed };
  const activeLecture: Lecture | undefined = lecture ? lectures.find(l => l.id === lecture.id) : undefined;
  const hideCaption = !state.labels && !revealed;

  return (
    <div className={`teach-app ${projector ? 'is-projector' : ''}`} data-scene={scene.id} data-step={state.step} data-lang={lang}>
      <a className="skip-link" href="#teach-stage">{t.skip}</a>
      <header className="teach-top">
        {/* Plain <a>: next/link prefetch breaks on the static export (vinext RSC prefetch error); a full load between atlas and teaching room is intended. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="teach-brand" href="/" title={t.atlas}><Box size={18} />ocula<span>.</span></a>
        <div className="teach-crumb"><span>{activeLecture ? tr(activeLecture.title, lang) : tr(GROUPS[scene.group], lang)}</span><ChevronRight size={13} /><strong>{tr(scene.title, lang)}</strong></div>
        <div className="teach-top-actions">
          <button type="button" className={`tbtn ${menu === 'lectures' ? 'on' : ''}`} aria-expanded={menu === 'lectures'} onClick={() => setMenu(m => (m === 'lectures' ? 'none' : 'lectures'))}><ListOrdered size={15} />{t.lectures}</button>
          <button type="button" className={`tbtn ${menu === 'bookmarks' ? 'on' : ''}`} aria-expanded={menu === 'bookmarks'} onClick={() => setMenu(m => (m === 'bookmarks' ? 'none' : 'bookmarks'))}><Bookmark size={15} />{t.bookmarks}</button>
          <button type="button" className="tbtn lang" onClick={() => setState(s => ({ ...s, lang: s.lang === 'id' ? 'en' : 'id' }))} aria-label={t.switchLang}><b className={lang === 'id' ? 'on' : ''}>ID</b>/<b className={lang === 'en' ? 'on' : ''}>EN</b></button>
          <button type="button" className="tbtn icon" onClick={() => setProjector(true)} aria-label={t.projector} title={`${t.projector} (P)`}><Maximize2 size={16} /></button>
        </div>
        {menu !== 'none' && (
          <div className="teach-menu" role="menu">
            {menu === 'lectures' && <>
              {lectures.map(l => <button role="menuitem" key={l.id} className={lecture?.id === l.id ? 'on' : ''} onClick={() => { setLecture({ id: l.id, pos: 0 }); const it = lectureItem(l, 0); enter(it.scene, it.step); setMenu('none'); setAnswers({}); }}><strong>{tr(l.title, lang)}</strong><small>{l.items.length} {t.steps}</small></button>)}
              {lecture && <button role="menuitem" onClick={() => { setLecture(null); setMenu('none'); }}><small>{t.exitLecture}</small></button>}
            </>}
            {menu === 'bookmarks' && <>
              <button role="menuitem" onClick={addBookmark}><strong>+ {t.addBookmark}</strong></button>
              {bookmarks.length === 0 && <p className="muted">{t.noBookmarks}</p>}
              {bookmarks.map(b => <button role="menuitem" key={b.search} onClick={() => openSearch(b.search)}><small>{b.title}</small></button>)}
            </>}
          </div>
        )}
      </header>

      <nav className="teach-rail" aria-label={t.topics}>
        {(Object.keys(GROUPS) as SceneDef['group'][]).map(g => (
          <div key={g} className="rail-group">
            <span className="rail-label">{tr(GROUPS[g], lang)}</span>
            {scenes.filter(s => s.group === g).map(s => (
              <button key={s.id} className={s.id === scene.id ? 'on' : ''} aria-current={s.id === scene.id ? 'page' : undefined} onClick={() => { setLecture(null); setPlaying(false); setState(prev => ({ ...defaultState(shapeOf(s)), lang: prev.lang, labels: prev.labels })); setPhase(0); }} title={tr(s.title, lang)}>{tr(s.short, lang)}</button>
            ))}
          </div>
        ))}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="rail-atlas" href="/">{t.atlas}</a>
      </nav>

      <main id="teach-stage" className="teach-stage" aria-label={tr(scene.title, lang)}>
        <div className="stage-visual"><Visual {...vprops} /></div>
        <div className="stage-cue" aria-label={t.cueLabel} title={tr(scene.cue, lang)}>{tr(scene.cue, lang)}</div>
        <AnnotationLayer active={annotate} strokes={strokes} onChange={setStrokes} />
        {projector && <button type="button" className="projector-exit" onClick={() => setProjector(false)}><Minimize2 size={15} />{t.exitProjector} <kbd>Esc</kbd></button>}
        {toast && <div className="teach-toast" role="status">{toast}</div>}
      </main>

      <section className="teach-strip" aria-label={t.controls}>
        <div className="strip-nav">
          <button type="button" className="tbtn icon" onClick={() => go(-1)} aria-label={t.back} title={`${t.back} (←)`} disabled={activeLecture ? lecture!.pos === 0 : state.step === 0}><ChevronLeft size={18} /></button>
          <span className="step-count" aria-live="polite">{activeLecture ? `${lecture!.pos + 1}/${activeLecture.items.length}` : `${state.step + 1}/${scene.steps.length}`}</span>
          <button type="button" className="tbtn icon" onClick={() => go(1)} aria-label={t.next} title={`${t.next} (→)`} disabled={activeLecture ? lecture!.pos === activeLecture.items.length - 1 : state.step === scene.steps.length - 1}><ChevronRight size={18} /></button>
          {scene.animated && <button type="button" className="tbtn icon" onClick={() => setPlaying(p => !p)} aria-label={playing ? t.pause : t.play} title={`${playing ? t.pause : t.play} (Space)`}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>}
          <button type="button" className="tbtn icon" onClick={reset} aria-label={t.reset} title={`${t.reset} (R)`}><RotateCcw size={16} /></button>
        </div>
        <div className="strip-step">
          <h1>{state.step + 1}. {tr(step.title, lang)}</h1>
          {!hideCaption && <p>{tr(step.body, lang)}</p>}
          {step.prediction && (
            <div className="prediction" data-revealed={revealed}>
              <span className="q">{t.predict}: {tr(step.prediction.question, lang)}</span>
              <div className="opts">{step.prediction.options.map((o, i) => (
                <button type="button" key={i} disabled={revealed} className={revealed && i === step.prediction!.answer ? 'right' : revealed && answer === i ? 'wrong' : ''} onClick={() => setAnswers(a => ({ ...a, [answerKey]: i }))}>{tr(o, lang)}</button>
              ))}{!revealed && <button type="button" className="reveal" onClick={() => setAnswers(a => ({ ...a, [answerKey]: 'shown' }))}>{t.reveal}</button>}</div>
              {revealed && <p className="reveal-text">{tr(step.prediction.reveal, lang)}</p>}
            </div>
          )}
        </div>
        {Controls && <div className="strip-controls"><Controls {...vprops} /></div>}
        <div className="strip-tools">
          <button type="button" className={`tbtn ${state.labels ? '' : 'on'}`} aria-pressed={!state.labels} onClick={() => setState(s => ({ ...s, labels: !s.labels }))} title={`${t.hideLabels} (L)`}><Tag size={15} />{state.labels ? t.hideLabels : t.showLabels}</button>
          <button type="button" className={`tbtn ${state.drawer === 'source' ? 'on' : ''}`} onClick={() => openDrawer('source')} data-evidence-toggle title={`${t.sources} (S)`}><BookOpen size={15} />{t.sources}</button>
          <button type="button" className={`tbtn ${state.drawer === 'notes' ? 'on' : ''}`} onClick={() => openDrawer('notes')} data-evidence-toggle title={`${t.notes} (N)`}><NotebookPen size={15} />{t.notes}</button>
          <button type="button" className={`tbtn ${annotate ? 'on' : ''}`} aria-pressed={annotate} onClick={() => setAnnotate(a => !a)} title={`${t.annotate} (A)`}><PenLine size={15} />{t.annotate}</button>
          {strokes.length > 0 && <><button type="button" className="tbtn icon" onClick={() => setStrokes(s => s.slice(0, -1))} aria-label={t.undo} title={`${t.undo} (Ctrl+Z)`}><Undo2 size={15} /></button><button type="button" className="tbtn icon" onClick={() => setStrokes([])} aria-label={t.clear} title={`${t.clear} (C)`}><Eraser size={15} /></button></>}
          <button type="button" className="tbtn icon" onClick={share} aria-label={t.share} title={t.share}><Share2 size={15} /></button>
        </div>
      </section>

      {state.drawer === 'source' && <aside className="teach-drawer"><EvidenceInspector claimIds={step.claims} structureName={`${tr(scene.short, lang)} · ${state.step + 1}`} lang={lang} onClose={closeDrawer} /></aside>}
      {state.drawer === 'notes' && (
        <aside className="teach-drawer notes" role="dialog" aria-label={t.notes}>
          <header><h3>{t.notes} · {tr(scene.title, lang)}</h3><button type="button" className="tbtn icon" onClick={closeDrawer} aria-label={t.close}><X size={16} /></button></header>
          <dl>
            <dt>{t.objective}</dt><dd>{tr(scene.objective, lang)}</dd>
            <dt>{t.question}</dt><dd>{tr(scene.question, lang)}</dd>
            <dt>{t.revealHead}</dt><dd>{tr(scene.reveal, lang)}</dd>
            <dt>{t.misconception}</dt><dd>{tr(scene.misconception, lang)}</dd>
          </dl>
          <p className="muted">{t.keys}</p>
        </aside>
      )}
    </div>
  );
}
