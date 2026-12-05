import type { DateKey } from '../../domain/types';
import { db, type EatliftDB } from '../schema';

export async function toggleShopItem(weekStart: DateKey, foodId: string, d: EatliftDB = db) {
  await d.transaction('rw', d.shopChecks, async () => {
    const cur = (await d.shopChecks.get(weekStart))?.foodIds ?? [];
    const foodIds = cur.includes(foodId) ? cur.filter((x) => x !== foodId) : [...cur, foodId];
    await d.shopChecks.put({ weekStart, foodIds });
  });
}
export const clearShopChecks = (weekStart: DateKey, d: EatliftDB = db) => d.shopChecks.delete(weekStart);
