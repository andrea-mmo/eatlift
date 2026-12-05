// Formato de la copia de seguridad y conversión de los datos del prototipo (plan-forma.html).
import { MEALS, WEEK } from '../data';
import { daysBetween, dow } from './dates';
import { parseNum } from './format';
import {
  SLOTS, type DateKey, type DayLog, type Food, type Meal, type MealEntry, type NamedMacros, type Pose,
  type Session, type SetLog, type Settings, type ShopChecks, type WeekMenu,
} from './types';

export const BACKUP_APP = 'eatlift';
export const BACKUP_VERSION = 1;

/** Metadatos de una foto en la copia; la imagen va aparte (en el ZIP) o no va (copia sin fotos). */
export interface PhotoMeta {
  id: string;
  date: DateKey;
  pose: Pose;
  w: number;
  h: number;
  /** Ruta dentro del ZIP. */
  file?: string;
}

export interface BackupData {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  settings: Settings;
  weekMenu: WeekMenu;
  foods: Food[];
  meals: Meal[];
  sessions: Session[];
  days: DayLog[];
  sets: SetLog[];
  shopChecks: ShopChecks[];
  photos: PhotoMeta[];
}

export type DetectedFormat = 'eatlift' | 'prototype' | null;

export function detectFormat(o: unknown): DetectedFormat {
  if (!o || typeof o !== 'object') return null;
  const x = o as Record<string, unknown>;
  if (x.app === BACKUP_APP && typeof x.version === 'number') return 'eatlift';
  if (x.days && typeof x.days === 'object' && !Array.isArray(x.days) && x.settings && typeof x.settings === 'object') return 'prototype';
  return null;
}

/** Comprueba lo imprescindible de una copia de Eatlift. Devuelve el motivo si no vale. */
export function validateBackup(o: BackupData): string | null {
  if (o.version > BACKUP_VERSION) return 'Esta copia es de una versión más nueva de la app. Actualiza la app y vuelve a intentarlo.';
  const arrays: (keyof BackupData)[] = ['foods', 'meals', 'sessions', 'days', 'sets', 'shopChecks', 'photos'];
  for (const k of arrays) if (!Array.isArray(o[k])) return `La copia está incompleta (falta «${k}»).`;
  if (!o.settings || !Array.isArray(o.settings.schedule) || o.settings.schedule.length !== 7) return 'La copia no tiene ajustes válidos.';
  if (!Array.isArray(o.weekMenu) || o.weekMenu.length !== 7) return 'La copia no tiene un plan semanal válido.';
  if (o.days.some((d) => typeof d?.date !== 'string')) return 'Hay días sin fecha en la copia.';
  return null;
}

// ───────────── Prototipo ─────────────

interface ProtoMacro { n?: string; k?: number; p?: number; c?: number; f?: number }
interface ProtoDay {
  meals?: Record<string, { id?: string; cu?: ProtoMacro | null; d?: boolean }>;
  x?: ProtoMacro[];
  bw?: number; wc?: number; st?: number;
  t?: string;
  w?: Record<string, { kg?: string | number; r?: string | number; d?: boolean }[]>;
  cl?: { min?: number | null; rpe?: number | null; note?: string; d?: boolean };
}
export interface ProtoData {
  settings?: { kcal?: number; p?: number; c?: number; f?: number; sched?: string[] };
  days?: Record<string, ProtoDay>;
  photos?: { id?: string; k?: string; l?: string; src?: string }[];
  shop?: Record<string, Record<string, boolean>>;
}

/** Semana por defecto del prototipo. Si no la cambiaste allí, no se importa: se mantiene la de la app. */
export const PROTOTYPE_DEFAULT_SCHEDULE = ['pecho', 'espalda', 'escalada', 'gluteos', 'escalada', 'descanso', 'descanso'];

export interface ConvertedPrototype {
  targets?: Settings['targets'];
  schedule?: string[];
  days: DayLog[];
  sets: SetLog[];
  shopChecks: ShopChecks[];
  photos: { id: string; date: DateKey; pose: Pose; dataUrl: string }[];
}

const macro = (m: ProtoMacro): NamedMacros => ({ name: (m.n ?? '').trim() || 'Sin nombre', kcal: m.k || 0, p: m.p || 0, c: m.c || 0, f: m.f || 0 });
const isDate = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k);
const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/**
 * Convierte la copia del prototipo. Las comidas hechas guardan una copia de sus macros
 * con los valores del menú del prototipo (que son los mismos que los iniciales de la app).
 */
export function convertPrototype(o: ProtoData): ConvertedPrototype {
  const seed = new Map(MEALS.map((m) => [m.id, m]));
  const days: DayLog[] = [];
  const sets: SetLog[] = [];

  for (const [date, d] of Object.entries(o.days ?? {})) {
    if (!isDate(date) || !d || typeof d !== 'object') continue;
    const day: DayLog = { date };

    if (d.meals) {
      const meals: Partial<Record<(typeof SLOTS)[number], MealEntry>> = {};
      for (const slot of SLOTS) {
        const e = d.meals[slot];
        if (!e) continue;
        if (e.cu) { meals[slot] = { custom: macro(e.cu), done: !!e.d }; continue; }
        const entry: MealEntry = { done: !!e.d };
        if (e.id) entry.mealId = e.id;
        if (entry.done) {
          const id = e.id ?? WEEK[dow(date)]?.[SLOTS.indexOf(slot)];
          const m = id ? seed.get(id) : undefined;
          if (m) entry.snapshot = { name: m.name, ...m.macros };
        }
        meals[slot] = entry;
      }
      if (Object.keys(meals).length) day.meals = meals;
    }
    if (Array.isArray(d.x) && d.x.length) day.extras = d.x.map(macro);
    if (num(d.bw) !== undefined) day.weight = d.bw;
    if (num(d.wc) !== undefined) day.waist = d.wc;
    if (num(d.st) !== undefined) day.steps = d.st;
    if (d.t) day.sessionId = d.t;
    if (d.cl) {
      day.climb = { done: !!d.cl.d };
      if (num(d.cl.min) !== undefined) day.climb.minutes = d.cl.min!;
      if (num(d.cl.rpe) !== undefined) day.climb.rpe = d.cl.rpe!;
      if (d.cl.note) day.climb.notes = d.cl.note;
    }
    for (const [exerciseId, arr] of Object.entries(d.w ?? {})) {
      (arr ?? []).forEach((s, index) => {
        if (!s) return;
        const kg = parseNum(s.kg), reps = parseNum(s.r);
        if (kg === null && reps === null && !s.d) return;
        sets.push({ id: `${date}|${exerciseId}|${index}`, date, exerciseId, index, kg, reps: reps === null ? null : Math.round(reps), done: !!s.d });
      });
    }
    if (Object.keys(day).length > 1) days.push(day);
  }

  const s = o.settings ?? {};
  const targets = [s.kcal, s.p, s.c, s.f].every((v) => typeof v === 'number' && v > 0) ? { kcal: s.kcal!, p: s.p!, c: s.c!, f: s.f! } : undefined;
  const poses: Pose[] = ['Frente', 'Lado', 'Espalda'];

  return {
    targets,
    schedule: Array.isArray(s.sched) && s.sched.length === 7 && s.sched.join() !== PROTOTYPE_DEFAULT_SCHEDULE.join() ? s.sched : undefined,
    days,
    sets,
    shopChecks: Object.entries(o.shop ?? {})
      .filter(([k]) => isDate(k))
      .map(([weekStart, m]) => ({ weekStart, foodIds: Object.keys(m ?? {}).filter((f) => m[f]) }))
      .filter((x) => x.foodIds.length),
    photos: (o.photos ?? [])
      .filter((p) => p?.src?.startsWith('data:image/') && p.k && isDate(p.k))
      .map((p, i) => ({ id: p.id || `proto${i}`, date: p.k!, pose: poses.includes(p.l as Pose) ? (p.l as Pose) : 'Frente', dataUrl: p.src! })),
  };
}

/** data:image/jpeg;base64,… → Blob */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [head = '', b64 = ''] = dataUrl.split(',');
  const type = /data:([^;]+)/.exec(head)?.[1] ?? 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

// ───────────── Recordatorio ─────────────

/**
 * Días sin copia: desde la última o, si nunca hiciste una, desde el primer dato registrado.
 * null si no hay nada que perder todavía o si no han pasado más de `limit` días.
 */
export function backupOverdue(lastBackupAt: DateKey | undefined, firstDataDate: DateKey | undefined, today: DateKey, limit: number): { days: number; never: boolean } | null {
  if (!firstDataDate) return null;
  const days = daysBetween(lastBackupAt ?? firstDataDate, today);
  return days > limit ? { days, never: !lastBackupAt } : null;
}
