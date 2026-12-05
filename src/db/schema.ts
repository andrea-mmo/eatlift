import Dexie, { type EntityTable } from 'dexie';
import type { DayLog, Food, Meal, Photo, Session, SetLog, ShopChecks } from '../domain/types';
import { seedDatabase } from './seed';

export interface KV {
  key: string;
  value: unknown;
}

export class EatliftDB extends Dexie {
  foods!: EntityTable<Food, 'id'>;
  meals!: EntityTable<Meal, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  kv!: EntityTable<KV, 'key'>;
  days!: EntityTable<DayLog, 'date'>;
  sets!: EntityTable<SetLog, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  shopChecks!: EntityTable<ShopChecks, 'weekStart'>;

  constructor(name = 'eatlift') {
    super(name);
    // Solo se declaran los campos indexados. Cambios futuros: añadir this.version(2)… con su migración.
    this.version(1).stores({
      foods: 'id',
      meals: 'id, slot',
      sessions: 'id, order',
      kv: 'key',
      days: 'date',
      sets: 'id, [exerciseId+date], date',
      photos: 'id, date',
      shopChecks: 'weekStart',
    });
    this.on('populate', (tx) => seedDatabase(tx));
  }
}

export const db = new EatliftDB();
