import type { ResolvedMeal } from '../../domain/nutrition';
import type { ClimbLog, DateKey, DayLog, MealEntry, NamedMacros, Slot } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

/** Lee el día, aplica el cambio y lo guarda, todo en una transacción. */
async function mutateDay(date: DateKey, fn: (d: DayLog) => void, d: EatliftDB = db): Promise<void> {
  await d.transaction('rw', d.days, async () => {
    const day = (await d.days.get(date)) ?? { date };
    fn(day);
    await d.days.put(day);
  });
}

function entry(day: DayLog, slot: Slot): MealEntry {
  day.meals ??= {};
  return (day.meals[slot] ??= { done: false });
}

/** Marca o desmarca. Al marcar guarda una copia de nombre y macros. */
export function toggleMealDone(date: DateKey, meal: ResolvedMeal, d?: EatliftDB) {
  return mutateDay(date, (day) => {
    const e = entry(day, meal.slot);
    e.done = !meal.done;
    if (e.done && !meal.custom) e.snapshot = { name: meal.name, ...meal.macros };
    else delete e.snapshot;
  }, d);
}

/** Cambia la comida de un hueco por otra del menú. Queda sin marcar. */
export function chooseMeal(date: DateKey, slot: Slot, mealId: string, d?: EatliftDB) {
  return mutateDay(date, (day) => {
    day.meals ??= {};
    day.meals[slot] = { mealId, done: false };
  }, d);
}

/** Comida escrita a mano: queda marcada como hecha. */
export function setCustomMeal(date: DateKey, slot: Slot, custom: NamedMacros, d?: EatliftDB) {
  return mutateDay(date, (day) => {
    day.meals ??= {};
    day.meals[slot] = { custom, done: true };
  }, d);
}

export function addExtra(date: DateKey, x: NamedMacros, d?: EatliftDB) {
  return mutateDay(date, (day) => { (day.extras ??= []).push(x); }, d);
}
export function removeExtra(date: DateKey, index: number, d?: EatliftDB) {
  return mutateDay(date, (day) => { day.extras?.splice(index, 1); }, d);
}

export type BodyField = 'weight' | 'waist' | 'steps';
export function setBody(date: DateKey, field: BodyField, value: number | null, d?: EatliftDB) {
  return mutateDay(date, (day) => {
    if (value == null) delete day[field];
    else day[field] = value;
  }, d);
}

export function setSessionOverride(date: DateKey, sessionId: string, d?: EatliftDB) {
  return mutateDay(date, (day) => { day.sessionId = sessionId; }, d);
}

export function updateClimb(date: DateKey, patch: Partial<ClimbLog>, d?: EatliftDB) {
  return mutateDay(date, (day) => { day.climb = { done: false, ...day.climb, ...patch }; }, d);
}
