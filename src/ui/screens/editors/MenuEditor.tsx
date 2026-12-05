import { useState } from 'react';
import { deleteFood, restoreMenuDefaults, saveFood, saveMeal, setMealArchived } from '../../../db/repos/catalog';
import { setWeekMenu } from '../../../db/repos/settings';
import { foodUsage, mealUsage, validateFood, validateMeal } from '../../../domain/catalog';
import { parseNum, uid } from '../../../domain/format';
import { macroLine } from '../../../domain/nutrition';
import { CATEGORIES, DAY_NAMES, SLOTS, SLOT_NAME, type CategoryIndex, type Food, type Meal, type Slot, type WeekMenu } from '../../../domain/types';
import { Field } from '../../components/fields';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { useCatalog, useWeekMenu } from '../../hooks/useData';
import { ErrorBox, Group, NavRow, numText } from './common';

type View = { k: 'home' } | { k: 'week' } | { k: 'meal'; id: string | null; slot: Slot } | { k: 'foods' } | { k: 'food'; id: string | null };

export function MenuEditor({ onClose }: { onClose: () => void }) {
  const catalog = useCatalog();
  const week = useWeekMenu();
  const [view, setView] = useState<View>({ k: 'home' });
  if (!catalog || !week) return null;
  const meals = [...catalog.meals.values()];
  const foods = [...catalog.foods.values()].sort((a, b) => a.shopName.localeCompare(b.shopName, 'es'));
  const home = () => setView({ k: 'home' });

  switch (view.k) {
    case 'week':
      return <Sheet title="Plan semanal" onClose={onClose} onBack={home}><WeekForm week={week} meals={meals} /></Sheet>;
    case 'meal': {
      const m = view.id ? catalog.meals.get(view.id) : undefined;
      return (
        <Sheet title={m ? 'Editar comida' : 'Nueva comida'} onClose={onClose} onBack={home}>
          <MealForm key={view.id ?? 'new'} meal={m} slot={view.slot} foods={foods} week={week} onDone={home} />
        </Sheet>
      );
    }
    case 'foods':
      return (
        <Sheet title="Alimentos" onClose={onClose} onBack={home}>
          <p className="note">Lo que aparece en los ingredientes y en la lista de la compra.</p>
          <div className="btnrow" style={{ marginBottom: 8 }}><button className="btn sm" type="button" onClick={() => setView({ k: 'food', id: null })}>Nuevo alimento</button></div>
          {CATEGORIES.map((c, ci) => (
            <Group key={c} title={c}>
              {foods.filter((f) => f.category === ci).map((f) => (
                <NavRow key={f.id} title={f.shopName} sub={f.unit === 'g' ? 'en gramos' : 'por unidades'} onClick={() => setView({ k: 'food', id: f.id })} />
              ))}
            </Group>
          ))}
        </Sheet>
      );
    case 'food': {
      const f = view.id ? catalog.foods.get(view.id) : undefined;
      return (
        <Sheet title={f ? 'Editar alimento' : 'Nuevo alimento'} onClose={onClose} onBack={() => setView({ k: 'foods' })}>
          <FoodForm key={view.id ?? 'new'} food={f} meals={meals} onDone={() => setView({ k: 'foods' })} />
        </Sheet>
      );
    }
    default:
      return (
        <Sheet title="Editar menú" onClose={onClose}>
          <div className="stack">
            <div>
              <NavRow title="Plan semanal" sub="Qué comida toca cada día" onClick={() => setView({ k: 'week' })} />
              <NavRow title="Alimentos" sub={`${foods.length} alimentos · nombres y categorías de la compra`} onClick={() => setView({ k: 'foods' })} />
            </div>
            {SLOTS.map((slot) => (
              <Group key={slot} title={SLOT_NAME[slot]}>
                {meals.filter((m) => m.slot === slot && !m.archived).map((m) => (
                  <NavRow key={m.id} title={m.name} sub={macroLine(m.macros)} onClick={() => setView({ k: 'meal', id: m.id, slot })} />
                ))}
                <div className="btnrow"><button className="btn sm" type="button" onClick={() => setView({ k: 'meal', id: null, slot })}>Nueva comida de {SLOT_NAME[slot].toLowerCase()}</button></div>
              </Group>
            ))}
            {meals.some((m) => m.archived) && (
              <details>
                <summary>Comidas quitadas ({meals.filter((m) => m.archived).length})</summary>
                {meals.filter((m) => m.archived).map((m) => (
                  <NavRow key={m.id} archived title={m.name} sub={SLOT_NAME[m.slot]} onClick={() => setView({ k: 'meal', id: m.id, slot: m.slot })} />
                ))}
              </details>
            )}
            <RestoreMenu />
          </div>
        </Sheet>
      );
  }
}

function RestoreMenu() {
  const toast = useToast();
  const [armed, setArmed] = useState(false);
  return (
    <Group title="Valores originales">
      <p className="note">Vuelve a poner las comidas, los alimentos y el plan semanal del prototipo. Lo que hayas creado tú se conserva. Tus registros de días pasados no cambian.</p>
      <div className="btnrow">
        <button className="btn bad" type="button" onClick={async () => {
          if (!armed) { setArmed(true); return; }
          await restoreMenuDefaults();
          setArmed(false);
          toast('Menú original restaurado.');
        }}>{armed ? 'Pulsa otra vez para restaurar' : 'Restaurar menú original'}</button>
      </div>
    </Group>
  );
}

function WeekForm({ week, meals }: { week: WeekMenu; meals: Meal[] }) {
  async function set(day: number, slotIdx: number, id: string) {
    await setWeekMenu(week.map((d, i) => (i === day ? d.map((x, j) => (j === slotIdx ? id : x)) : d)));
  }
  return (
    <div>
      <p className="note">Los cambios se guardan al momento. Afectan a todos los días sin cambios propios, también a los pasados que no marcaste como hechos.</p>
      <div className="daygrid">
        {DAY_NAMES.map((dn, i) => (
          <div key={dn} style={{ display: 'contents' }}>
            <h3>{dn}</h3>
            {SLOTS.map((slot, j) => {
              const cur = week[i]?.[j] ?? '';
              const opts = meals.filter((m) => m.slot === slot && (!m.archived || m.id === cur));
              const id = `w-${i}-${j}`;
              return (
                <Field key={slot} id={id} label={SLOT_NAME[slot]}>
                  <select id={id} value={cur} onChange={(e) => set(i, j, e.target.value)}>
                    {opts.map((m) => <option key={m.id} value={m.id}>{m.name}{m.archived ? ' (quitada)' : ''}</option>)}
                  </select>
                </Field>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

interface IngDraft { foodId: string; qty: string }

function MealForm({ meal, slot: initialSlot, foods, week, onDone }: { meal?: Meal; slot: Slot; foods: Food[]; week: WeekMenu; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(meal?.name ?? '');
  const [slot, setSlot] = useState<Slot>(meal?.slot ?? initialSlot);
  const [ings, setIngs] = useState<IngDraft[]>(meal?.ingredients.map((i) => ({ foodId: i.foodId, qty: numText(i.qty) })) ?? []);
  const [mac, setMac] = useState({ kcal: numText(meal?.macros.kcal), p: numText(meal?.macros.p), c: numText(meal?.macros.c), f: numText(meal?.macros.f) });
  const [err, setErr] = useState<string | null>(null);
  const usage = meal ? mealUsage(meal.id, week) : [];
  const unitOf = (id: string) => foods.find((f) => f.id === id)?.unit;

  async function save() {
    const m: Meal = {
      id: meal?.id ?? uid(),
      slot,
      name: name.trim(),
      ingredients: ings.map((i) => ({ foodId: i.foodId, qty: parseNum(i.qty) ?? NaN })),
      macros: { kcal: parseNum(mac.kcal) ?? NaN, p: parseNum(mac.p) ?? NaN, c: parseNum(mac.c) ?? NaN, f: parseNum(mac.f) ?? NaN },
      ...(meal?.archived ? { archived: true } : {}),
    };
    let e = validateMeal(m);
    if (!e && meal && slot !== meal.slot && usage.length) e = `Está en el plan semanal (${usage.join(', ')}). Cámbiala allí antes de moverla a ${SLOT_NAME[slot].toLowerCase()}.`;
    setErr(e);
    if (e) return;
    await saveMeal(m);
    toast(meal ? 'Comida guardada.' : 'Comida creada.');
    onDone();
  }

  async function archive(v: boolean) {
    if (v && usage.length) { setErr(`No se puede quitar: está en el plan semanal (${usage.join(', ')}). Cámbiala allí primero.`); return; }
    await setMealArchived(meal!.id, v);
    toast(v ? 'Comida quitada del menú.' : 'Comida recuperada.');
    onDone();
  }

  const macro = (k: keyof typeof mac, label: string) => (
    <Field id={'me-' + k} label={label}>
      <input id={'me-' + k} type="text" inputMode="decimal" value={mac[k]} onChange={(e) => setMac({ ...mac, [k]: e.target.value })} />
    </Field>
  );

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <Field id="me-name" label="Nombre"><input id="me-name" type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field id="me-slot" label="Momento del día">
        <select id="me-slot" value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
          {SLOTS.map((s) => <option key={s} value={s}>{SLOT_NAME[s]}</option>)}
        </select>
      </Field>

      <Group title="Ingredientes">
        <div className="stack" style={{ marginTop: 0 }}>
          {ings.map((ing, i) => (
            <div className="ingrow" key={i}>
              <Field id={`me-f${i}`} label={`Alimento ${i + 1}`}>
                <select id={`me-f${i}`} value={ing.foodId} onChange={(e) => setIngs(ings.map((x, j) => (j === i ? { ...x, foodId: e.target.value } : x)))}>
                  <option value="">Elige…</option>
                  {foods.map((f) => <option key={f.id} value={f.id}>{f.shopName}</option>)}
                </select>
              </Field>
              <Field id={`me-q${i}`} label={unitOf(ing.foodId) === 'ud' ? 'Unidades' : 'Gramos'}>
                <input id={`me-q${i}`} type="text" inputMode="decimal" value={ing.qty} onChange={(e) => setIngs(ings.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
              </Field>
              <button className="iconbtn" type="button" aria-label={`Quitar ingrediente ${i + 1}`} onClick={() => setIngs(ings.filter((_, j) => j !== i))}><Icon name="x" /></button>
            </div>
          ))}
        </div>
        <div className="btnrow"><button className="btn sm" type="button" onClick={() => setIngs([...ings, { foodId: '', qty: '' }])}>Añadir ingrediente</button></div>
        <p className="note" style={{ marginTop: 6 }}>Los ingredientes sirven para la lista de la compra. ¿Falta un alimento? Créalo en «Alimentos».</p>
      </Group>

      <Group title="Kcal y macros (estimación)">
        <div className="fgrid">{macro('kcal', 'Kcal')}{macro('p', 'Proteína (g)')}{macro('c', 'Carbos (g)')}{macro('f', 'Grasa (g)')}</div>
        <p className="note" style={{ marginTop: 6 }}>No se calculan solos: escríbelos tú. Si cambias los ingredientes, revisa también estos números.</p>
      </Group>

      <ErrorBox msg={err} />
      <button className="btn pri" type="submit">Guardar</button>
      {meal && (meal.archived
        ? <button className="btn" type="button" onClick={() => archive(false)}>Recuperar en el menú</button>
        : <button className="btn bad" type="button" onClick={() => archive(true)}>Quitar del menú</button>)}
      {meal && !meal.archived && <p className="note">Quitar la oculta de las opciones, pero los días en que ya la comiste no cambian.</p>}
    </form>
  );
}

function FoodForm({ food, meals, onDone }: { food?: Food; meals: Meal[]; onDone: () => void }) {
  const toast = useToast();
  const [d, setD] = useState<Food>(food ?? { id: '', shopName: '', category: 3, unit: 'g' });
  const [err, setErr] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const used = food ? foodUsage(food.id, meals) : [];
  const set = <K extends keyof Food>(k: K, v: Food[K]) => setD({ ...d, [k]: v });
  const txt = (k: 'shopName' | 'menuName' | 'singular' | 'plural' | 'shopUnit', label: string, ph?: string) => (
    <Field id={'fo-' + k} label={label}><input id={'fo-' + k} type="text" maxLength={60} placeholder={ph} value={d[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></Field>
  );

  async function save() {
    const clean = (s?: string) => s?.trim() || undefined;
    const f: Food = {
      id: food?.id ?? uid(), shopName: d.shopName.trim(), category: d.category, unit: d.unit,
      ...(d.unit === 'g' ? { menuName: clean(d.menuName) } : { singular: clean(d.singular), plural: clean(d.plural), shopUnit: clean(d.shopUnit) }),
    };
    for (const k of Object.keys(f) as (keyof Food)[]) if (f[k] === undefined) delete f[k];
    const e = validateFood(f);
    setErr(e);
    if (e) return;
    await saveFood(f);
    toast(food ? 'Alimento guardado.' : 'Alimento creado.');
    onDone();
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {txt('shopName', 'Nombre en la lista de la compra', 'Kiwi')}
      <Field id="fo-cat" label="Categoría">
        <select id="fo-cat" value={d.category} onChange={(e) => set('category', Number(e.target.value) as CategoryIndex)}>
          {CATEGORIES.map((c, i) => <option key={c} value={i}>{c}</option>)}
        </select>
      </Field>
      <Field id="fo-unit" label="Se cuenta en">
        <select id="fo-unit" value={d.unit} disabled={used.length > 0} onChange={(e) => set('unit', e.target.value as Food['unit'])}>
          <option value="g">Gramos</option>
          <option value="ud">Unidades</option>
        </select>
      </Field>
      {used.length > 0 && <p className="note">La unidad no se puede cambiar mientras se use en comidas: sus cantidades dejarían de tener sentido.</p>}
      {d.unit === 'g' ? (
        txt('menuName', 'Nombre en los ingredientes (opcional)', 'kiwi')
      ) : (
        <div className="fgrid">
          {txt('singular', 'Nombre para 1', 'kiwi')}
          {txt('plural', 'Nombre para varios', 'kiwis')}
          {txt('shopUnit', 'Unidad en la compra (opcional)', 'ud')}
        </div>
      )}
      <ErrorBox msg={err} />
      <button className="btn pri" type="submit">Guardar</button>
      {food && (used.length ? (
        <p className="note">Se usa en: {used.join(', ')}. Para borrarlo, quítalo antes de esas comidas.</p>
      ) : (
        <button className="btn bad" type="button" onClick={async () => {
          if (!armed) { setArmed(true); return; }
          await deleteFood(food.id);
          toast('Alimento borrado.');
          onDone();
        }}>{armed ? 'Pulsa otra vez para borrar' : 'Borrar alimento'}</button>
      ))}
    </form>
  );
}
