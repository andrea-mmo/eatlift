import { DEFAULT_SETTINGS, WEEK } from '../../data';
import type { Settings, WeekMenu } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

export async function getSettings(d: EatliftDB = db): Promise<Settings> {
  const row = await d.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...(row?.value as Partial<Settings> | undefined) };
}
export async function updateSettings(patch: Partial<Settings>, d: EatliftDB = db): Promise<void> {
  const cur = await getSettings(d);
  await d.kv.put({ key: 'settings', value: { ...cur, ...patch } });
}
export async function getWeekMenu(d: EatliftDB = db): Promise<WeekMenu> {
  const row = await d.kv.get('weekMenu');
  return (row?.value as WeekMenu | undefined) ?? structuredClone(WEEK);
}
export async function setWeekMenu(week: WeekMenu, d: EatliftDB = db): Promise<void> {
  await d.kv.put({ key: 'weekMenu', value: week });
}
