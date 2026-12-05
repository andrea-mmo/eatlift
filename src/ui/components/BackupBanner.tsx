import { useLiveQuery } from 'dexie-react-hooks';
import { BACKUP_REMINDER_DAYS } from '../../data';
import { firstDataDate } from '../../db/repos/backup';
import { backupOverdue } from '../../domain/backup';
import { todayKey } from '../../domain/dates';
import type { DateKey } from '../../domain/types';

/** Franja visible en todas las pantallas cuando llevas demasiado sin copia. */
export function BackupBanner({ lastBackupAt, onOpen }: { lastBackupAt?: DateKey; onOpen: () => void }) {
  const first = useLiveQuery(() => firstDataDate(), []);
  const due = backupOverdue(lastBackupAt, first, todayKey(), BACKUP_REMINDER_DAYS);
  if (!due) return null;
  return (
    <button type="button" className="backup-banner" onClick={onOpen}>
      <span>{due.never ? `Llevas ${due.days} días de registros sin ninguna copia.` : `Llevas ${due.days} días sin copia de seguridad.`}</span>
      <b>Hacer copia</b>
    </button>
  );
}
