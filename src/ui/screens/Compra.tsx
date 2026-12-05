import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import type { Catalog } from '../../db/repos/catalog';
import { clearShopChecks, toggleShopItem } from '../../db/repos/shop';
import { db } from '../../db/schema';
import { addDays, mondayOf, shortDate, todayKey } from '../../domain/dates';
import { shoppingList, shoppingText } from '../../domain/shopping';
import type { WeekMenu } from '../../domain/types';
import { CheckButton } from '../components/fields';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';

export function Compra({ catalog, week }: { catalog: Catalog; week: WeekMenu }) {
  const toast = useToast();
  const [mon, setMon] = useState(() => mondayOf(todayKey()));
  const end = addDays(mon, 6);
  const days = useLiveQuery(() => db.days.where('date').between(mon, end, true, true).toArray(), [mon, end]);
  const checks = useLiveQuery(async () => (await db.shopChecks.get(mon))?.foodIds ?? [], [mon]);
  if (!days || !checks) return null;

  const groups = shoppingList(mon, new Map(days.map((d) => [d.date, d])), week, catalog.meals, catalog.foods);
  const checked = new Set(checks);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const pending = groups.reduce((n, g) => n + g.items.filter((i) => !checked.has(i.foodId)).length, 0);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shoppingText(groups));
      toast('Lista copiada.');
    } catch {
      toast('No se pudo copiar.');
    }
  }

  return (
    <div>
      <section className="sect">
        <h2>Semana</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button className="iconbtn" type="button" aria-label="Semana anterior" onClick={() => setMon(addDays(mon, -7))}><Icon name="prev" /></button>
          <div style={{ flex: 1, textAlign: 'center', fontWeight: 700 }} aria-live="polite">{shortDate(mon)} al {shortDate(end)}</div>
          <button className="iconbtn" type="button" aria-label="Semana siguiente" onClick={() => setMon(addDays(mon, 7))}><Icon name="next" /></button>
        </div>
        <p className="note">Cantidades para cubrir el menú de la semana, con los cambios que hayas hecho en Hoy. Pesos en crudo.</p>
      </section>
      <section className="sect">
        <p className="note">{pending === 0 && total > 0 ? 'Todo comprado.' : `Te faltan ${pending} de ${total}.`}</p>
        <div className="shop">
          {groups.map((g) => (
            <div key={g.name}>
              <h3>{g.name}</h3>
              {g.items.map((it) => {
                const on = checked.has(it.foodId);
                return (
                  <div className={'si' + (on ? ' done' : '')} key={it.foodId}>
                    <CheckButton pressed={on} label={(on ? 'Desmarcar ' : 'Marcar ') + it.name} onClick={() => toggleShopItem(mon, it.foodId)} />
                    <span className="nm">{it.name}</span>
                    <span className="q">{it.text}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="btnrow">
          <button className="btn sm" type="button" onClick={copy}>Copiar lista</button>
          <button className="btn sm" type="button" onClick={() => clearShopChecks(mon)}>Desmarcar todo</button>
        </div>
      </section>
    </div>
  );
}
