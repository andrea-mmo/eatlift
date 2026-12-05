import { useState } from 'react';
import { nextSessionOrder, restoreRoutineDefaults, saveSession, setSessionArchived } from '../../../db/repos/catalog';
import { move, sessionUsage, validateExercise } from '../../../domain/catalog';
import { parseNum, uid } from '../../../domain/format';
import { targetText } from '../../../domain/training';
import type { Exercise, Session, SessionKind } from '../../../domain/types';
import { Field } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { useCatalog, useSettings } from '../../hooks/useData';
import { ErrorBox, Group, NavRow, numText } from './common';

const KIND: Record<SessionKind, string> = { gym: 'Gimnasio (ejercicios y series)', climb: 'Escalada (duración, esfuerzo y notas)', rest: 'Descanso' };

type View = { k: 'home' } | { k: 'session'; id: string | null } | { k: 'exercise'; sessionId: string; id: string | null };

export function RoutineEditor({ onClose }: { onClose: () => void }) {
  const catalog = useCatalog();
  const settings = useSettings();
  const [view, setView] = useState<View>({ k: 'home' });
  if (!catalog || !settings) return null;
  const sessions = catalog.sessions;
  const home = () => setView({ k: 'home' });

  if (view.k === 'session') {
    const s = view.id ? sessions.find((x) => x.id === view.id) : undefined;
    return (
      <Sheet title={s ? s.name : 'Nueva sesión'} onClose={onClose} onBack={home}>
        <SessionForm key={view.id ?? 'new'} session={s} schedule={settings.schedule}
          onSaved={(id) => setView({ k: 'session', id })} onDone={home}
          onEditExercise={(sessionId, id) => setView({ k: 'exercise', sessionId, id })} />
      </Sheet>
    );
  }
  if (view.k === 'exercise') {
    const s = sessions.find((x) => x.id === view.sessionId)!;
    const ex = view.id ? s.exercises.find((e) => e.id === view.id) : undefined;
    const back = () => setView({ k: 'session', id: s.id });
    return (
      <Sheet title={ex ? 'Editar ejercicio' : 'Nuevo ejercicio'} onClose={onClose} onBack={back}>
        <ExerciseForm key={view.id ?? 'new'} session={s} exercise={ex} onDone={back} />
      </Sheet>
    );
  }
  const active = sessions.filter((s) => !s.archived);
  const archived = sessions.filter((s) => s.archived);
  return (
    <Sheet title="Editar rutinas" onClose={onClose}>
      <div className="stack">
        <div>
          {active.map((s) => (
            <NavRow key={s.id} title={s.name}
              sub={s.kind === 'gym' ? `${s.exercises.filter((e) => !e.archived).length} ejercicios · ${s.subtitle}` : s.subtitle}
              onClick={() => setView({ k: 'session', id: s.id })} />
          ))}
        </div>
        <div className="btnrow" style={{ marginTop: 0 }}><button className="btn sm" type="button" onClick={() => setView({ k: 'session', id: null })}>Nueva sesión</button></div>
        <p className="note">Qué sesión toca cada día se elige en Ajustes, en «Semana de entreno».</p>
        {archived.length > 0 && (
          <details>
            <summary>Sesiones quitadas ({archived.length})</summary>
            {archived.map((s) => <NavRow key={s.id} archived title={s.name} sub={s.subtitle} onClick={() => setView({ k: 'session', id: s.id })} />)}
          </details>
        )}
        <RestoreRoutines />
      </div>
    </Sheet>
  );
}

function RestoreRoutines() {
  const toast = useToast();
  const [armed, setArmed] = useState(false);
  return (
    <Group title="Valores originales">
      <p className="note">Vuelve a poner las sesiones y ejercicios del prototipo, tal como eran. Si añadiste ejercicios a esas sesiones, se pierden; las sesiones nuevas que creaste se conservan. Tu historial de series no cambia.</p>
      <div className="btnrow">
        <button className="btn bad" type="button" onClick={async () => {
          if (!armed) { setArmed(true); return; }
          await restoreRoutineDefaults();
          setArmed(false);
          toast('Rutinas originales restauradas.');
        }}>{armed ? 'Pulsa otra vez para restaurar' : 'Restaurar rutinas originales'}</button>
      </div>
    </Group>
  );
}

function SessionForm(props: { session?: Session; schedule: string[]; onSaved: (id: string) => void; onDone: () => void; onEditExercise: (sessionId: string, id: string | null) => void }) {
  const { session } = props;
  const toast = useToast();
  const [name, setName] = useState(session?.name ?? '');
  const [subtitle, setSubtitle] = useState(session?.subtitle ?? '');
  const [kind, setKind] = useState<SessionKind>(session?.kind ?? 'gym');
  const [err, setErr] = useState<string | null>(null);
  const usage = session ? sessionUsage(session.id, props.schedule) : [];
  const dirty = !session || name !== session.name || subtitle !== session.subtitle || kind !== session.kind;

  async function save(): Promise<Session | null> {
    if (!name.trim()) { setErr('Ponle un nombre.'); return null; }
    const s: Session = session
      ? { ...session, name: name.trim(), subtitle: subtitle.trim(), kind }
      : { id: uid(), name: name.trim(), subtitle: subtitle.trim(), kind, order: await nextSessionOrder(), exercises: [] };
    setErr(null);
    await saveSession(s);
    return s;
  }

  const exs = session?.exercises ?? [];
  const activeIdx = exs.map((e, i) => [e, i] as const).filter(([e]) => !e.archived);

  return (
    <div className="stack">
      <form className="stack" onSubmit={async (e) => {
        e.preventDefault();
        const s = await save();
        if (!s) return;
        toast(session ? 'Sesión guardada.' : 'Sesión creada.');
        if (!session) props.onSaved(s.id);
      }}>
        <Field id="se-name" label="Nombre"><input id="se-name" type="text" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field id="se-sub" label="Descripción"><input id="se-sub" type="text" maxLength={60} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></Field>
        <Field id="se-kind" label="Tipo">
          <select id="se-kind" value={kind} onChange={(e) => setKind(e.target.value as SessionKind)}>
            {(Object.keys(KIND) as SessionKind[]).map((k) => <option key={k} value={k}>{KIND[k]}</option>)}
          </select>
        </Field>
        <ErrorBox msg={err} />
        {dirty && <button className="btn pri" type="submit">{session ? 'Guardar cambios' : 'Crear sesión'}</button>}
      </form>

      {session && kind === 'gym' && (
        <Group title="Ejercicios">
          {activeIdx.map(([ex, i], pos) => (
            <div className="exrow" key={ex.id}>
              <NavRow title={ex.name + (ex.optional ? ' (opcional)' : '')} sub={`${targetText(ex)} · +${numText(ex.step)} kg`} onClick={() => props.onEditExercise(session.id, ex.id)} />
              <button className="iconbtn" type="button" aria-label={`Subir ${ex.name}`} disabled={pos === 0}
                onClick={() => saveSession({ ...session, exercises: move(exs, i, activeIdx[pos - 1]![1] - i) })}>↑</button>
              <button className="iconbtn" type="button" aria-label={`Bajar ${ex.name}`} disabled={pos === activeIdx.length - 1}
                onClick={() => saveSession({ ...session, exercises: move(exs, i, activeIdx[pos + 1]![1] - i) })}>↓</button>
            </div>
          ))}
          <div className="btnrow"><button className="btn sm" type="button" onClick={() => props.onEditExercise(session.id, null)}>Añadir ejercicio</button></div>
          {exs.some((e) => e.archived) && (
            <details>
              <summary>Ejercicios quitados ({exs.filter((e) => e.archived).length})</summary>
              {exs.filter((e) => e.archived).map((ex) => <NavRow key={ex.id} archived title={ex.name} sub={targetText(ex)} onClick={() => props.onEditExercise(session.id, ex.id)} />)}
            </details>
          )}
        </Group>
      )}

      {session && (session.archived ? (
        <button className="btn" type="button" onClick={async () => { await setSessionArchived(session.id, false); toast('Sesión recuperada.'); props.onDone(); }}>Recuperar sesión</button>
      ) : usage.length ? (
        <p className="note">Esta sesión está en tu semana de entreno ({usage.join(', ')}). Para quitarla, cámbiala antes en Ajustes.</p>
      ) : (
        <button className="btn bad" type="button" onClick={async () => { await setSessionArchived(session.id, true); toast('Sesión quitada.'); props.onDone(); }}>Quitar sesión</button>
      ))}
    </div>
  );
}

function ExerciseForm({ session, exercise, onDone }: { session: Session; exercise?: Exercise; onDone: () => void }) {
  const toast = useToast();
  const [v, setV] = useState({
    name: exercise?.name ?? '',
    sets: numText(exercise?.sets ?? 3),
    repMin: numText(exercise?.repMin ?? 8),
    repMax: numText(exercise?.repMax ?? 12),
    step: numText(exercise?.step ?? 2.5),
    note: exercise?.note ?? '',
    optional: !!exercise?.optional,
  });
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save() {
    const ex: Exercise = {
      id: exercise?.id ?? uid(),
      name: v.name.trim(),
      sets: parseNum(v.sets) ?? NaN,
      repMin: parseNum(v.repMin) ?? NaN,
      repMax: parseNum(v.repMax) ?? NaN,
      step: parseNum(v.step) ?? NaN,
      ...(v.note.trim() ? { note: v.note.trim() } : {}),
      ...(v.optional ? { optional: true } : {}),
      ...(exercise?.archived ? { archived: true } : {}),
    };
    const e = validateExercise(ex);
    setErr(e);
    if (e) return;
    const exercises = exercise ? session.exercises.map((x) => (x.id === ex.id ? ex : x)) : [...session.exercises, ex];
    await saveSession({ ...session, exercises });
    toast(exercise ? 'Ejercicio guardado.' : 'Ejercicio añadido.');
    onDone();
  }

  async function archive(a: boolean) {
    await saveSession({ ...session, exercises: session.exercises.map((x) => (x.id === exercise!.id ? { ...x, archived: a || undefined } : x)) });
    toast(a ? 'Ejercicio quitado.' : 'Ejercicio recuperado.');
    onDone();
  }

  const num = (k: 'sets' | 'repMin' | 'repMax' | 'step', label: string, decimal = false) => (
    <Field id={'ex-' + k} label={label}><input id={'ex-' + k} type="text" inputMode={decimal ? 'decimal' : 'numeric'} value={v[k]} onChange={set(k)} /></Field>
  );

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <Field id="ex-name" label="Nombre"><input id="ex-name" type="text" maxLength={60} value={v.name} onChange={set('name')} /></Field>
      <div className="fgrid">
        {num('sets', 'Series')}
        {num('repMin', 'Reps mínimas')}
        {num('repMax', 'Reps máximas')}
        {num('step', 'Salto de peso (kg)', true)}
      </div>
      <p className="note">Si completas todas las series en las reps máximas, la app sugiere subir el salto de peso. Con salto 0 sugiere más repeticiones o lastre.</p>
      <Field id="ex-note" label="Nota (opcional)"><input id="ex-note" type="text" maxLength={80} value={v.note} onChange={set('note')} /></Field>
      <label className="chk-row" htmlFor="ex-opt"><input id="ex-opt" type="checkbox" checked={v.optional} onChange={set('optional')} /> Opcional (no cuenta en las series del día)</label>
      <ErrorBox msg={err} />
      <button className="btn pri" type="submit">Guardar</button>
      {exercise && (exercise.archived
        ? <button className="btn" type="button" onClick={() => archive(false)}>Recuperar ejercicio</button>
        : <button className="btn bad" type="button" onClick={() => archive(true)}>Quitar de la sesión</button>)}
      {exercise && !exercise.archived && <p className="note">Quitarlo no borra tu historial: sus marcas siguen en Progreso.</p>}
    </form>
  );
}
