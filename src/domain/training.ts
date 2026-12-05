import { shortDate } from './dates';
import { fmt, fmtKg } from './format';
import type { ClimbLog, DateKey, Exercise, Session, SetLog } from './types';

export interface SetInput {
  kg: number | null;
  reps: number | null;
  done: boolean;
}
export const EMPTY_SET: SetInput = Object.freeze({ kg: null, reps: null, done: false });

/** Series de un ejercicio en un día: como mínimo las previstas, más las añadidas. */
export function setsForDay(ex: Exercise, logs: SetLog[]): SetInput[] {
  const n = Math.max(ex.sets, ...logs.map((l) => l.index + 1));
  const out: SetInput[] = Array.from({ length: n }, () => ({ ...EMPTY_SET }));
  for (const l of logs) out[l.index] = { kg: l.kg, reps: l.reps, done: l.done };
  return out;
}

export interface LastLog {
  date: DateKey;
  sets: SetInput[];
}

/** Última sesión anterior a `before` con alguna serie hecha y anotada. */
export function lastLog(history: SetLog[], before: DateKey): LastLog | null {
  const byDate = new Map<DateKey, SetLog[]>();
  for (const l of history) if (l.date < before) byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  const dates = [...byDate.keys()].sort().reverse();
  for (const d of dates) {
    const logs = byDate.get(d)!;
    if (logs.some((l) => l.done && (l.kg != null || l.reps != null))) {
      const n = Math.max(...logs.map((l) => l.index + 1));
      const sets: SetInput[] = Array.from({ length: n }, () => ({ ...EMPTY_SET }));
      for (const l of logs) sets[l.index] = { kg: l.kg, reps: l.reps, done: l.done };
      return { date: d, sets };
    }
  }
  return null;
}

/**
 * Si la última vez completaste todas las series previstas en el máximo del rango,
 * sugiere subir carga con el salto del ejercicio.
 */
export function progressionSuggestion(ex: Exercise, last: LastLog | null): string | null {
  if (!last) return null;
  const done = last.sets.filter((s) => s.done);
  if (done.length < ex.sets) return null;
  if (!done.every((s) => s.reps != null && s.reps >= ex.repMax)) return null;
  if (ex.step === 0) return 'Sube repeticiones o añade lastre.';
  const kg = Math.max(...done.map((s) => s.kg ?? 0));
  if (kg <= 0) return 'Completaste todas las repeticiones: añade carga.';
  const next = kg + ex.step;
  return `Completaste todas las repeticiones: prueba ${fmt(next, kg % 1 || ex.step % 1 ? 1 : 0)} kg.`;
}

/** «Última vez (lun 1 dic): 40 kg × 8 · 40 kg × 7» */
export function lastText(last: LastLog): string {
  const parts = last.sets
    .filter((s) => s.done)
    .map((s) => (s.kg ? fmtKg(s.kg) + ' kg × ' : '') + (s.reps == null ? '?' : s.reps));
  return `Última vez (${shortDate(last.date)}): ${parts.join(' · ')}`;
}

/** «4 × 6–8» */
export function targetText(ex: Exercise): string {
  return `${ex.sets} × ${ex.repMin === ex.repMax ? ex.repMin : `${ex.repMin}–${ex.repMax}`}`;
}

export interface Progress {
  done: number;
  total: number;
  unit: 'series' | 'sesión';
}

/** Series hechas de las previstas (sin contar opcionales) o, en escalada, si la sesión está hecha. */
export function sessionProgress(session: Session, setsByExercise: Map<string, SetLog[]>, climb?: ClimbLog): Progress {
  if (session.kind === 'climb') return { done: climb?.done ? 1 : 0, total: 1, unit: 'sesión' };
  let done = 0;
  let total = 0;
  for (const ex of session.exercises) {
    if (ex.optional || ex.archived) continue;
    total += ex.sets;
    done += setsForDay(ex, setsByExercise.get(ex.id) ?? []).slice(0, ex.sets).filter((s) => s.done).length;
  }
  return { done, total, unit: 'series' };
}

export function progressText(p: Progress): string {
  if (p.unit === 'sesión') return p.done ? 'Sesión hecha' : 'Sesión pendiente';
  return `${p.done} de ${p.total} series hechas`;
}

export interface Best {
  kg: number;
  reps: number;
  date: DateKey;
}

/** Mejor serie hecha de cada ejercicio: más peso y, a igual peso, más repeticiones. */
export function bestMarks(sets: SetLog[]): Map<string, Best> {
  const best = new Map<string, Best>();
  const sorted = [...sets].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const s of sorted) {
    if (!s.done || !s.kg || !s.reps) continue;
    const b = best.get(s.exerciseId);
    if (!b || s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps)) best.set(s.exerciseId, { kg: s.kg, reps: s.reps, date: s.date });
  }
  return best;
}

export interface ExercisePoint {
  date: DateKey;
  /** Peso máximo de la sesión (o repeticiones máximas si el ejercicio no lleva peso). */
  v: number;
  reps: number;
}

/**
 * Evolución de un ejercicio: un punto por sesión con la serie más pesada.
 * Si nunca se ha anotado peso (dominadas sin lastre, plancha…), usa las repeticiones.
 */
export function exerciseProgress(sets: SetLog[]): { unit: 'kg' | 'reps'; points: ExercisePoint[] } {
  const done = sets.filter((s) => s.done && (s.kg || s.reps));
  const unit = done.some((s) => s.kg) ? 'kg' : 'reps';
  const byDate = new Map<DateKey, ExercisePoint>();
  for (const s of done) {
    const v = unit === 'kg' ? s.kg ?? 0 : s.reps ?? 0;
    if (unit === 'kg' && !v) continue;
    const cur = byDate.get(s.date);
    if (!cur || v > cur.v || (v === cur.v && (s.reps ?? 0) > cur.reps)) byDate.set(s.date, { date: s.date, v, reps: s.reps ?? 0 });
  }
  return { unit, points: [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) };
}
