import { useEffect, useRef, useState } from 'react';
import { addDays, longDate, todayKey } from '../domain/dates';
import { sessionFor } from '../domain/schedule';
import type { DateKey } from '../domain/types';
import { BackupBanner } from './components/BackupBanner';
import { Icon, type IconName } from './components/Icon';
import { UpdatePrompt } from './components/UpdatePrompt';
import { useLiveQuery } from 'dexie-react-hooks';
import { setsOfDay } from '../db/repos/sets';
import { useCatalog, useDay, useSettings, useWeekMenu } from './hooks/useData';
import { Entreno } from './screens/Entreno';
import { Hoy } from './screens/Hoy';
import { Compra } from './screens/Compra';
import { Progreso } from './screens/Progreso';
import { MenuEditor } from './screens/editors/MenuEditor';
import { RoutineEditor } from './screens/editors/RoutineEditor';
import { Settings } from './screens/Settings';

type Tab = 'hoy' | 'entreno' | 'progreso' | 'compra';
const TABS: [Tab, string][] = [['hoy', 'Hoy'], ['entreno', 'Entreno'], ['progreso', 'Progreso'], ['compra', 'Compra']];

export function App() {
  const [tab, setTab] = useState<Tab>('hoy');
  /** null = hoy (sigue a la fecha real si la app queda abierta pasada la medianoche). */
  const [sel, setSel] = useState<DateKey | null>(null);
  const [sheet, setSheet] = useState<null | 'settings' | 'menu' | 'routines'>(null);
  const [, tick] = useState(0);
  const viewRef = useRef<HTMLElement>(null);

  // Al volver a la app, repinta por si ha cambiado el día.
  useEffect(() => {
    const on = () => { if (document.visibilityState === 'visible') tick((n) => n + 1); };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const settings = useSettings();
  const catalog = useCatalog();
  const date = sel ?? todayKey();
  const day = useDay(date);
  const week = useWeekMenu();
  const sets = useLiveQuery(() => setsOfDay(date), [date]);

  // Tema: 'auto' sigue al sistema; claro u oscuro lo fuerzan.
  useEffect(() => {
    const t = settings?.theme;
    if (!t || t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }, [settings?.theme]);

  if (!settings || !catalog || !day || !week || !sets) return <div className="app" aria-busy="true" />;

  const session = sessionFor(date, day, settings, catalog.sessions);
  const dated = tab === 'hoy' || tab === 'entreno';
  const move = (n: number) => { const k = addDays(date, n); setSel(k === todayKey() ? null : k); };
  const go = (t: Tab) => { setTab(t); viewRef.current?.scrollTo(0, 0); };

  return (
    <div className="app">
      <header className="top">
        {dated ? (
          <>
            <div className="ttl">
              <h1>{sel ? longDate(date) : 'Hoy'}</h1>
              <p className="sub">{(sel ? '' : longDate(date) + ' · ') + (session?.name ?? '')}</p>
            </div>
            <button className="iconbtn" type="button" aria-label="Día anterior" onClick={() => move(-1)}><Icon name="prev" /></button>
            <button className="iconbtn" type="button" aria-label="Día siguiente" onClick={() => move(1)}><Icon name="next" /></button>
          </>
        ) : (
          <div className="ttl">
            <h1>{tab === 'progreso' ? 'Progreso' : 'Lista de la compra'}</h1>
            <p className="sub">{tab === 'progreso' ? 'Peso, cintura, fotos y marcas' : 'Para el menú de la semana'}</p>
          </div>
        )}
        <button className="iconbtn" type="button" aria-label="Ajustes" onClick={() => setSheet('settings')}><Icon name="gear" /></button>
      </header>

      <UpdatePrompt />
      <BackupBanner lastBackupAt={settings.lastBackupAt} onOpen={() => setSheet('settings')} />

      <main id="view" ref={viewRef} tabIndex={-1}>
        {tab === 'hoy' && <Hoy date={date} day={day} week={week} settings={settings} catalog={catalog} session={session} sets={sets} onOpenTraining={() => go('entreno')} />}
        {tab === 'entreno' && <Entreno date={date} day={day} session={session} sessions={catalog.sessions} sets={sets} restSeconds={settings.restSeconds} />}
        {tab === 'progreso' && <Progreso catalog={catalog} />}
        {tab === 'compra' && <Compra catalog={catalog} week={week} />}
      </main>

      <nav className="tabs" aria-label="Secciones">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon name={id as IconName} />{label}
          </button>
        ))}
      </nav>

      {sheet === 'settings' && <Settings settings={settings} sessions={catalog.sessions} onClose={() => setSheet(null)} onOpenEditor={setSheet} />}
      {sheet === 'menu' && <MenuEditor onClose={() => setSheet(null)} />}
      {sheet === 'routines' && <RoutineEditor onClose={() => setSheet(null)} />}
    </div>
  );
}
