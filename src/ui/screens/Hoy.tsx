import { useState } from 'react';
import type { Catalog } from '../../db/repos/catalog';
import { addExtra, chooseMeal, removeExtra, setBody, setCustomMeal, toggleMealDone } from '../../db/repos/days';
import { fmt } from '../../domain/format';
import { dayTotals, ingredientText, macroLine, resolveDay, type ResolvedMeal } from '../../domain/nutrition';
import { sessionProgress, progressText } from '../../domain/training';
import { SLOT_NAME, type DateKey, type DayLog, type Session, type Settings, type SetLog, type WeekMenu } from '../../domain/types';
import { CheckButton, Field, NumInput } from '../components/fields';
import { Icon } from '../components/Icon';
import { ChooseMealSheet, MacroFormSheet } from './MealSheets';

function Bar({ v, t, cls = '' }: { v: number; t: number; cls?: string }) {
  const pc = t > 0 ? Math.min(100, (v / t) * 100) : 0;
  return (
    <div className={`bar ${cls}${v > t * 1.05 ? ' over' : ''}`} role="img" aria-label={`${Math.round(pc)} % del objetivo`}>
      <i style={{ width: pc + '%' }} />
    </div>
  );
}
function MacroCol({ label, v, t, cls }: { label: string; v: number; t: number; cls?: string }) {
  return (
    <div className="mac">
      <div className="t"><span>{label}</span><span>de {fmt(t)} g</span></div>
      <div className="v num">{fmt(v)} g</div>
      <Bar v={v} t={t} cls={cls} />
    </div>
  );
}

type Sheet = { kind: 'choose'; meal: ResolvedMeal } | { kind: 'custom'; meal: ResolvedMeal } | { kind: 'extra' } | null;

export function Hoy(props: {
  date: DateKey; day: DayLog; week: WeekMenu; settings: Settings; catalog: Catalog;
  session?: Session; sets: Map<string, SetLog[]>; onOpenTraining: () => void;
}) {
  const { date, day, settings, catalog } = props;
  const [sheet, setSheet] = useState<Sheet>(null);
  const meals = resolveDay(date, day, props.week, catalog.meals);
  const { consumed: c, planned } = dayTotals(meals, day.extras);
  const T = settings.targets;
  const rem = T.kcal - c.kcal;
  const pr = props.session ? sessionProgress(props.session, props.sets, day.climb) : null;

  return (
    <div>
      <section className="hero" aria-label="Resumen del día">
        <div><span className="big num">{fmt(c.kcal)}</span><span className="of">de {fmt(T.kcal)} kcal</span></div>
        <div className="rem">
          {rem >= 0 ? `Te quedan ${fmt(rem)} kcal y ${fmt(Math.max(0, T.p - c.p))} g de proteína.` : `Te has pasado ${fmt(-rem)} kcal.`}
        </div>
        <div className="mgrid">
          <MacroCol label="Proteína" v={c.p} t={T.p} />
          <MacroCol label="Carbos" v={c.c} t={T.c} cls="c2" />
          <MacroCol label="Grasa" v={c.f} t={T.f} cls="c3" />
        </div>
        <p className="plan">Plan completo del día: {fmt(planned.kcal)} kcal · {fmt(planned.p)} g de proteína.</p>
      </section>

      <section className="sect">
        <h2>Comidas del día</h2>
        {meals.map((m) => (
          <div className="meal" key={m.slot}>
            <CheckButton pressed={m.done} label={(m.done ? 'Desmarcar ' : 'Marcar ') + SLOT_NAME[m.slot].toLowerCase()} onClick={() => toggleMealDone(date, m)} />
            <div>
              <div className="slot">{SLOT_NAME[m.slot]}</div>
              <h3>{m.name}</h3>
              {m.ingredients.length > 0 && <p className="ing">{ingredientText(m.ingredients, catalog.foods)}</p>}
              <p className="mm num">{macroLine(m.macros)}</p>
              <button className="link" type="button" onClick={() => setSheet({ kind: 'choose', meal: m })}>Cambiar</button>
            </div>
          </div>
        ))}
        {(day.extras ?? []).map((x, i) => (
          <div className="extra" key={i}>
            <span>{x.name} · {fmt(x.kcal)} kcal · {fmt(x.p)} g prot</span>
            <button className="iconbtn" type="button" aria-label={'Quitar ' + x.name} onClick={() => removeExtra(date, i)}><Icon name="x" /></button>
          </div>
        ))}
        <div className="btnrow"><button className="btn sm" type="button" onClick={() => setSheet({ kind: 'extra' })}>Añadir algo más</button></div>
      </section>

      {props.session && (
        <section className="sect">
          <h2>Entreno de hoy</h2>
          <div className="rowbetween">
            <div>
              <div className="num" style={{ fontSize: 26, fontWeight: 700 }}>{props.session.name}</div>
              <p className="note">{pr && pr.total ? progressText(pr) : props.session.subtitle}</p>
            </div>
            <button className="btn pri" type="button" onClick={props.onOpenTraining}>Abrir</button>
          </div>
        </section>
      )}

      <section className="sect" key={date}>
        <h2>Cuerpo</h2>
        <div className="fgrid">
          <Field id="b-kg" label="Peso (kg)"><NumInput id="b-kg" value={day.weight} placeholder="58,0" onCommit={(v) => setBody(date, 'weight', v)} /></Field>
          <Field id="b-cm" label="Cintura (cm)"><NumInput id="b-cm" value={day.waist} placeholder="70" onCommit={(v) => setBody(date, 'waist', v)} /></Field>
          <Field id="b-st" label="Pasos"><NumInput id="b-st" value={day.steps} decimal={false} placeholder="9000" onCommit={(v) => setBody(date, 'steps', v == null ? null : Math.round(v))} /></Field>
        </div>
        <p className="note" style={{ marginTop: 10 }}>Lo que guardas aquí alimenta las gráficas de Progreso.</p>
      </section>

      {sheet?.kind === 'choose' && (
        <ChooseMealSheet
          current={sheet.meal}
          meals={[...catalog.meals.values()]}
          onPick={(id) => { void chooseMeal(date, sheet.meal.slot, id); setSheet(null); }}
          onCustom={() => setSheet({ kind: 'custom', meal: sheet.meal })}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === 'custom' && (
        <MacroFormSheet title="Otra comida" okText="Guardar y marcar como hecha" onClose={() => setSheet(null)}
          onOk={(x) => { void setCustomMeal(date, sheet.meal.slot, x); setSheet(null); }} />
      )}
      {sheet?.kind === 'extra' && (
        <MacroFormSheet title="Añadir algo más" okText="Añadir al día" onClose={() => setSheet(null)}
          onOk={(x) => { void addExtra(date, x); setSheet(null); }} />
      )}
    </div>
  );
}
