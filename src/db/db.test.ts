import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, FOODS, MEALS, SESSIONS, WEEK } from '../data';
import { getCatalog } from './repos/catalog';
import { getSettings, getWeekMenu, updateSettings } from './repos/settings';
import { EatliftDB } from './schema';

let n = 0;
const fresh = () => new EatliftDB('test-' + n++);
let cur: EatliftDB | null = null;
afterEach(async () => { await cur?.delete(); });

describe('base de datos', () => {
  it('se rellena con los datos del prototipo la primera vez', async () => {
    cur = fresh();
    const cat = await getCatalog(cur);
    expect(cat.foods.size).toBe(FOODS.length);
    expect(cat.meals.size).toBe(MEALS.length);
    expect(cat.sessions.map((s) => s.id)).toEqual(SESSIONS.map((s) => s.id));
    expect(await getWeekMenu(cur)).toEqual(WEEK);
    expect(await getSettings(cur)).toEqual(DEFAULT_SETTINGS);
  });
  it('guarda cambios de ajustes sin perder el resto', async () => {
    cur = fresh();
    await updateSettings({ restSeconds: 90 }, cur);
    const s = await getSettings(cur);
    expect(s.restSeconds).toBe(90);
    expect(s.targets).toEqual(DEFAULT_SETTINGS.targets);
  });
});

import { addExtra, chooseMeal, toggleMealDone } from './repos/days';
import { historyBefore, setsOfDay, writeSet } from './repos/sets';
import { resolveMeal } from '../domain/nutrition';

describe('registro diario', () => {
  it('marcar una comida guarda la copia; cambiarla la desmarca', async () => {
    cur = fresh();
    const cat = await getCatalog(cur);
    const date = '2026-11-30';
    const m = resolveMeal(date, 'desayuno', undefined, WEEK, cat.meals);
    await toggleMealDone(date, m, cur);
    let day = await cur.days.get(date);
    expect(day?.meals?.desayuno).toMatchObject({ done: true, snapshot: { name: 'Bol de avena y yogur', kcal: 387 } });
    await chooseMeal(date, 'desayuno', 'd2', cur);
    day = await cur.days.get(date);
    expect(day?.meals?.desayuno).toEqual({ mealId: 'd2', done: false });
    await addExtra(date, { name: 'Onza', kcal: 50, p: 1, c: 3, f: 4 }, cur);
    expect((await cur.days.get(date))?.extras).toHaveLength(1);
  });
  it('series: actualizar y consultar historial', async () => {
    cur = fresh();
    await writeSet('2026-11-27', 'p1', 0, { kg: 40, reps: 8, done: true }, cur);
    await writeSet('2026-11-27', 'p1', 0, { reps: 7 }, cur);
    await writeSet('2026-12-04', 'p1', 0, { kg: 42, done: false }, cur);
    expect((await setsOfDay('2026-11-27', cur)).get('p1')).toEqual([{ id: '2026-11-27|p1|0', date: '2026-11-27', exerciseId: 'p1', index: 0, kg: 40, reps: 7, done: true }]);
    expect((await historyBefore('p1', '2026-12-04', cur)).map((s) => s.date)).toEqual(['2026-11-27']);
  });
});

import { restoreMenuDefaults, saveMeal, setMealArchived } from './repos/catalog';
import { setWeekMenu } from './repos/settings';

describe('editor de catálogo', () => {
  it('restaurar el menú deshace cambios y conserva lo creado', async () => {
    cur = fresh();
    const d1 = (await cur.meals.get('d1'))!;
    await saveMeal({ ...d1, macros: { ...d1.macros, kcal: 1 } }, cur);
    await setMealArchived('d2', true, cur);
    await saveMeal({ id: 'mia', slot: 'cena', name: 'Mía', ingredients: [], macros: { kcal: 1, p: 1, c: 1, f: 1 } }, cur);
    await setWeekMenu(WEEK.map((d) => d.map(() => 'mia')), cur);
    await restoreMenuDefaults(cur);
    expect((await cur.meals.get('d1'))!.macros.kcal).toBe(387);
    expect((await cur.meals.get('d2'))!.archived).toBeUndefined();
    expect(await cur.meals.get('mia')).toBeDefined();
    expect(await getWeekMenu(cur)).toEqual(WEEK);
  });
});

import { applyBackup, buildBackup, firstDataDate, readBackup, resetAll } from './repos/backup';
import { addPhoto } from './repos/photos';

describe('copia de seguridad', () => {
  async function filled() {
    const d = fresh();
    await addExtra('2026-11-30', { name: 'Onza', kcal: 50, p: 1, c: 3, f: 4 }, d);
    await writeSet('2026-11-30', 'p1', 0, { kg: 40, reps: 8, done: true }, d);
    await updateSettings({ restSeconds: 77 }, d);
    await addPhoto('2026-11-30', 'Lado', { blob: new Blob(['jpg-falso'], { type: 'image/jpeg' }), w: 3, h: 4 }, d);
    return d;
  }
  it('ZIP: exportar, borrar todo y restaurar deja lo mismo, fotos incluidas', async () => {
    cur = await filled();
    const { blob, name } = await buildBackup(true, cur);
    expect(name).toMatch(/^eatlift-\d{4}-\d\d-\d\d\.zip$/);
    await resetAll(cur);
    expect(await cur.days.count()).toBe(0);
    expect(await cur.meals.count()).toBe(MEALS.length);
    await applyBackup(await readBackup(blob), cur);
    expect((await cur.days.get('2026-11-30'))?.extras).toHaveLength(1);
    expect(await cur.sets.count()).toBe(1);
    expect((await getSettings(cur)).restSeconds).toBe(77);
    const [ph] = await cur.photos.toArray();
    expect(await ph!.blob.text()).toBe('jpg-falso');
    expect(await firstDataDate(cur)).toBe('2026-11-30');
  });
  it('JSON sin fotos conserva las fotos actuales', async () => {
    cur = await filled();
    const { blob } = await buildBackup(false, cur);
    await applyBackup(await readBackup(await blob.text()), cur);
    expect(await cur.photos.count()).toBe(1);
    expect(await cur.sets.count()).toBe(1);
  });
  it('prototipo: importa registros sin tocar el menú', async () => {
    cur = fresh();
    const proto = { settings: { kcal: 1600, p: 120, c: 160, f: 50 }, days: { '2026-11-30': { bw: 58 } }, photos: [{ id: 'a', k: '2026-11-30', l: 'Frente', src: 'data:image/jpeg;base64,' + btoa('x') }] };
    await applyBackup(await readBackup(JSON.stringify(proto)), cur);
    expect((await cur.days.get('2026-11-30'))?.weight).toBe(58);
    expect((await getSettings(cur)).targets.kcal).toBe(1600);
    expect(await cur.photos.count()).toBe(1);
    expect(await cur.meals.count()).toBe(MEALS.length);
  });
  it('rechaza texto que no es una copia sin tocar nada', async () => {
    await expect(readBackup('hola')).rejects.toThrow(/copia válida/);
    await expect(readBackup('{"a":1}')).rejects.toThrow(/copia válida/);
  });
});
