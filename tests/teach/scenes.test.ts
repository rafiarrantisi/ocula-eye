import { describe, expect, it } from 'vitest';
import { allScenes } from '../../content/scenes/index.ts';
import { lectures } from '../../content/lectures.ts';
import { evidenceRegistry } from '../../content/evidence/registry.ts';
import { parseTeachUrl, serializeTeachUrl, defaultState, coerceParam } from '../../lib/domain/teach/sceneState.ts';
import { evaluateAqueous } from '../../lib/domain/simulation/aqueous.ts';
import { solveEye } from '../../lib/domain/optics/eyeModel.ts';

const shapes = allScenes.map(s => ({ id: s.id, steps: s.steps.length, params: s.params, stepSets: s.steps.map(st => st.set ?? {}) }));
const claimIds = new Set(evidenceRegistry.claims.map(c => c.id));
const both = (t: { id: string; en: string }) => t.id.trim().length > 0 && t.en.trim().length > 0;

describe('every teaching scene is complete, sourced and bilingual', () => {
  for (const scene of allScenes) {
    describe(scene.id, () => {
      it('has bilingual titles, notes and cue', () => {
        for (const t of [scene.title, scene.short, scene.objective, scene.question, scene.reveal, scene.misconception, scene.cue]) expect(both(t)).toBe(true);
      });
      it('cites existing registry claims on every step', () => {
        for (const step of scene.steps) {
          expect(step.claims.length, step.id).toBeGreaterThan(0);
          for (const id of step.claims) expect(claimIds.has(id), `${scene.id}/${step.id}: ${id}`).toBe(true);
        }
      });
      it('has valid predictions and step parameter presets', () => {
        for (const step of scene.steps) {
          expect(both(step.title) && both(step.body)).toBe(true);
          if (step.prediction) {
            expect(step.prediction.options.length).toBeGreaterThanOrEqual(2);
            expect(step.prediction.answer).toBeLessThan(step.prediction.options.length);
            expect(both(step.prediction.question) && both(step.prediction.reveal)).toBe(true);
          }
          for (const [k, v] of Object.entries(step.set ?? {})) {
            const spec = scene.params[k];
            expect(spec, `${step.id}.${k}`).toBeDefined();
            const raw = typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
            expect(coerceParam(spec, raw), `${step.id}.${k}=${raw}`).toEqual(v);
          }
        }
      });
      it('restores every step from a shared URL in a fresh session', () => {
        const shape = shapes.find(s => s.id === scene.id)!;
        scene.steps.forEach((step, i) => {
          const state = { ...defaultState(shape, i), labels: (['main', 'all', 'sel', 'off'] as const)[i % 4], selected: i % 2 ? 'iris' : null, view: i % 3 ? { position: [12.5, -3, 90] as [number, number, number], target: [0, 1, 2] as [number, number, number] } : null, lang: (i % 2 ? 'en' : 'id') as 'id' | 'en' };
          expect(parseTeachUrl(serializeTeachUrl(state, shape), shapes).state).toEqual(state);
          // A hand-typed link with only the step applies that step's preset.
          expect(parseTeachUrl(`?scene=${scene.id}&step=${i}&v=1`, shapes).state.params).toEqual({ ...defaultState(shape).params, ...(step.set ?? {}) });
          // Overrides that equal the global default still survive a round trip.
          const tweaked = { ...state, params: { ...state.params, ...defaultState(shape).params } };
          expect(parseTeachUrl(serializeTeachUrl(tweaked, shape), shapes).state).toEqual(tweaked);
        });
      });
    });
  }
});

describe('teaching URL contract rejects bad input', () => {
  it('falls back for unknown scene, bad step, out-of-range params', () => {
    const { state, issues } = parseTeachUrl('?scene=nope&step=99&p.al=99&v=1', shapes);
    expect(state.scene).toBe(shapes[0].id);
    expect(state.step).toBe(0);
    expect(issues.length).toBeGreaterThan(0);
    const optics = parseTeachUrl('?scene=optics&p.al=40&p.obj=mars&v=1', shapes);
    expect(optics.state.params).toEqual(defaultState(shapes.find(s => s.id === 'optics')!).params);
  });
});

describe('numbers quoted in reveal texts match the models', () => {
  it('aqueous: 15.7 → 22.3 mmHg when C halves', () => {
    const a = evaluateAqueous({ F: 2.5, C: 0.3, U: 0.5, Pv: 9 }), b = evaluateAqueous({ F: 2.5, C: 0.15, U: 0.5, Pv: 9 });
    if (!a.ok || !b.ok) throw new Error('model rejected input');
    expect(a.state.IOP.toFixed(1)).toBe('15.7');
    expect(b.state.IOP.toFixed(1)).toBe('22.3');
  });
  it('aqueous: raising uveoscleral outflow lowers the pressure without touching facility', () => {
    const steps = allScenes.find(s => s.id === 'aqueous-balance')!.steps, before = steps.find(s => s.id === 'resistance')!.set!, after = steps.find(s => s.id === 'uveoscleral')!.set!, at = (p: typeof before) => { const r = evaluateAqueous({ F: Number(p.F), C: Number(p.C), U: Number(p.U), Pv: 9 }); if (!r.ok) throw new Error('model rejected input'); return r.state.IOP; };
    expect(after.C).toBe(before.C);
    expect(at(after)).toBeCloseTo(19, 5);
    expect(at(after)).toBeLessThan(at(before));
  });
  it('optics: the rounded −2.75 D lens in step 3 still focuses on the retina', () => {
    const r = solveEye({ axialLengthMm: 25.2, accommodationD: 0, objectDistanceM: null, correction: { powerD: -2.75, vertexMm: 12 } });
    expect(r.ok && r.value.focus).toBe('on-retina');
  });
  it('optics: 2.75 D accommodation offsets the 23.2 mm eye', () => {
    const r = solveEye({ axialLengthMm: 23.2, accommodationD: 2.75, objectDistanceM: null, correction: null });
    expect(r.ok && r.value.focus).toBe('on-retina');
  });
});

describe('lectures', () => {
  it('only reference existing scene steps', () => {
    for (const l of lectures) for (const it of l.items) {
      const s = allScenes.find(x => x.id === it.scene);
      expect(s, `${l.id}: ${it.scene}`).toBeDefined();
      expect(it.step).toBeLessThan(s!.steps.length);
    }
  });
});

describe('unified app contract', () => {
  it('old links keep working: labels=0 hides labels, unknown label codes fall back', () => {
    expect(parseTeachUrl('?scene=optics&labels=0&v=1', shapes).state.labels).toBe('off');
    expect(parseTeachUrl('?scene=optics&labels=9&v=1', shapes).state.labels).toBe('main');
  });
  it('no user-facing text leaks internal claim ids or engineering terms', () => {
    const text = JSON.stringify(allScenes, (k, v) => (k === 'claims' ? undefined : v));
    expect(text).not.toMatch(/C-[A-Z]+-\d{3}|registry|px\/mm|fidelity|releaseId/i);
  });
  it('every declarative control points at a declared parameter with matching options', () => {
    for (const s of allScenes) for (const c of s.controls ?? []) {
      if (c.kind === 'action' || c.kind === 'trigger') continue;
      if (c.kind === 'link') { const to = c.to(defaultState(shapes.find(x => x.id === s.id)!).params, 0), target = shapes.find(x => x.id === to.scene); expect(target, `${s.id} links to ${to.scene}`).toBeDefined(); for (const [k, v] of Object.entries(to.params)) expect(coerceParam(target!.params[k], typeof v === 'boolean' ? (v ? '1' : '0') : String(v)), `${s.id} → ${to.scene}.${k}`).toEqual(v); continue; }
      const spec = s.params[c.param]; expect(spec, `${s.id}.${c.param}`).toBeDefined();
      if (c.kind === 'range') expect(spec.kind).toBe('number');
      if (c.kind === 'toggle') expect(spec.kind).toBe('bool');
      if (c.kind === 'segment' || c.kind === 'select') for (const o of c.options) expect(coerceParam(spec, String(o.value)), `${s.id}.${c.param}=${o.value}`).toEqual(o.value);
    }
  });
});
