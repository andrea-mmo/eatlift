import { uid } from '../../domain/format';
import type { DateKey, Photo, Pose } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

export async function addPhoto(date: DateKey, pose: Pose, img: { blob: Blob; w: number; h: number }, d: EatliftDB = db): Promise<Photo> {
  const p: Photo = { id: uid(), date, pose, ...img };
  await d.photos.add(p);
  return p;
}
export const deletePhoto = (id: string, d: EatliftDB = db) => d.photos.delete(id);
/** Más recientes primero. */
export const listPhotos = (d: EatliftDB = db) => d.photos.orderBy('date').reverse().toArray();
