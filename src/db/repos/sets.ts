import Dexie from 'dexie';
import type { DateKey, SetLog } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

/** Id fijo por día, ejercicio y número de serie: escribir dos veces la misma serie la actualiza. */
export const setId = (date: DateKey, exerciseId: string, index: number) => `${date}|${exerciseId}|${index}`;

export async function writeSet(date: DateKey, exerciseId: string, index: number, patch: Partial<Pick<SetLog, 'kg' | 'reps' | 'done'>>, d: EatliftDB = db) {
  await d.transaction('rw', d.sets, async () => {
    const id = setId(date, exerciseId, index);
    const cur = (await d.sets.get(id)) ?? { id, date, exerciseId, index, kg: null, reps: null, done: false };
    await d.sets.put({ ...cur, ...patch });
  });
}

/** Todas las series de un día, agrupadas por ejercicio. */
export async function setsOfDay(date: DateKey, d: EatliftDB = db): Promise<Map<string, SetLog[]>> {
  const logs = await d.sets.where('date').equals(date).toArray();
  const out = new Map<string, SetLog[]>();
  for (const l of logs) out.set(l.exerciseId, [...(out.get(l.exerciseId) ?? []), l]);
  return out;
}

/** Historial de un ejercicio anterior a una fecha. */
export function historyBefore(exerciseId: string, before: DateKey, d: EatliftDB = db): Promise<SetLog[]> {
  return d.sets.where('[exerciseId+date]').between([exerciseId, Dexie.minKey], [exerciseId, before], true, false).toArray();
}
