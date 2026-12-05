import type { Settings } from '../domain/types';

export const DEFAULT_SETTINGS: Settings = {
  targets: { kcal: 1700, p: 120, c: 180, f: 55 },
  // lunes pecho, martes espalda, miércoles escalada, jueves descanso, viernes glúteos, sábado escalada, domingo descanso
  schedule: ['pecho', 'espalda', 'escalada', 'descanso', 'gluteos', 'escalada', 'descanso'],
  theme: 'auto',
  restSeconds: 120,
};

/** Días sin copia de seguridad a partir de los cuales se muestra el aviso. */
export const BACKUP_REMINDER_DAYS = 14;

/** Lado mayor de las fotos de progreso, en píxeles. */
export const PHOTO_MAX_SIDE = 1080;
