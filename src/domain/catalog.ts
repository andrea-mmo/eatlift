// Reglas del editor de menú y rutinas: validación y qué está en uso.
import { DAY_NAMES, SLOTS, SLOT_NAME, type Exercise, type Food, type Meal, type WeekMenu } from './types';

/** Dónde aparece una comida en el plan semanal: «Lunes · comida». */
export function mealUsage(mealId: string, week: WeekMenu): string[] {
  const out: string[] = [];
  week.forEach((day, i) => day.forEach((id, j) => { if (id === mealId) out.push(`${DAY_NAMES[i]} · ${SLOT_NAME[SLOTS[j]!].toLowerCase()}`); }));
  return out;
}

/** Días de la semana de entreno que usan una sesión. */
export function sessionUsage(sessionId: string, schedule: string[]): string[] {
  return schedule.flatMap((id, i) => (id === sessionId ? [DAY_NAMES[i]!] : []));
}

/** Comidas (también las quitadas) que usan un alimento. */
export function foodUsage(foodId: string, meals: Meal[]): string[] {
  return meals.filter((m) => m.ingredients.some((i) => i.foodId === foodId)).map((m) => m.name);
}

const finite = (n: number) => Number.isFinite(n);

export function validateMeal(m: Meal): string | null {
  if (!m.name.trim()) return 'Ponle un nombre.';
  const { kcal, p, c, f } = m.macros;
  if (![kcal, p, c, f].every((v) => finite(v) && v >= 0)) return 'Kcal y macros deben ser números de 0 en adelante.';
  if (m.ingredients.some((i) => !i.foodId)) return 'Elige el alimento de cada ingrediente.';
  if (m.ingredients.some((i) => !finite(i.qty) || i.qty <= 0)) return 'Cada ingrediente necesita una cantidad mayor que 0.';
  if (new Set(m.ingredients.map((i) => i.foodId)).size !== m.ingredients.length) return 'Hay un alimento repetido: junta las cantidades.';
  return null;
}

export function validateFood(f: Food): string | null {
  if (!f.shopName.trim()) return 'Ponle un nombre para la compra.';
  if (f.unit === 'ud' && (!f.singular?.trim() || !f.plural?.trim())) return 'Escribe el nombre en singular y en plural.';
  return null;
}

export function validateExercise(e: Exercise): string | null {
  if (!e.name.trim()) return 'Ponle un nombre.';
  if (!Number.isInteger(e.sets) || e.sets < 1 || e.sets > 12) return 'Las series deben ser un número entero entre 1 y 12.';
  if (!Number.isInteger(e.repMin) || !Number.isInteger(e.repMax) || e.repMin < 1) return 'Las repeticiones deben ser números enteros desde 1.';
  if (e.repMin > e.repMax) return 'El mínimo de repeticiones no puede ser mayor que el máximo.';
  if (!finite(e.step) || e.step < 0) return 'El salto de peso debe ser 0 o más.';
  return null;
}

/** Intercambia el elemento i con el que está `dir` posiciones más allá (−1 = arriba, +1 = abajo). */
export function move<T>(arr: T[], i: number, dir: number): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}
