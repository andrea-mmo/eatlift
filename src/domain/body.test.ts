import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { goalProgress, lastUpTo, lastWeeks, movingAvg, pace, paceMessage, series } from './body';
import type { DayLog } from './types';

const START = '2026-11-01';
const days = (vals: (number | null)[]): DayLog[] =>
  vals.flatMap((v, i) => (v == null ? [] : [{ date: addDays(START, i), weight: v }]));

describe('media móvil de 7 días', () => {
  it('promedia los pesajes de los 7 días que acaban en cada punto', () => {
    const ps = series(days([60, 61, 62, null, null, null, null, 64]), 'weight');
    const ma = movingAvg(ps).map(([, v]) => v);
    expect(ma[0]).toBe(60);
    expect(ma[1]).toBe(60.5);
    expect(ma[2]).toBe(61);
    // día 8: ventana días 2–8 → 61, 62, 64
    expect(ma[3]).toBeCloseTo(62.333, 3);
  });
});

describe('ritmo semanal', () => {
  it('compara la media de los últimos 7 días con la de los 7 anteriores', () => {
    const p = pace(series(days([...Array(7).fill(60), ...Array(7).fill(59.7)]), 'weight'))!;
    expect(p.cur).toBeCloseTo(59.7);
    expect(p.prev).toBeCloseTo(60);
    expect(p.d).toBeCloseTo(-0.3);
    expect(p.pct).toBeCloseTo(-0.5);
    expect(paceMessage(p).warn).toBe(false);
  });
  it('demasiado rápido (< −0,7 %) o estancado (> −0,1 %) avisa de ajustar 100–150 kcal', () => {
    const fast = pace(series(days([...Array(7).fill(60), ...Array(7).fill(59.4)]), 'weight'));
    expect(fast!.pct).toBeCloseTo(-1);
    expect(paceMessage(fast)).toEqual({ warn: true, msg: expect.stringMatching(/Sube unas 100–150 kcal/) });
    const flat = pace(series(days([...Array(7).fill(60), ...Array(7).fill(59.97)]), 'weight'));
    expect(paceMessage(flat)).toEqual({ warn: true, msg: expect.stringMatching(/resta unas 100–150 kcal/) });
  });
  it('los límites exactos cuentan como dentro del rango', () => {
    expect(paceMessage({ cur: 0, prev: 0, d: 0, pct: -0.1 }).warn).toBe(false);
    expect(paceMessage({ cur: 0, prev: 0, d: 0, pct: -0.7 }).warn).toBe(false);
  });
  it('sin datos o con una sola semana', () => {
    expect(pace([])).toBeNull();
    expect(paceMessage(null).msg).toMatch(/Anota tu peso/);
    expect(paceMessage(pace(series(days([60, 59.8]), 'weight'))).msg).toMatch(/dos semanas/);
  });
});

describe('periodo de la gráfica', () => {
  it('filtra las últimas N semanas desde el último punto', () => {
    const ps = series(days(Array(30).fill(60)), 'weight');
    expect(lastWeeks(ps, 2)).toHaveLength(15);
    expect(lastWeeks(ps, 0)).toHaveLength(30);
  });
});

describe('peso deseado', () => {
  const ps = series(days([60, null, 59, 58.5]), 'weight');
  it('mide lo que falta y el camino recorrido desde el primer peso', () => {
    expect(goalProgress(ps, 57)).toMatchObject({ current: 58.5, start: 60, left: 1.5, done: 0.5, reached: false });
  });
  it('objetivo alcanzado', () => {
    expect(goalProgress(ps, 58.5)).toMatchObject({ left: 0, done: 1, reached: true });
  });
  it('si has subido desde el inicio, el recorrido es 0', () => {
    expect(goalProgress(series(days([58, 59]), 'weight'), 56)).toMatchObject({ left: 3, done: 0 });
  });
  it('sin objetivo o sin pesos no hay nada que mostrar', () => {
    expect(goalProgress(ps, undefined)).toBeNull();
    expect(goalProgress([], 56)).toBeNull();
  });
  it('último valor hasta una fecha', () => {
    expect(lastUpTo(ps, addDays(START, 2))?.v).toBe(59);
    expect(lastUpTo(ps, '2026-01-01')).toBeUndefined();
  });
});
