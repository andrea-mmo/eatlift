import { describe, expect, it } from 'vitest';
import { FOODS, MEALS, WEEK } from '../data';
import { shoppingList, shoppingText } from './shopping';
import type { DayLog } from './types';

const meals = new Map(MEALS.map((m) => [m.id, m]));
const foods = new Map(FOODS.map((f) => [f.id, f]));
const MON = '2026-11-30';
const find = (groups: ReturnType<typeof shoppingList>, id: string) => groups.flatMap((g) => g.items).find((i) => i.foodId === id);

describe('lista de la compra', () => {
  const base = shoppingList(MON, new Map(), WEEK, meals, foods);

  it('suma los ingredientes del menú de la semana', () => {
    // yogur: d1×2 (400) + d2 (100) + d4×2 (500) + m2×3 (600)
    expect(find(base, 'yogurt')).toMatchObject({ qty: 1600, text: '1,6 kg' });
    // huevos: d2 (2) + d3×2 (2) + n2 (3)
    expect(find(base, 'huevo')).toMatchObject({ qty: 7, text: '7 ud' });
    expect(find(base, 'pan')?.text).toBe('4 rebanadas');
    expect(find(base, 'platano')?.text).toBe('1 ud');
    expect(find(base, 'aguacate')?.text).toBe('1 ud'); // ½ → 1
    expect(find(base, 'pechuga')?.text).toBe('400 g');
  });

  it('agrupa por categoría en orden y alfabéticamente', () => {
    expect(base.map((g) => g.name)).toEqual(['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Despensa']);
    const names = base[1]!.items.map((i) => i.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es')));
  });

  it('respeta los cambios de comida y omite las escritas a mano', () => {
    const days = new Map<string, DayLog>([
      [MON, { date: MON, meals: { comida: { mealId: 'c4', done: false }, cena: { custom: { name: 'Fuera', kcal: 700, p: 30, c: 70, f: 30 }, done: true } } }],
    ]);
    const g = shoppingList(MON, days, WEEK, meals, foods);
    expect(find(g, 'pechuga')?.qty).toBe(250); // sin el pollo con arroz del lunes
    expect(find(g, 'atun')?.qty).toBe(2); // jueves + lunes cambiado
    expect(find(g, 'salmon')?.qty).toBe(120); // solo el del domingo
  });

  it('texto para copiar', () => {
    expect(shoppingText(base)).toMatch(/^Fruta y verdura\n- Aguacate: 1 ud/);
  });
});
