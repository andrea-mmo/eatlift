import { useState } from 'react';
import { updateSettings } from '../../db/repos/settings';
import { parseNum } from '../../domain/format';
import { DAY_NAMES, type Session, type Settings as S, type Theme } from '../../domain/types';
import { Sheet } from '../components/Sheet';
import { useToast } from '../components/Toast';
import { BackupSection } from './BackupSection';

export function Settings({ settings, sessions, onClose, onOpenEditor }: { settings: S; sessions: Session[]; onClose: () => void; onOpenEditor: (e: 'menu' | 'routines') => void }) {
  const toast = useToast();
  const t = settings.targets;
  const [kcal, setKcal] = useState(String(t.kcal));
  const [p, setP] = useState(String(t.p));
  const [c, setC] = useState(String(t.c));
  const [f, setF] = useState(String(t.f));
  const [sched, setSched] = useState(settings.schedule);
  const [theme, setTheme] = useState<Theme>(settings.theme);
  const [rest, setRest] = useState(String(settings.restSeconds));

  async function save() {
    const vals = [kcal, p, c, f].map(parseNum);
    if (vals.some((v) => !v || v <= 0)) { toast('Revisa los objetivos: deben ser números mayores que 0.'); return; }
    const [k, pp, cc, ff] = vals as number[];
    const restSeconds = parseNum(rest);
    if (!restSeconds || restSeconds < 10 || restSeconds > 900) { toast('El descanso debe estar entre 10 y 900 segundos.'); return; }
    await updateSettings({ targets: { kcal: k!, p: pp!, c: cc!, f: ff! }, schedule: sched, theme, restSeconds: Math.round(restSeconds) });
    toast('Ajustes guardados.');
    onClose();
  }

  const num = (id: string, label: string, v: string, set: (s: string) => void) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" inputMode="numeric" value={v} onChange={(e) => set(e.target.value)} />
    </div>
  );

  return (
    <Sheet title="Ajustes" onClose={onClose}>
      <div className="stack">
        <div>
          <div className="lbl">Objetivos diarios</div>
          <div className="fgrid">
            {num('s-k', 'Kcal', kcal, setKcal)}
            {num('s-p', 'Proteína (g)', p, setP)}
            {num('s-c', 'Carbos (g)', c, setC)}
            {num('s-f', 'Grasa (g)', f, setF)}
          </div>
        </div>
        <div>
          <div className="lbl">Semana de entreno</div>
          <div className="fgrid">
            {DAY_NAMES.map((dn, i) => (
              <div className="field" key={dn}>
                <label htmlFor={'s-d' + i}>{dn}</label>
                <select id={'s-d' + i} value={sched[i]} onChange={(e) => setSched(sched.map((x, j) => (j === i ? e.target.value : x)))}>
                  {sessions.filter((s) => !s.archived || s.id === sched[i]).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="lbl">Descanso entre series</div>
          {num('s-rest', 'Segundos', rest, setRest)}
          <p className="note" style={{ marginTop: 6 }}>Empieza solo al marcar una serie como hecha.</p>
        </div>
        <div>
          <div className="lbl">Tema</div>
          <div className="field">
            <label htmlFor="s-theme">Apariencia</label>
            <select id="s-theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              <option value="auto">Automático (como el sistema)</option>
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
            </select>
          </div>
        </div>
        <button className="btn pri" type="button" onClick={save}>Guardar ajustes</button>
        <div>
          <div className="lbl">Menú y rutinas</div>
          <p className="note">Comidas, ingredientes, plan semanal, sesiones y ejercicios. Guarda antes los ajustes de arriba si los has cambiado.</p>
          <div className="btnrow">
            <button className="btn" type="button" onClick={() => onOpenEditor('menu')}>Editar menú</button>
            <button className="btn" type="button" onClick={() => onOpenEditor('routines')}>Editar rutinas</button>
          </div>
        </div>
        <BackupSection lastBackupAt={settings.lastBackupAt} onReplaced={onClose} />
      </div>
    </Sheet>
  );
}
