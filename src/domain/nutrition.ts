import { dow } from './dates';
import { fmt } from './format';
import { SLOTS, type DateKey, type DayLog, type Food, type Ingredient, type Macros, type Meal, type Slot, type WeekMenu } from './types';

export const ZERO: Macros = Object.freeze({ kcal: 0, p: 0, c: 0, f: 0 });

export interface ResolvedMeal {
  slot: Slot;
  /** Id de la comida del menú (no hay si es una comida escrita a mano). */
  mealId?: string;
  name: string;
  macros: Macros;
  ingredients: Ingredient[];
  done: boolean;
  custom: boolean;
}

const pick = (m: Macros): Macros => ({ kcal: m.kcal || 0, p: m.p || 0, c: m.c || 0, f: m.f || 0 });

/** La comida de un hueco: escrita a mano, cambiada ese día o la del plan semanal. */
export function resolveMeal(date: DateKey, slot: Slot, day: DayLog | undefined, week: WeekMenu, meals: Map<string, Meal>): ResolvedMeal {
  const e = day?.meals?.[slot];
  if (e?.custom) return { slot, name: e.custom.name, macros: pick(e.custom), ingredients: [], done: e.done, custom: true };
  const id = e?.mealId ?? week[dow(date)]?.[SLOTS.indexOf(slot)];
  const m = id ? meals.get(id) : undefined;
  // Si ya estaba hecha, manda la copia guardada: editar el menú no cambia el pasado.
  const snap = e?.done ? e.snapshot : undefined;
  return {
    slot,
    mealId: id,
    name: snap?.name ?? m?.name ?? 'Comida no encontrada',
    macros: snap ? pick(snap) : m ? pick(m.macros) : { ...ZERO },
    ingredients: m?.ingredients ?? [],
    done: !!e?.done,
    custom: false,
  };
}

export function resolveDay(date: DateKey, day: DayLog | undefined, week: WeekMenu, meals: Map<string, Meal>): ResolvedMeal[] {
  return SLOTS.map((s) => resolveMeal(date, s, day, week, meals));
}

export function addMacros(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + (b.kcal || 0), p: a.p + (b.p || 0), c: a.c + (b.c || 0), f: a.f + (b.f || 0) };
}

/** consumed: comidas marcadas como hechas + extras. planned: las 4 comidas del día. */
export function dayTotals(meals: ResolvedMeal[], extras: Macros[] = []): { consumed: Macros; planned: Macros } {
  let consumed = { ...ZERO };
  let planned = { ...ZERO };
  for (const m of meals) {
    planned = addMacros(planned, m.macros);
    if (m.done) consumed = addMacros(consumed, m.macros);
  }
  for (const x of extras) consumed = addMacros(consumed, x);
  return { consumed, planned };
}

function qtyText(q: number): string {
  return q === 0.5 ? '½' : fmt(q, q % 1 ? 1 : 0);
}

/** «40 g avena · 2 huevos · ½ plátano» */
export function ingredientText(ings: Ingredient[], foods: Map<string, Food>): string {
  return ings
    .map(({ foodId, qty }) => {
      const f = foods.get(foodId);
      if (!f) return `${qty} ${foodId}`;
      if (f.unit === 'g') return `${qty} g ${f.menuName ?? f.shopName.toLowerCase()}`;
      return `${qtyText(qty)} ${qty <= 1 ? f.singular ?? f.shopName : f.plural ?? f.shopName}`;
    })
    .join(' · ');
}

export function macroLine(m: Macros): string {
  return `${fmt(m.kcal)} kcal · ${fmt(m.p)} g prot · ${fmt(m.c)} g carb · ${fmt(m.f)} g grasa`;
}
