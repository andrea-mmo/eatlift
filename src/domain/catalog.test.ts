import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, MEALS, SESSIONS, WEEK } from '../data';
import { foodUsage, mealUsage, move, sessionUsage, validateExercise, validateFood, validateMeal } from './catalog';

const meal = MEALS[0]!;
const ex = SESSIONS[0]!.exercises[0]!;

describe('uso en el plan', () => {
  it('comidas en el plan semanal', () => {
    expect(mealUsage('d1', WEEK)).toEqual(['Lunes · desayuno', 'Viernes · desayuno']);
    expect(mealUsage('nada', WEEK)).toEqual([]);
  });
  it('sesiones en la semana de entreno', () => {
    expect(sessionUsage('escalada', DEFAULT_SETTINGS.schedule)).toEqual(['Miércoles', 'Sábado']);
  });
  it('alimentos en comidas', () => {
    expect(foodUsage('aguacate', MEALS)).toEqual(['Wraps de ternera']);
  });
});

describe('validación', () => {
  it('comidas', () => {
    expect(validateMeal(meal)).toBeNull();
    expect(validateMeal({ ...meal, name: ' ' })).toMatch(/nombre/);
    expect(validateMeal({ ...meal, macros: { ...meal.macros, p: NaN } })).toMatch(/macros/);
    expect(validateMeal({ ...meal, ingredients: [{ foodId: 'avena', qty: 0 }] })).toMatch(/cantidad/);
    expect(validateMeal({ ...meal, ingredients: [{ foodId: 'avena', qty: 1 }, { foodId: 'avena', qty: 2 }] })).toMatch(/repetido/);
  });
  it('alimentos', () => {
    expect(validateFood({ id: 'x', shopName: 'Kiwi', category: 0, unit: 'ud', singular: 'kiwi' })).toMatch(/plural/);
    expect(validateFood({ id: 'x', shopName: 'Kiwi', category: 0, unit: 'ud', singular: 'kiwi', plural: 'kiwis' })).toBeNull();
  });
  it('ejercicios', () => {
    expect(validateExercise(ex)).toBeNull();
    expect(validateExercise({ ...ex, repMin: 10, repMax: 8 })).toMatch(/mínimo/);
    expect(validateExercise({ ...ex, sets: 0 })).toMatch(/series/);
    expect(validateExercise({ ...ex, step: -1 })).toMatch(/salto/);
  });
});

describe('ordenar', () => {
  it('sube y baja sin salirse', () => {
    expect(move([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
});
