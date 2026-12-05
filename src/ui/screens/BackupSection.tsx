import { useRef, useState } from 'react';
import { applyBackup, BackupError, buildBackup, describePending, markBackupDone, readBackup, resetAll, type Pending } from '../../db/repos/backup';
import { shortDate } from '../../domain/dates';
import type { DateKey } from '../../domain/types';
import { useToast } from '../components/Toast';
import { saveFile } from '../files';

/** Copia de seguridad, restauración y borrado, dentro de Ajustes. */
export function BackupSection({ lastBackupAt, onReplaced }: { lastBackupAt?: DateKey; onReplaced: () => void }) {
  const toast = useToast();
  // El archivo se prepara primero y se guarda con un segundo toque: iPhone solo deja compartir justo tras tocar.
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function prepare(withPhotos: boolean) {
    setBusy(true);
    try { setReady(await buildBackup(withPhotos)); }
    catch { toast('No se pudo preparar la copia.'); }
    finally { setBusy(false); }
  }

  async function save() {
    if (!ready) return;
    if ((await saveFile(ready.blob, ready.name)) === 'cancelled') return;
    await markBackupDone();
    setReady(null);
    toast('Copia guardada.');
  }

  async function read(input: Blob | string) {
    setError(null);
    setPending(null);
    setBusy(true);
    try { setPending(await readBackup(input)); }
    catch (e) { setError(e instanceof BackupError ? e.message : 'No se pudo leer la copia.'); }
    finally { setBusy(false); }
  }

  async function apply() {
    if (!pending) return;
    setBusy(true);
    try {
      await applyBackup(pending);
      toast('Copia restaurada.');
      onReplaced();
    } catch {
      setError('No se pudo restaurar. Tus datos no han cambiado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div>
        <div className="lbl">Copia de seguridad</div>
        <p className="note">{lastBackupAt ? `Última copia: ${shortDate(lastBackupAt)}.` : 'Todavía no has guardado ninguna copia.'}</p>
        <p className="note">Tus datos viven solo en este dispositivo. Guarda la copia fuera de la app (Archivos o iCloud Drive).</p>
        {ready ? (
          <div className="btnrow">
            <button className="btn pri" type="button" onClick={save}>Guardar {ready.name}</button>
            <button className="btn" type="button" onClick={() => setReady(null)}>Cancelar</button>
          </div>
        ) : (
          <div className="btnrow">
            <button className="btn" type="button" disabled={busy} onClick={() => prepare(true)}>Copia con fotos (ZIP)</button>
            <button className="btn" type="button" disabled={busy} onClick={() => prepare(false)}>Solo datos (JSON)</button>
          </div>
        )}
      </div>

      <div>
        <div className="lbl">Restaurar</div>
        <p className="note">Acepta copias de Eatlift (ZIP o JSON) y el texto de «Ver y copiar texto» del prototipo.</p>
        <div className="btnrow">
          <input ref={fileRef} type="file" accept=".zip,.json,application/zip,application/json,text/plain" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ''; }} />
          <button className="btn" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>Elegir archivo</button>
        </div>
        <div className="field" style={{ marginTop: 10 }}>
          <label htmlFor="bk-in">O pega aquí el texto de una copia</label>
          <textarea id="bk-in" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="btnrow"><button className="btn" type="button" disabled={busy || !text.trim()} onClick={() => read(text)}>Leer texto</button></div>
        {error && <p className="err" role="alert" style={{ marginTop: 10 }}>{error}</p>}
        {pending && (
          <div role="alert">
            <p className="warnbox">{describePending(pending)}</p>
            <div className="btnrow">
              <button className="btn bad" type="button" disabled={busy} onClick={apply}>Sí, restaurar</button>
              <button className="btn" type="button" onClick={() => setPending(null)}>Cancelar</button>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="lbl">Zona delicada</div>
        <p className="note">Borra registros, fotos, menú y rutinas personalizados, y vuelve a los valores iniciales. No se puede deshacer.</p>
        <div className="btnrow">
          <button className="btn bad" type="button" onClick={async () => {
            if (!armed) { setArmed(true); return; }
            await resetAll();
            localStorage.removeItem('eatlift.restEndAt');
            toast('Datos borrados.');
            onReplaced();
          }}>{armed ? 'Pulsa otra vez: se borra todo' : 'Borrar todos los datos'}</button>
          {armed && <button className="btn" type="button" onClick={() => setArmed(false)}>Cancelar</button>}
        </div>
      </div>
    </>
  );
}
