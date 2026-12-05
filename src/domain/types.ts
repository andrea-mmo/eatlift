/** Fecha local en formato 'YYYY-MM-DD'. */
export type DateKey = string;

export const SLOTS = ['desayuno', 'comida', 'merienda', 'cena'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_NAME: Record<Slot, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  merienda: 'Merienda',
  cena: 'Cena',
};

/** Categorías de la lista de la compra, en este orden. */
export const CATEGORIES = ['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Despensa'] as const;
export type CategoryIndex = 0 | 1 | 2 | 3;

export const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
export const DAY_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'] as const;

export interface Macros {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

/** Algo con nombre y macros: comida propia, extra o copia guardada. */
export interface NamedMacros extends Macros {
  name: string;
}

export interface Food {
  id: string;
  /** Nombre en la lista de la compra. */
  shopName: string;
  category: CategoryIndex;
  unit: 'g' | 'ud';
  /** Nombre en el menú cuando la unidad es 'g'. */
  menuName?: string;
  /** Nombres en el menú cuando la unidad es 'ud' (1 y varios). */
  singular?: string;
  plural?: string;
  /** Unidad en la lista de la compra si no es 'ud' (p. ej. 'rebanadas'). */
  shopUnit?: string;
}

export interface Ingredient {
  foodId: string;
  qty: number;
}

export interface Meal {
  id: string;
  slot: Slot;
  name: string;
  ingredients: Ingredient[];
  macros: Macros;
  archived?: boolean;
}

/** 7 días (lunes a domingo) × 4 comidas, con ids de Meal. */
export type WeekMenu = string[][];

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  repMin: number;
  repMax: number;
  /** Salto de peso al progresar (kg). 0 = sin carga: subir repeticiones o lastre. */
  step: number;
  note?: string;
  optional?: boolean;
  archived?: boolean;
}

export type SessionKind = 'gym' | 'climb' | 'rest';

export interface Session {
  id: string;
  name: string;
  subtitle: string;
  kind: SessionKind;
  order: number;
  exercises: Exercise[];
  archived?: boolean;
}

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  targets: Macros;
  /** Id de sesión para cada día, lunes a domingo. */
  schedule: string[];
  theme: Theme;
  restSeconds: number;
  lastBackupAt?: DateKey;
  /** Peso deseado en kg. Sin valor por defecto. */
  goalWeight?: number;
}

export interface MealEntry {
  /** Comida del menú elegida para ese hueco (si no, la del plan semanal). */
  mealId?: string;
  /** Comida escrita a mano. */
  custom?: NamedMacros;
  done: boolean;
  /** Copia de la comida al marcarla como hecha: editar el menú no cambia el pasado. */
  snapshot?: NamedMacros;
}

export interface ClimbLog {
  minutes?: number;
  rpe?: number;
  notes?: string;
  done: boolean;
}

export interface DayLog {
  date: DateKey;
  /** Cambio del tipo de sesión solo para este día. */
  sessionId?: string;
  meals?: Partial<Record<Slot, MealEntry>>;
  extras?: NamedMacros[];
  weight?: number;
  neck?: number;
  /** Cintura alta. Se llama `waist` porque es la medida única que había antes. */
  waist?: number;
  waistLow?: number;
  steps?: number;
  /** Calorías activas (las del reloj). Solo informativas: no cambian el objetivo. */
  activeKcal?: number;
  climb?: ClimbLog;
}

export interface SetLog {
  id: string;
  date: DateKey;
  exerciseId: string;
  index: number;
  kg: number | null;
  reps: number | null;
  done: boolean;
}

export type Pose = 'Frente' | 'Lado' | 'Espalda';

export interface Photo {
  id: string;
  date: DateKey;
  pose: Pose;
  blob: Blob;
  w: number;
  h: number;
}

export interface ShopChecks {
  weekStart: DateKey;
  foodIds: string[];
}
