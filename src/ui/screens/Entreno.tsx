import { useLiveQuery } from 'dexie-react-hooks';
import { setSessionOverride, updateClimb } from '../../db/repos/days';
import { historyBefore, writeSet } from '../../db/repos/sets';
import { toInput } from '../../domain/format';
import { lastLog, lastText, progressionSuggestion, progressText, sessionProgress, setsForDay, targetText } from '../../domain/training';
import type { DateKey, DayLog, Exercise, Session, SetLog } from '../../domain/types';
import { CheckButton, Field, NumInput } from '../components/fields';
import { useRestTimer } from '../components/RestTimer';

export function Entreno(props: { date: DateKey; day: DayLog; session?: Session; sessions: Session[]; sets: Map<string, SetLog[]>; restSeconds: number }) {
  const { date, day, session } = props;
  return (
    <div>
      <div style={{ paddingTop: 6 }}>
        <div className="chips" role="group" aria-label="Tipo de sesión">
          {props.sessions.filter((s) => !s.archived || s.id === session?.id).map((s) => (
            <button key={s.id} className="chip" type="button" aria-pressed={s.id === session?.id} onClick={() => setSessionOverride(date, s.id)}>{s.name}</button>
          ))}
        </div>
      </div>
      {!session ? (
        <p className="note">No encuentro esta sesión. Elige una arriba.</p>
      ) : session.kind === 'rest' ? (
        <div className="rest">
          <h3>Día de descanso</h3>
          <p className="note">Camina 8–10 mil pasos y haz algo de movilidad de hombros y cadera. Anota los pasos en la pestaña Hoy.</p>
        </div>
      ) : session.kind === 'climb' ? (
        <Climb key={date} date={date} day={day} />
      ) : (
        <>
          <p className="prog">{session.subtitle} · {progressText(sessionProgress(session, props.sets))}</p>
          {session.exercises.filter((e) => !e.archived).map((ex) => (
            <ExerciseBlock key={date + ex.id} date={date} ex={ex} logs={props.sets.get(ex.id) ?? []} restSeconds={props.restSeconds} />
          ))}
        </>
      )}
    </div>
  );
}

function Climb({ date, day }: { date: DateKey; day: DayLog }) {
  const cl = day.climb ?? { done: false };
  return (
    <section className="sect">
      <h2>Sesión de escalada</h2>
      <div className="stack">
        <div className="fgrid">
          <Field id="cl-min" label="Duración (min)">
            <NumInput id="cl-min" value={cl.minutes} decimal={false} onCommit={(v) => updateClimb(date, { minutes: v ?? undefined })} />
          </Field>
          <Field id="cl-rpe" label="Esfuerzo (1–10)">
            <select id="cl-rpe" value={cl.rpe ?? ''} onChange={(e) => updateClimb(date, { rpe: e.target.value ? Number(e.target.value) : undefined })}>
              <option value="">—</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Field id="cl-note" label="Vías, grado y notas">
          <textarea id="cl-note" defaultValue={cl.notes ?? ''} onBlur={(e) => { if (e.target.value !== (cl.notes ?? '')) void updateClimb(date, { notes: e.target.value }); }} />
        </Field>
        <button className={'btn' + (cl.done ? '' : ' pri')} type="button" aria-pressed={cl.done} onClick={() => updateClimb(date, { done: !cl.done })}>
          {cl.done ? 'Marcada como hecha' : 'Marcar sesión como hecha'}
        </button>
      </div>
    </section>
  );
}

function ExerciseBlock({ date, ex, logs, restSeconds }: { date: DateKey; ex: Exercise; logs: SetLog[]; restSeconds: number }) {
  const timer = useRestTimer();
  const history = useLiveQuery(() => historyBefore(ex.id, date), [ex.id, date]);
  const last = history ? lastLog(history, date) : null;
  const sug = progressionSuggestion(ex, last);
  const sets = setsForDay(ex, logs);

  return (
    <section className="ex" aria-label={ex.name}>
      <h3>{ex.name}{ex.optional ? ' (opcional)' : ''}</h3>
      <p className="tg"><b>{targetText(ex)}</b>{ex.note ? '  ·  ' + ex.note : ''}</p>
      {last && <p className="last">{lastText(last)}</p>}
      {sug && <p style={{ margin: '6px 0 0' }}><span className="pill">{sug}</span></p>}
      <div className="sethead" aria-hidden="true"><span /><span>kg</span><span>reps</span><span /></div>
      <div className="sets">
        {sets.map((s, i) => {
          // Sugerencia en gris: lo de la última vez en esa serie o, si no, la serie anterior de hoy.
          const ls = last?.sets[i];
          const prev = i > 0 ? sets[i - 1] : undefined;
          const phKg = ls?.kg ?? prev?.kg ?? null;
          const phR = ls?.reps ?? prev?.reps ?? null;
          const n = i + 1;
          return (
            <div className="set" key={i}>
              <span className="n">{n}</span>
              <NumInput aria-label={`${ex.name}: peso serie ${n}`} value={s.kg} commitOn="input" placeholder={phKg != null ? toInput(phKg) : 'kg'} onCommit={(v) => writeSet(date, ex.id, i, { kg: v })} />
              <NumInput aria-label={`${ex.name}: repeticiones serie ${n}`} value={s.reps} decimal={false} commitOn="input" placeholder={phR != null ? String(phR) : String(ex.repMax)} onCommit={(v) => writeSet(date, ex.id, i, { reps: v == null ? null : Math.round(v) })} />
              <CheckButton pressed={s.done} label={`${ex.name}: serie ${n} hecha`} onClick={() => {
                const done = !s.done;
                const patch: Partial<SetLog> = { done };
                if (done) {
                  if (s.kg == null && phKg != null) patch.kg = phKg;
                  if (s.reps == null && phR != null) patch.reps = phR;
                  timer.start(restSeconds);
                }
                void writeSet(date, ex.id, i, patch);
              }} />
            </div>
          );
        })}
      </div>
      <div className="btnrow">
        <button className="btn sm" type="button" onClick={() => writeSet(date, ex.id, sets.length, {})}>Añadir serie</button>
      </div>
    </section>
  );
}
