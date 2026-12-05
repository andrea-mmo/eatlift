import { describe, expect, it } from 'vitest';
import { lastLog, lastText, progressionSuggestion, sessionProgress, setsForDay } from './training';
import type { Exercise, Session, SetLog } from './types';

const bench: Exercise = { id: 'p1', name: 'Press', sets: 4, repMin: 6, repMax: 8, step: 2.5 };
const log = (date: string, index: number, kg: number | null, reps: number | null, done = true): SetLog => ({ id: `${date}|p1|${index}`, date, exerciseId: 'p1', index, kg, reps, done });
const four = (date: string, kg: number, reps: number[]) => reps.map((r, i) => log(date, i, kg, r));

describe('última vez', () => {
  it('toma la sesión anterior más reciente con series hechas', () => {
    const h = [...four('2026-11-20', 40, [8, 8, 7, 7]), ...four('2026-11-27', 42.5, [6, 6, 6, 6]), log('2026-11-28', 0, null, null, false)];
    const l = lastLog(h, '2026-12-04');
    expect(l?.date).toBe('2026-11-27');
    expect(lastLog(h, '2026-11-27')?.date).toBe('2026-11-20');
    expect(lastText(l!)).toMatch(/42,5 kg × 6 · 42,5 kg × 6/);
  });
  it('null si no hay historial', () => {
    expect(lastLog([], '2026-12-04')).toBeNull();
  });
});

describe('sugerencia de progresión', () => {
  it('todas las series al máximo del rango → sube el salto definido', () => {
    expect(progressionSuggestion(bench, lastLog(four('2026-11-27', 40, [8, 8, 8, 8]), '2026-12-04'))).toBe('Completaste todas las repeticiones: prueba 42,5 kg.');
  });
  it('si falta una repetición o una serie, no sugiere', () => {
    expect(progressionSuggestion(bench, lastLog(four('2026-11-27', 40, [8, 8, 8, 7]), '2026-12-04'))).toBeNull();
    expect(progressionSuggestion(bench, lastLog(four('2026-11-27', 40, [8, 8, 8]), '2026-12-04'))).toBeNull();
  });
  it('salto 0 → repeticiones o lastre; sin peso → añade carga', () => {
    expect(progressionSuggestion({ ...bench, step: 0 }, lastLog(four('2026-11-27', 0, [8, 8, 8, 8]), '2026-12-04'))).toBe('Sube repeticiones o añade lastre.');
    expect(progressionSuggestion(bench, lastLog(four('2026-11-27', 0, [8, 8, 8, 8]), '2026-12-04'))).toBe('Completaste todas las repeticiones: añade carga.');
  });
  it('salto entero con peso entero → sin decimales', () => {
    const ex = { ...bench, step: 2, sets: 2, repMax: 10 };
    const h = [log('2026-11-27', 0, 14, 10), log('2026-11-27', 1, 14, 10)];
    expect(progressionSuggestion(ex, lastLog(h, '2026-12-04'))).toBe('Completaste todas las repeticiones: prueba 16 kg.');
  });
});

describe('progreso de la sesión', () => {
  it('cuenta series previstas y excluye opcionales', () => {
    const s: Session = { id: 'g', name: 'G', subtitle: '', kind: 'gym', order: 0, exercises: [bench, { ...bench, id: 'opt', optional: true }] };
    const p = sessionProgress(s, new Map([['p1', [log('d', 0, 40, 8), log('d', 1, 40, 8, false), log('d', 5, 40, 8)]]]));
    expect(p).toEqual({ done: 1, total: 4, unit: 'series' });
  });
  it('series añadidas amplían la lista', () => {
    expect(setsForDay(bench, [log('d', 5, 40, 8)])).toHaveLength(6);
  });
});

import { bestMarks, exerciseProgress } from './training';

describe('marcas y evolución por ejercicio', () => {
  const h = [...four('2026-11-20', 40, [8, 8, 7, 7]), ...four('2026-11-27', 42.5, [6, 6, 6, 5]), log('2026-11-28', 0, 45, 3, false)];
  it('mejor serie hecha: más peso, y a igual peso más reps', () => {
    expect(bestMarks(h).get('p1')).toEqual({ kg: 42.5, reps: 6, date: '2026-11-27' });
  });
  it('un punto por sesión con la serie más pesada', () => {
    expect(exerciseProgress(h)).toEqual({ unit: 'kg', points: [{ date: '2026-11-20', v: 40, reps: 8 }, { date: '2026-11-27', v: 42.5, reps: 6 }] });
  });
  it('sin peso anotado usa repeticiones', () => {
    expect(exerciseProgress([log('2026-11-20', 0, null, 10), log('2026-11-20', 1, null, 12)]).points).toEqual([{ date: '2026-11-20', v: 12, reps: 12 }]);
  });
});
