import { FOODS, MEALS, SESSIONS, WEEK } from '../../data';
import type { Food, Meal, Session } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

export interface Catalog {
  foods: Map<string, Food>;
  meals: Map<string, Meal>;
  sessions: Session[];
}

export async function getCatalog(d: EatliftDB = db): Promise<Catalog> {
  const [foods, meals, sessions] = await Promise.all([d.foods.toArray(), d.meals.toArray(), d.sessions.orderBy('order').toArray()]);
  return {
    foods: new Map(foods.map((f) => [f.id, f])),
    meals: new Map(meals.map((m) => [m.id, m])),
    sessions,
  };
}

// ── Edición ──

export const saveMeal = (m: Meal, d: EatliftDB = db) => d.meals.put(m);
export const saveFood = (f: Food, d: EatliftDB = db) => d.foods.put(f);
export const deleteFood = (id: string, d: EatliftDB = db) => d.foods.delete(id);
export const saveSession = (s: Session, d: EatliftDB = db) => d.sessions.put(s);

export async function setMealArchived(id: string, archived: boolean, d: EatliftDB = db) {
  await d.meals.update(id, { archived });
}
export async function setSessionArchived(id: string, archived: boolean, d: EatliftDB = db) {
  await d.sessions.update(id, { archived });
}

/** Orden para una sesión nueva: al final. */
export async function nextSessionOrder(d: EatliftDB = db): Promise<number> {
  const last = await d.sessions.orderBy('order').last();
  return (last?.order ?? -1) + 1;
}

/**
 * Vuelve a poner el menú original: alimentos, comidas y plan semanal del prototipo.
 * Las comidas y alimentos que hayas creado tú se conservan.
 */
export async function restoreMenuDefaults(d: EatliftDB = db) {
  await d.transaction('rw', d.foods, d.meals, d.kv, async () => {
    await d.foods.bulkPut(structuredClone(FOODS));
    await d.meals.bulkPut(structuredClone(MEALS));
    await d.kv.put({ key: 'weekMenu', value: structuredClone(WEEK) });
  });
}

/** Vuelve a poner las rutinas originales. Las sesiones que hayas creado tú se conservan. */
export async function restoreRoutineDefaults(d: EatliftDB = db) {
  await d.sessions.bulkPut(structuredClone(SESSIONS));
}
