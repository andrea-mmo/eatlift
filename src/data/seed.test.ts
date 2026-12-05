// Garantiza que los datos iniciales son idénticos a los del prototipo.
// El prototipo no se publica (.gitignore): la comparación solo se ejecuta donde exista el archivo.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FOODS, MEALS, SESSIONS, WEEK } from './index';

const file = new URL('../../prototipo/plan-forma.html', import.meta.url);
const hasPrototype = existsSync(file);
const html = hasPrototype ? readFileSync(file, 'utf8') : '';
function grab(name: string): any {
  const m = html.match(new RegExp('var ' + name + '=([\\s\\S]*?\\n[\\]}]);'));
  if (!m) throw new Error('No encuentro ' + name);
  return Function('return ' + m[1])();
}

describe.skipIf(!hasPrototype)('datos iniciales = prototipo', () => {
  it('FOODS', () => {
    const P = grab('FOODS');
    expect(FOODS.map((f) => f.id)).toEqual(Object.keys(P));
    for (const f of FOODS) {
      const p = P[f.id];
      expect([f.shopName, f.category, f.unit, f.menuName, f.singular, f.plural, f.shopUnit]).toEqual([p.n, p.c, p.u, p.s, p.s1, p.sn, p.su]);
    }
  });
  it('MEALS', () => {
    const P = grab('MEALS');
    expect(MEALS.map((m) => m.id)).toEqual(Object.keys(P));
    for (const m of MEALS) {
      const p = P[m.id];
      expect(m.slot).toBe(p.s);
      expect(m.name).toBe(p.n);
      expect(m.ingredients.map((i) => [i.foodId, i.qty])).toEqual(p.ing);
      expect(m.macros).toEqual({ kcal: p.k, p: p.p, c: p.c, f: p.f });
    }
  });
  it('WEEK', () => {
    expect(WEEK).toEqual(grab('WEEK'));
  });
  it('SESSIONS', () => {
    const P = grab('SESSIONS');
    expect(SESSIONS.map((s) => s.id)).toEqual(Object.keys(P));
    for (const s of SESSIONS) {
      const p = P[s.id];
      expect([s.name, s.subtitle]).toEqual([p.n, p.sub]);
      expect(s.exercises.map((e) => [e.id, e.name, e.sets, e.repMin, e.repMax, e.step, e.note, !!e.optional]))
        .toEqual(p.ex.map((e: any) => [e.id, e.n, e.sets, e.lo, e.hi, e.step, e.note, !!e.opt]));
    }
  });
});

describe('coherencia de los datos iniciales', () => {
  it('todas las comidas del plan y los ingredientes existen', () => {
    const meals = new Set(MEALS.map((m) => m.id));
    const foods = new Set(FOODS.map((f) => f.id));
    expect(WEEK.flat().every((id) => meals.has(id))).toBe(true);
    expect(MEALS.flatMap((m) => m.ingredients).every((i) => foods.has(i.foodId))).toBe(true);
  });
});
