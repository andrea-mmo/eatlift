import type { Transaction } from 'dexie';
import { DEFAULT_SETTINGS, FOODS, MEALS, SESSIONS, WEEK } from '../data';

/** Rellena una base de datos recién creada con el menú, las rutinas y los ajustes iniciales. */
export async function seedDatabase(tx: Transaction): Promise<void> {
  await tx.table('foods').bulkAdd(structuredClone(FOODS));
  await tx.table('meals').bulkAdd(structuredClone(MEALS));
  await tx.table('sessions').bulkAdd(structuredClone(SESSIONS));
  await tx.table('kv').bulkAdd([
    { key: 'settings', value: structuredClone(DEFAULT_SETTINGS) },
    { key: 'weekMenu', value: structuredClone(WEEK) },
  ]);
}
