import { useState } from 'react';
import { parseNum } from '../../domain/format';
import { macroLine, type ResolvedMeal } from '../../domain/nutrition';
import { SLOT_NAME, type Meal, type NamedMacros } from '../../domain/types';
import { Field } from '../components/fields';
import { Sheet } from '../components/Sheet';

export function ChooseMealSheet(props: { current: ResolvedMeal; meals: Meal[]; onPick: (id: string) => void; onCustom: () => void; onClose: () => void }) {
  const { current } = props;
  const options = props.meals.filter((m) => m.slot === current.slot && !m.archived);
  return (
    <Sheet title={'Cambiar ' + SLOT_NAME[current.slot].toLowerCase()} onClose={props.onClose}>
      <div>
        {options.map((m) => (
          <button key={m.id} className="opt" type="button" aria-pressed={!current.custom && current.mealId === m.id} onClick={() => props.onPick(m.id)}>
            <b>{m.name}</b>
            <small>{macroLine(m.macros)}</small>
          </button>
        ))}
        <button className="opt" type="button" onClick={props.onCustom}>
          <b>Otra comida (escribir valores)</b>
          <small>Para cuando comes algo que no está en el menú.</small>
        </button>
      </div>
    </Sheet>
  );
}

/** Formulario de nombre + macros, para comida propia y extras. */
export function MacroFormSheet(props: { title: string; okText: string; onOk: (x: NamedMacros) => void; onClose: () => void }) {
  const [v, setV] = useState({ name: '', kcal: '', p: '', c: '', f: '' });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const num = (k: 'kcal' | 'p' | 'c' | 'f', label: string, decimal = true) => (
    <Field id={'m-' + k} label={label}>
      <input id={'m-' + k} type="text" inputMode={decimal ? 'decimal' : 'numeric'} value={v[k]} onChange={set(k)} />
    </Field>
  );
  return (
    <Sheet title={props.title} onClose={props.onClose}>
      <form className="stack" onSubmit={(e) => {
        e.preventDefault();
        props.onOk({ name: v.name.trim() || 'Sin nombre', kcal: parseNum(v.kcal) ?? 0, p: parseNum(v.p) ?? 0, c: parseNum(v.c) ?? 0, f: parseNum(v.f) ?? 0 });
      }}>
        <Field id="m-name" label="Nombre"><input id="m-name" type="text" maxLength={60} value={v.name} onChange={set('name')} /></Field>
        <div className="fgrid">
          {num('kcal', 'Kcal', false)}
          {num('p', 'Proteína (g)')}
          {num('c', 'Carbos (g)')}
          {num('f', 'Grasa (g)')}
        </div>
        <button className="btn pri" type="submit">{props.okText}</button>
      </form>
    </Sheet>
  );
}
