import { DAY_NAMES, DAY_SHORT, type DateKey } from './types';

const pad = (n: number) => (n < 10 ? '0' : '') + n;

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromKey(k: DateKey): Date {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}
export function todayKey(now: Date = new Date()): DateKey {
  return toKey(now);
}
export function addDays(k: DateKey, n: number): DateKey {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
/** Día de la semana empezando en lunes: 0 = lunes … 6 = domingo. */
export function dow(k: DateKey): number {
  return (fromKey(k).getDay() + 6) % 7;
}
/** Lunes de la semana de k. */
export function mondayOf(k: DateKey): DateKey {
  return addDays(k, -dow(k));
}
/** Número de día absoluto (independiente de la zona horaria y del cambio de hora). */
export function dayNum(k: DateKey): number {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}
export function daysBetween(a: DateKey, b: DateKey): number {
  return dayNum(b) - dayNum(a);
}

const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'short' });
const month = (k: DateKey) => monthFmt.format(fromKey(k)).replace('.', '');

/** «Lunes 4 dic» */
export function longDate(k: DateKey): string {
  return `${DAY_NAMES[dow(k)]} ${fromKey(k).getDate()} ${month(k)}`;
}
/** «lun 4 dic» */
export function shortDate(k: DateKey): string {
  return `${DAY_SHORT[dow(k)]} ${fromKey(k).getDate()} ${month(k)}`;
}
/** Etiqueta de eje para un dayNum: «4 dic». */
export function dayNumLabel(n: number): string {
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(n * 86400000));
}
