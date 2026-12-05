import { dayNum } from './dates';
import type { DateKey, DayLog } from './types';

export interface Point {
  date: DateKey;
  /** dayNum de la fecha: sirve de eje X. */
  n: number;
  v: number;
}

export type BodyField = 'weight' | 'neck' | 'waist' | 'waistLow' | 'steps' | 'activeKcal';

/** Serie ordenada por fecha de un campo numérico de los días (peso, medidas, actividad). */
export function series(days: DayLog[], field: BodyField): Point[] {
  return days
    .filter((d) => typeof d[field] === 'number')
    .map((d) => ({ date: d.date, n: dayNum(d.date), v: d[field] as number }))
    .sort((a, b) => a.n - b.n);
}

/** Media de los puntos con n entre a y b (incluidos). null si no hay. */
export function avgIn(ps: Point[], a: number, b: number): number | null {
  const xs = ps.filter((p) => p.n >= a && p.n <= b);
  return xs.length ? xs.reduce((s, p) => s + p.v, 0) / xs.length : null;
}

/** Media móvil de 7 días en cada punto: [n, media]. */
export function movingAvg(ps: Point[]): [number, number][] {
  return ps.map((p) => [p.n, avgIn(ps, p.n - 6, p.n)!]);
}

export interface Pace {
  /** Media de los últimos 7 días (contando desde el último pesaje). */
  cur: number;
  /** Media de los 7 días anteriores. */
  prev: number | null;
  /** Cambio semanal en kg y en %. */
  d?: number;
  pct?: number;
}

export function pace(ps: Point[]): Pace | null {
  const last = ps[ps.length - 1];
  if (!last) return null;
  const a = last.n;
  const cur = avgIn(ps, a - 6, a)!;
  const prev = avgIn(ps, a - 13, a - 7);
  const o: Pace = { cur, prev };
  if (prev !== null) {
    o.d = cur - prev;
    o.pct = (o.d / prev) * 100;
  }
  return o;
}

/** Objetivo: bajar entre 0,1 % y 0,7 % del peso a la semana. */
export const PACE_MIN = -0.7;
export const PACE_MAX = -0.1;

export function paceMessage(p: Pace | null): { msg: string; warn: boolean } {
  if (!p) return { msg: 'Anota tu peso unos días y verás aquí el ritmo semanal.', warn: false };
  if (p.pct === undefined) return { msg: 'Necesito pesos de dos semanas para calcular el ritmo.', warn: false };
  if (p.pct > PACE_MAX) return { msg: 'El peso medio no baja. Si pasan 2–3 semanas así, resta unas 100–150 kcal al día.', warn: true };
  if (p.pct < PACE_MIN) return { msg: 'Estás bajando más rápido de lo previsto. Sube unas 100–150 kcal al día para cuidar músculo y fuerza.', warn: true };
  return { msg: 'Ritmo dentro de lo previsto (objetivo: bajar entre 0,1 % y 0,7 % a la semana). Mantén el plan.', warn: false };
}

/** Últimas `weeks` semanas contando desde el último punto. 0 = todo. */
export function lastWeeks(ps: Point[], weeks: number): Point[] {
  const last = ps[ps.length - 1];
  if (!last || weeks === 0) return ps;
  const from = last.n - weeks * 7;
  return ps.filter((p) => p.n >= from);
}

/** Último valor registrado hasta `date` (incluido). */
export function lastUpTo(ps: Point[], date: DateKey): Point | undefined {
  return [...ps].reverse().find((p) => p.date <= date);
}

export interface GoalProgress {
  /** Último peso registrado. */
  current: number;
  date: DateKey;
  /** Primer peso registrado: punto de partida. */
  start: number;
  /** Kg que faltan por bajar (0 si ya has llegado). */
  left: number;
  /** Parte del camino recorrida, de 0 a 1. */
  done: number;
  reached: boolean;
}

/** Camino desde el primer peso hasta el peso deseado. null si falta el objetivo o no hay pesos. */
export function goalProgress(weights: Point[], goal: number | undefined): GoalProgress | null {
  const first = weights[0];
  const last = weights[weights.length - 1];
  if (!goal || !first || !last) return null;
  // Margen para que los decimales (57,0 - 57) no dejen un resto invisible.
  const reached = last.v <= goal + 0.001;
  const total = first.v - goal;
  const done = reached ? 1 : total > 0 ? Math.min(1, Math.max(0, (first.v - last.v) / total)) : 0;
  return { current: last.v, date: last.date, start: first.v, left: reached ? 0 : last.v - goal, done, reached };
}
