import { addDays } from './dates';
import { fmt } from './format';
import { resolveMeal } from './nutrition';
import { CATEGORIES, SLOTS, type DateKey, type DayLog, type Food, type Meal, type WeekMenu } from './types';

export interface ShopItem {
  foodId: string;
  name: string;
  qty: number;
  text: string;
}
export interface ShopGroup {
  name: string;
  items: ShopItem[];
}

/** Cantidad para la compra: gramos redondeados a 5 (kg desde 1000) o unidades hacia arriba. */
export function shopQtyText(food: Food, v: number): string {
  if (food.unit === 'g') return v >= 1000 ? `${fmt(v / 1000, 1)} kg` : `${Math.round(v / 5) * 5} g`;
  return `${Math.ceil(v - 1e-9)} ${food.shopUnit ?? 'ud'}`;
}

/**
 * Lista de la semana que empieza en `monday`: suma los ingredientes de las comidas
 * de los 7 días respetando los cambios hechos. Las comidas escritas a mano no cuentan.
 */
export function shoppingList(monday: DateKey, days: Map<DateKey, DayLog>, week: WeekMenu, meals: Map<string, Meal>, foods: Map<string, Food>): ShopGroup[] {
  const tot = new Map<string, number>();
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    for (const slot of SLOTS) {
      const m = resolveMeal(date, slot, days.get(date), week, meals);
      if (m.custom) continue;
      for (const ing of m.ingredients) tot.set(ing.foodId, (tot.get(ing.foodId) ?? 0) + ing.qty);
    }
  }
  return CATEGORIES.map((name, ci) => ({
    name,
    items: [...tot.entries()]
      .map(([foodId, qty]) => ({ food: foods.get(foodId), foodId, qty }))
      .filter((x): x is { food: Food; foodId: string; qty: number } => !!x.food && x.food.category === ci)
      .sort((a, b) => a.food.shopName.localeCompare(b.food.shopName, 'es'))
      .map(({ food, foodId, qty }) => ({ foodId, name: food.shopName, qty, text: shopQtyText(food, qty) })),
  })).filter((g) => g.items.length > 0);
}

/** Texto para copiar y pegar en notas o mensajes. */
export function shoppingText(groups: ShopGroup[]): string {
  return groups.map((g) => g.name + '\n' + g.items.map((it) => `- ${it.name}: ${it.text}`).join('\n')).join('\n\n');
}
