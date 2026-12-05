import { describe, expect, it } from 'vitest';
import { backupOverdue, convertPrototype, dataUrlToBlob, detectFormat } from './backup';

// 1×1 px JPEG mínimo no hace falta: basta con bytes cualesquiera para comprobar la conversión.
const DATA_URL = 'data:image/jpeg;base64,' + btoa('hola');

const proto = {
  v: 1,
  settings: { kcal: 1650, p: 125, c: 170, f: 55, sched: ['pecho', 'espalda', 'escalada', 'gluteos', 'escalada', 'descanso', 'descanso'] },
  days: {
    // lunes 30 nov: plan d1, c1, m1, n1
    '2026-11-30': {
      meals: { desayuno: { d: true }, comida: { id: 'c3', d: true }, cena: { cu: { n: 'Pizza', k: 800, p: 30, c: 90, f: 30 }, d: true }, merienda: { id: 'm2', cu: null, d: false } },
      x: [{ n: 'Onza', k: 55, p: 1, c: 4, f: 4 }],
      bw: 58.2, wc: 70, st: 9000,
      w: { p1: [{ kg: '40', r: '8', d: true }, { kg: '42,5', r: '6', d: true }, { kg: '', r: '', d: false }] },
    },
    '2026-12-02': { t: 'escalada', cl: { min: 90, rpe: 7, note: 'V3', d: true } },
    basura: { bw: 1 },
  },
  photos: [{ id: 'f1', k: '2026-11-30', l: 'Lado', src: DATA_URL }, { id: 'mal', k: '2026-11-30', l: 'Frente', src: 'no' }],
  shop: { '2026-11-30': { avena: true, huevo: false } },
  meta: { backup: null },
};

describe('copia del prototipo', () => {
  it('se reconoce', () => {
    expect(detectFormat(proto)).toBe('prototype');
    expect(detectFormat({ app: 'eatlift', version: 1 })).toBe('eatlift');
    expect(detectFormat({ hola: 1 })).toBeNull();
  });

  const c = convertPrototype(proto);
  const mon = c.days.find((d) => d.date === '2026-11-30')!;

  it('comidas: plan, cambio, propia y copia de macros al estar hechas', () => {
    expect(mon.meals!.desayuno).toEqual({ done: true, snapshot: { name: 'Bol de avena y yogur', kcal: 387, p: 28, c: 45, f: 10 } });
    expect(mon.meals!.comida).toMatchObject({ mealId: 'c3', done: true, snapshot: { name: 'Lentejas con pollo', kcal: 540 } });
    expect(mon.meals!.cena).toEqual({ custom: { name: 'Pizza', kcal: 800, p: 30, c: 90, f: 30 }, done: true });
    expect(mon.meals!.merienda).toEqual({ mealId: 'm2', done: false });
  });
  it('extras, cuerpo, escalada y cambio de sesión', () => {
    expect(mon).toMatchObject({ weight: 58.2, waist: 70, steps: 9000, extras: [{ name: 'Onza', kcal: 55 }] });
    expect(c.days.find((d) => d.date === '2026-12-02')).toEqual({ date: '2026-12-02', sessionId: 'escalada', climb: { done: true, minutes: 90, rpe: 7, notes: 'V3' } });
    expect(c.days.some((d) => d.date === 'basura')).toBe(false);
  });
  it('series: texto a número, coma decimal, vacías fuera', () => {
    expect(c.sets).toEqual([
      { id: '2026-11-30|p1|0', date: '2026-11-30', exerciseId: 'p1', index: 0, kg: 40, reps: 8, done: true },
      { id: '2026-11-30|p1|1', date: '2026-11-30', exerciseId: 'p1', index: 1, kg: 42.5, reps: 6, done: true },
    ]);
  });
  it('objetivos, semana, compra y fotos', () => {
    expect(c.targets).toEqual({ kcal: 1650, p: 125, c: 170, f: 55 });
    expect(c.schedule).toBeUndefined(); // semana por defecto del prototipo: no pisa la de la app
    expect(convertPrototype({ settings: { sched: Array(7).fill('descanso') } }).schedule).toHaveLength(7);
    expect(c.shopChecks).toEqual([{ weekStart: '2026-11-30', foodIds: ['avena'] }]);
    expect(c.photos).toEqual([{ id: 'f1', date: '2026-11-30', pose: 'Lado', dataUrl: DATA_URL }]);
  });
  it('data URL → Blob', async () => {
    const b = dataUrlToBlob(DATA_URL);
    expect(b.type).toBe('image/jpeg');
    expect(await b.text()).toBe('hola');
  });
});

describe('recordatorio de copia', () => {
  it('avisa solo pasados más de 14 días', () => {
    expect(backupOverdue('2026-11-20', '2026-01-01', '2026-12-04', 14)).toBeNull(); // 14 justos
    expect(backupOverdue('2026-11-19', '2026-01-01', '2026-12-04', 14)).toEqual({ days: 15, never: false });
  });
  it('sin copia, cuenta desde el primer dato; sin datos no avisa', () => {
    expect(backupOverdue(undefined, '2026-11-01', '2026-12-04', 14)).toEqual({ days: 33, never: true });
    expect(backupOverdue(undefined, '2026-12-01', '2026-12-04', 14)).toBeNull();
    expect(backupOverdue(undefined, undefined, '2026-12-04', 14)).toBeNull();
  });
});
