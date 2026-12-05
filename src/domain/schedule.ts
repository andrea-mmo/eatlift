import { dow } from './dates';
import type { DateKey, DayLog, Session, Settings } from './types';

/** Id de la sesión de un día: el cambio de ese día o, si no, la semana de entreno. */
export function sessionIdFor(date: DateKey, day: DayLog | undefined, settings: Settings): string {
  return day?.sessionId ?? settings.schedule[dow(date)] ?? 'descanso';
}

export function sessionFor(date: DateKey, day: DayLog | undefined, settings: Settings, sessions: Session[]): Session | undefined {
  const id = sessionIdFor(date, day, settings);
  return sessions.find((s) => s.id === id);
}
