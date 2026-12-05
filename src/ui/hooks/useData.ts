import { useLiveQuery } from 'dexie-react-hooks';
import { getCatalog } from '../../db/repos/catalog';
import { getSettings, getWeekMenu } from '../../db/repos/settings';
import { db } from '../../db/schema';
import type { DateKey } from '../../domain/types';

/** Datos que se actualizan solos cuando cambia la base de datos. undefined mientras cargan. */
export const useSettings = () => useLiveQuery(() => getSettings(), []);
export const useWeekMenu = () => useLiveQuery(() => getWeekMenu(), []);
export const useCatalog = () => useLiveQuery(() => getCatalog(), []);
export const useDay = (date: DateKey) => useLiveQuery(async () => (await db.days.get(date)) ?? { date }, [date]);
