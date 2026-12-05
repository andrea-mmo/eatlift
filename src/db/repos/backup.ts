import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import {
  BACKUP_APP, BACKUP_VERSION, convertPrototype, dataUrlToBlob, detectFormat, validateBackup,
  type BackupData, type ConvertedPrototype, type PhotoMeta, type ProtoData,
} from '../../domain/backup';
import { todayKey } from '../../domain/dates';
import type { DateKey, Photo } from '../../domain/types';
import { db, type EatliftDB } from '../schema';
import { seedDatabase } from '../seed';
import { getSettings, getWeekMenu, updateSettings } from './settings';

const allTables = (d: EatliftDB) => [d.foods, d.meals, d.sessions, d.kv, d.days, d.sets, d.photos, d.shopChecks];

async function snapshot(d: EatliftDB): Promise<{ data: BackupData; photos: Photo[] }> {
  const [settings, weekMenu, foods, meals, sessions, days, sets, shopChecks, photos] = await Promise.all([
    getSettings(d), getWeekMenu(d), d.foods.toArray(), d.meals.toArray(), d.sessions.toArray(),
    d.days.toArray(), d.sets.toArray(), d.shopChecks.toArray(), d.photos.toArray(),
  ]);
  return {
    photos,
    data: { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), settings, weekMenu, foods, meals, sessions, days, sets, shopChecks, photos: [] },
  };
}

const meta = (p: Photo, file?: string): PhotoMeta => ({ id: p.id, date: p.date, pose: p.pose, w: p.w, h: p.h, ...(file ? { file } : {}) });

/** Copia completa en ZIP (data.json + fotos JPG) o solo JSON, sin las imágenes. */
export async function buildBackup(withPhotos: boolean, d: EatliftDB = db): Promise<{ blob: Blob; name: string }> {
  const { data, photos } = await snapshot(d);
  const stamp = todayKey();
  if (!withPhotos) {
    data.photos = [];
    return { blob: new Blob([JSON.stringify(data)], { type: 'application/json' }), name: `eatlift-${stamp}.json` };
  }
  const files: Zippable = {};
  for (const p of photos) {
    const file = `photos/${p.id}.jpg`;
    data.photos.push(meta(p, file));
    // Los JPG ya vienen comprimidos: nivel 0.
    files[file] = [new Uint8Array(await p.blob.arrayBuffer()), { level: 0 }];
  }
  files['data.json'] = strToU8(JSON.stringify(data));
  return { blob: new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), name: `eatlift-${stamp}.zip` };
}

/** Una copia leída y validada, lista para aplicar cuando se confirme. */
export type Pending =
  | { kind: 'eatlift'; data: BackupData; photos: Photo[]; withPhotos: boolean }
  | { kind: 'prototype'; data: ConvertedPrototype; photos: Photo[] };

export class BackupError extends Error {}
const INVALID = 'No parece una copia válida de Eatlift ni del prototipo.';

function parseJson(text: string): unknown {
  try { return JSON.parse(text.trim()); } catch { throw new BackupError(INVALID); }
}

/** Lee un archivo (ZIP o JSON) o un texto pegado. No toca la base de datos. */
export async function readBackup(input: Blob | string): Promise<Pending> {
  let obj: unknown;
  let files: Record<string, Uint8Array> = {};
  if (typeof input === 'string') obj = parseJson(input);
  else {
    const bytes = new Uint8Array(await input.arrayBuffer());
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      try { files = unzipSync(bytes); } catch { throw new BackupError('El ZIP está dañado.'); }
      if (!files['data.json']) throw new BackupError(INVALID);
      obj = parseJson(strFromU8(files['data.json']));
    } else obj = parseJson(new TextDecoder().decode(bytes));
  }

  const format = detectFormat(obj);
  if (format === 'prototype') {
    const data = convertPrototype(obj as ProtoData);
    const photos: Photo[] = [];
    for (const p of data.photos) {
      try { photos.push({ id: p.id, date: p.date, pose: p.pose, blob: dataUrlToBlob(p.dataUrl), w: 0, h: 0 }); } catch { /* foto dañada */ }
    }
    return { kind: 'prototype', data, photos };
  }
  if (format === 'eatlift') {
    const data = obj as BackupData;
    const err = validateBackup(data);
    if (err) throw new BackupError(err);
    const photos: Photo[] = [];
    for (const m of data.photos) {
      const bytes = m.file ? files[m.file] : undefined;
      if (!bytes) throw new BackupError('A la copia le faltan fotos.');
      photos.push({ id: m.id, date: m.date, pose: m.pose, w: m.w, h: m.h, blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }) });
    }
    return { kind: 'eatlift', data, photos, withPhotos: Object.keys(files).length > 0 };
  }
  throw new BackupError(INVALID);
}

/**
 * Aplica una copia, todo o nada.
 * - Eatlift: sustituye todos los datos. Una copia sin fotos (JSON) conserva las fotos que ya haya.
 * - Prototipo: sustituye registros (días, series, compra, fotos) y objetivos; conserva menú y rutinas.
 */
export async function applyBackup(b: Pending, d: EatliftDB = db): Promise<void> {
  await d.transaction('rw', allTables(d), async () => {
    if (b.kind === 'eatlift') {
      const x = b.data;
      const tables = [d.foods, d.meals, d.sessions, d.kv, d.days, d.sets, d.shopChecks, ...(b.withPhotos ? [d.photos] : [])];
      for (const t of tables) await t.clear();
      await d.foods.bulkPut(x.foods);
      await d.meals.bulkPut(x.meals);
      await d.sessions.bulkPut(x.sessions);
      await d.kv.bulkPut([
        { key: 'settings', value: { ...x.settings, lastBackupAt: x.exportedAt ? todayKey(new Date(x.exportedAt)) : undefined } },
        { key: 'weekMenu', value: x.weekMenu },
      ]);
      await d.days.bulkPut(x.days);
      await d.sets.bulkPut(x.sets);
      await d.shopChecks.bulkPut(x.shopChecks);
      if (b.withPhotos) await d.photos.bulkPut(b.photos);
    } else {
      for (const t of [d.days, d.sets, d.shopChecks, d.photos]) await t.clear();
      await d.days.bulkPut(b.data.days);
      await d.sets.bulkPut(b.data.sets);
      await d.shopChecks.bulkPut(b.data.shopChecks);
      await d.photos.bulkPut(b.photos);
      await updateSettings({
        ...(b.data.targets ? { targets: b.data.targets } : {}),
        ...(b.data.schedule ? { schedule: b.data.schedule } : {}),
      }, d);
    }
  });
}

/** Resumen para pedir confirmación. */
export function describePending(b: Pending): string {
  const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`;
  const what = `${n(b.data.days.length, 'día', 'días')} con registros, ${n(b.data.sets.length, 'serie', 'series')} y ${n(b.photos.length, 'foto', 'fotos')}`;
  if (b.kind === 'prototype') return `Copia del prototipo: ${what}. Sustituirá tus registros y fotos de ahora y tus objetivos. El menú y las rutinas no cambian.`;
  return `Copia de Eatlift: ${what}. Sustituirá todos tus datos, menú y rutinas incluidos.${b.withPhotos ? '' : ' Es una copia sin fotos: las que tengas ahora se conservan.'}`;
}

/** Borra todo y vuelve a los valores iniciales. */
export async function resetAll(d: EatliftDB = db): Promise<void> {
  await d.transaction('rw', allTables(d), async (tx) => {
    for (const t of allTables(d)) await t.clear();
    await seedDatabase(tx);
  });
}

export const markBackupDone = (d: EatliftDB = db) => updateSettings({ lastBackupAt: todayKey() }, d);

/** Fecha del primer dato registrado (para el recordatorio). */
export async function firstDataDate(d: EatliftDB = db): Promise<DateKey | undefined> {
  const [day, set, photo] = await Promise.all([d.days.orderBy('date').first(), d.sets.orderBy('date').first(), d.photos.orderBy('date').first()]);
  return [day?.date, set?.date, photo?.date].filter((x): x is DateKey => !!x).sort()[0];
}
