import { describe, expect, it } from 'vitest';
import { FOODS, MEALS, WEEK } from '../data';
import { dayTotals, ingredientText, resolveDay, resolveMeal } from './nutrition';
import type { DayLog } from './types';

const meals = new Map(MEALS.map((m) => [m.id, m]));
const foods = new Map(FOODS.map((f) => [f.id, f]));
const MON = '2026-11-30'; // lunes: d1, c1, m1, n1

describe('comidas del día', () => {
  it('sin registro, usa el plan semanal', () => {
    expect(resolveDay(MON, undefined, WEEK, meals).map((m) => m.mealId)).toEqual(['d1', 'c1', 'm1', 'n1']);
  });
  it('respeta el cambio de comida y la comida escrita a mano', () => {
    const day: DayLog = { date: MON, meals: { comida: { mealId: 'c3', done: false }, cena: { custom: { name: 'Pizza', kcal: 800, p: 30, c: 90, f: 30 }, done: true } } };
    const r = resolveDay(MON, day, WEEK, meals);
    expect(r[1]!.name).toBe('Lentejas con pollo');
    expect(r[3]).toMatchObject({ name: 'Pizza', custom: true, done: true, macros: { kcal: 800 } });
  });
  it('una comida hecha usa su copia aunque el menú cambie', () => {
    const edited = new Map(meals);
    edited.set('d1', { ...meals.get('d1')!, macros: { kcal: 999, p: 1, c: 1, f: 1 } });
    const day: DayLog = { date: MON, meals: { desayuno: { done: true, snapshot: { name: 'Bol de avena y yogur', kcal: 387, p: 28, c: 45, f: 10 } } } };
    expect(resolveMeal(MON, 'desayuno', day, WEEK, edited).macros.kcal).toBe(387);
  });
});

describe('totales diarios de macros', () => {
  it('lunes completo del plan', () => {
    const t = dayTotals(resolveDay(MON, undefined, WEEK, meals));
    expect(t.planned).toEqual({ kcal: 387 + 530 + 260 + 480, p: 28 + 42 + 26 + 31, c: 45 + 57 + 24 + 50, f: 10 + 13 + 7 + 16 });
    expect(t.consumed).toEqual({ kcal: 0, p: 0, c: 0, f: 0 });
  });
  it('consumido = comidas hechas + extras', () => {
    const day: DayLog = { date: MON, meals: { desayuno: { done: true }, comida: { done: true } } };
    const t = dayTotals(resolveDay(MON, day, WEEK, meals), [{ kcal: 100, p: 5, c: 10, f: 3 }]);
    expect(t.consumed).toEqual({ kcal: 387 + 530 + 100, p: 28 + 42 + 5, c: 45 + 57 + 10, f: 10 + 13 + 3 });
  });
});

describe('texto de ingredientes', () => {
  it('gramos, unidades, singular, plural y medio', () => {
    expect(ingredientText(meals.get('d3')!.ingredients, foods)).toBe('40 g avena · 1 huevo · 100 g claras · ½ plátano · 15 g crema de cacahuete');
    expect(ingredientText(meals.get('d2')!.ingredients, foods)).toBe('2 rebanadas de pan integral · 2 huevos · 1 tomate · 100 g yogur griego 0 %');
  });
});
