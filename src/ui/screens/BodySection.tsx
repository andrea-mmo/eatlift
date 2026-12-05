import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { setBody } from '../../db/repos/days';
import { updateSettings } from '../../db/repos/settings';
import { db } from '../../db/schema';
import { goalProgress, lastUpTo, series, type BodyField } from '../../domain/body';
import { shortDate } from '../../domain/dates';
import { fmt } from '../../domain/format';
import type { DateKey, DayLog } from '../../domain/types';
import { NumInput } from '../components/fields';
import { useToast } from '../components/Toast';

/** Peso y objetivo, medidas y actividad del día. */
export function BodySection({ date, day, goalWeight }: { date: DateKey; day: DayLog; goalWeight?: number }) {
  const toast = useToast();
  const days = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const weights = series(days, 'weight');
  const goal = goalProgress(weights, goalWeight);
  // La fecha del último peso solo se repite si no se ve ya en el campo de arriba.
  const shownDate = day.weight != null ? date : lastUpTo(weights, date)?.date;
  // Al rechazar un valor, vuelve a pintar el campo con el objetivo guardado.
  const [goalKey, setGoalKey] = useState(0);

  function setGoal(v: number | null) {
    if (v !== null && (v < 30 || v > 250)) { toast('Revisa el peso objetivo (en kg).'); setGoalKey((k) => k + 1); return; }
    void updateSettings({ goalWeight: v ?? undefined });
  }

  /** Campo de un valor del día, con el último anotado como referencia. */
  const field = (name: BodyField, id: string, label: string, whole = false) => {
    const last = day[name] == null ? lastUpTo(series(days, name), date) : undefined;
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <NumInput id={id} value={day[name]} decimal={!whole} placeholder="—"
          onCommit={(v) => setBody(date, name, v == null || !whole ? v : Math.round(v))} />
        {last && <small className="hint">Último: {fmt(last.v, !whole && last.v % 1 ? 1 : 0)} · {shortDate(last.date).slice(4)}</small>}
      </div>
    );
  };

  return (
    <>
      <section className="sect">
        <h2>Peso</h2>
        <div className="cols2">
          {field('weight', 'b-kg', 'Peso del día (kg)')}
          <div className="field">
            <label htmlFor="b-goal">Peso objetivo (kg)</label>
            <NumInput key={goalKey} id="b-goal" value={goalWeight} placeholder="—" onCommit={setGoal} />
          </div>
        </div>
        {goal ? (
          <div className="goal">
            <div className="rowbetween">
              <span>{goal.reached ? <b>Has llegado a tu objetivo.</b> : <>Te faltan <b className="num">{fmt(goal.left, 1)}</b> kg</>}</span>
              {goal.date !== shownDate && <small>Último: {fmt(goal.current, 1)} kg · {shortDate(goal.date).slice(4)}</small>}
            </div>
            <div className="bar" role="img" aria-label={`${Math.round(goal.done * 100)} % del camino hasta tu objetivo`}>
              <i style={{ width: goal.done * 100 + '%' }} />
            </div>
            <div className="rowbetween ends"><small>Inicio {fmt(goal.start, 1)} kg</small><small>Objetivo {fmt(goalWeight!, 1)} kg</small></div>
            {goal.reached && <p className="note">Plantéate dejar el déficit y pasar a mantenimiento.</p>}
          </div>
        ) : (
          <p className="note" style={{ marginTop: 10 }}>
            {goalWeight ? 'Anota tu peso para ver cuánto te falta.' : 'Escribe un peso objetivo para ver cuánto te falta.'}
          </p>
        )}
      </section>

      <section className="sect">
        <h2>Medidas (cm)</h2>
        <div className="cols3">
          {field('neck', 'b-neck', 'Cuello')}
          {field('waist', 'b-cm', 'Cintura alta')}
          {field('waistLow', 'b-cmlow', 'Cintura baja')}
        </div>
        <p className="note" style={{ marginTop: 10 }}>Cintura alta: la parte más estrecha. Cintura baja: a la altura del ombligo. Mide siempre igual; cada dos o tres semanas basta.</p>
      </section>

      <section className="sect">
        <h2>Actividad</h2>
        <div className="cols2">
          {field('steps', 'b-st', 'Pasos', true)}
          {field('activeKcal', 'b-kcal', 'Calorías activas', true)}
        </div>
        <p className="note" style={{ marginTop: 10 }}>Las calorías activas son solo informativas: no se suman a tu objetivo de comida.</p>
      </section>
    </>
  );
}
