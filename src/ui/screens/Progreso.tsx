import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useRef, useState } from 'react';
import { PHOTO_MAX_SIDE } from '../../data';
import type { Catalog } from '../../db/repos/catalog';
import { setBody } from '../../db/repos/days';
import { addPhoto, deletePhoto, listPhotos } from '../../db/repos/photos';
import { db } from '../../db/schema';
import { avgIn, lastWeeks, movingAvg, pace, paceMessage, series } from '../../domain/body';
import { dayNum, shortDate, todayKey } from '../../domain/dates';
import { fmt, fmtKg, parseNum } from '../../domain/format';
import { bestMarks, exerciseProgress } from '../../domain/training';
import type { Exercise, Photo, Pose } from '../../domain/types';
import { Field } from '../components/fields';
import { LineChart } from '../components/LineChart';
import { Sheet } from '../components/Sheet';
import { useToast } from '../components/Toast';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { shrinkImage } from '../image';

const RANGES: [number, string][] = [[4, '4 semanas'], [8, '8 semanas'], [12, '12 semanas'], [0, 'Todo']];
const POSES: Pose[] = ['Frente', 'Lado', 'Espalda'];

export function Progreso({ catalog }: { catalog: Catalog }) {
  const days = useLiveQuery(() => db.days.toArray(), []);
  const sets = useLiveQuery(() => db.sets.toArray(), []);
  const photos = useLiveQuery(() => listPhotos(), []);
  const [range, setRange] = useState(8);
  const exercises = useMemo(() => new Map<string, Exercise>(catalog.sessions.flatMap((s) => s.exercises.map((e) => [e.id, e] as const))), [catalog]);

  if (!days || !sets || !photos) return null;

  const W = series(days, 'weight');
  const C = series(days, 'waist');
  const Cl = series(days, 'waistLow');
  const N = series(days, 'neck');
  const St = series(days, 'steps');
  const P = pace(W);
  const pm = paceMessage(P);
  const lastSt = St[St.length - 1];
  const stepsAvg = lastSt ? avgIn(St, lastSt.n - 6, lastSt.n) : null;
  const lastC = C[C.length - 1];

  const Wr = lastWeeks(W, range);
  const shown = new Set(Wr.map((p) => p.n));
  const Cr = lastWeeks(C, range);
  const Clr = lastWeeks(Cl, range);
  const Nr = lastWeeks(N, range);

  return (
    <div>
      <section className="sect">
        <h2>Resumen</h2>
        <div className="tiles">
          <div className="tile"><div className="k">Peso medio, 7 días</div><div className="v num">{P ? fmt(P.cur, 1) : '—'}<small>kg</small></div></div>
          <div className="tile">
            <div className="k">Cambio semanal</div>
            {P?.d !== undefined && P.pct !== undefined ? (
              <div>
                <div className={'v num' + (P.pct <= -0.1 ? ' good' : '')}>{(P.d > 0 ? '+' : '') + fmt(P.d, 2)}<small>kg</small></div>
                <div className="k">{(P.pct > 0 ? '+' : '') + fmt(P.pct, 1)} % de tu peso</div>
              </div>
            ) : <div className="v num">—</div>}
          </div>
          <div className="tile"><div className="k">Cintura alta</div><div className="v num">{lastC ? fmt(lastC.v, 1) : '—'}<small>cm</small></div></div>
          <div className="tile"><div className="k">Pasos al día, 7 días</div><div className="v num">{stepsAvg !== null ? fmt(stepsAvg) : '—'}</div></div>
        </div>
        <p className={pm.warn ? 'warnbox' : 'note'} style={pm.warn ? undefined : { marginTop: 12 }}>{pm.msg}</p>
        <p className="note" style={{ marginTop: 10 }}>Si se altera el ciclo, llevas varios días agotada o la fuerza baja dos semanas seguidas, pausa el déficit.</p>
      </section>

      <section className="sect">
        <h2>Peso (kg)</h2>
        <div className="chips" role="group" aria-label="Periodo">
          {RANGES.map(([w, l]) => <button key={w} className="chip" type="button" aria-pressed={range === w} onClick={() => setRange(w)}>{l}</button>)}
        </div>
        {Wr.length ? (
          <>
            <LineChart label="Peso y media móvil de 7 días" dec={1} minPad={0.4} series={[
              { type: 'dots', pts: Wr.map((p) => [p.n, p.v]) },
              { type: 'line', cls: 'a', pts: movingAvg(W).filter(([n]) => shown.has(n)) },
            ]} />
            <p className="note">Puntos: cada pesada. Línea: media de 7 días, la que importa.</p>
          </>
        ) : <p className="note" style={{ marginTop: 10 }}>Todavía no hay pesos. Añade el primero abajo o en la pestaña Hoy.</p>}
      </section>

      <section className="sect">
        <h2>Cintura (cm)</h2>
        {Cr.length || Clr.length ? (
          <>
            <LineChart label="Cintura alta y baja en centímetros" dec={1} minPad={0.8} series={[
              { type: 'line', cls: 'a', pts: Cr.map((p) => [p.n, p.v]) },
              { type: 'line', cls: 'b', pts: Clr.map((p) => [p.n, p.v]) },
            ]} />
            <p className="note legend"><span><i className="a" />Cintura alta</span><span><i className="b" />Cintura baja</span></p>
          </>
        ) : <p className="note">Mide siempre en el mismo punto y a la misma hora. Cada dos o tres semanas basta.</p>}
      </section>

      <section className="sect">
        <h2>Cuello (cm)</h2>
        {Nr.length
          ? <LineChart label="Cuello en centímetros" dec={1} minPad={0.8} series={[{ type: 'line', cls: 'a', pts: Nr.map((p) => [p.n, p.v]) }]} />
          : <p className="note">Todavía no hay medidas de cuello.</p>}
      </section>

      <AddMeasures />

      <ExerciseSection sets={sets} exercises={exercises} />

      <Photos photos={photos} />
    </div>
  );
}

const MEASURES = [
  { field: 'weight', id: 'pg-kg', label: 'Peso (kg)' },
  { field: 'neck', id: 'pg-neck', label: 'Cuello (cm)' },
  { field: 'waist', id: 'pg-cm', label: 'Cintura alta (cm)' },
  { field: 'waistLow', id: 'pg-cmlow', label: 'Cintura baja (cm)' },
] as const;

function AddMeasures() {
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [vals, setVals] = useState<Partial<Record<(typeof MEASURES)[number]['field'], string>>>({});
  return (
    <section className="sect">
      <h2>Añadir medidas</h2>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const filled = MEASURES.map((m) => [m.field, parseNum(vals[m.field])] as const).filter(([, v]) => v !== null);
        if (!filled.length) { toast('Escribe al menos una medida.'); return; }
        const d = date || todayKey();
        for (const [field, v] of filled) await setBody(d, field, v);
        setVals({});
        toast('Guardado.');
      }}>
        <Field id="pg-date" label="Fecha"><input id="pg-date" type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="cols2" style={{ marginTop: 10 }}>
          {MEASURES.map((m) => (
            <Field key={m.id} id={m.id} label={m.label}>
              <input id={m.id} type="text" inputMode="decimal" value={vals[m.field] ?? ''} onChange={(e) => setVals({ ...vals, [m.field]: e.target.value })} />
            </Field>
          ))}
        </div>
        <div className="btnrow"><button className="btn pri" type="submit">Guardar</button></div>
      </form>
    </section>
  );
}

function ExerciseSection({ sets, exercises }: { sets: import('../../domain/types').SetLog[]; exercises: Map<string, Exercise> }) {
  const best = bestMarks(sets);
  const withData = [...new Set(sets.filter((s) => s.done).map((s) => s.exerciseId))].filter((id) => exercises.has(id));
  // Orden del catálogo (por sesión), no por fecha.
  const ordered = [...exercises.keys()].filter((id) => withData.includes(id));
  const [sel, setSel] = useState<string>('');
  const cur = ordered.includes(sel) ? sel : ordered[0] ?? '';
  const prog = cur ? exerciseProgress(sets.filter((s) => s.exerciseId === cur)) : null;
  const ex = exercises.get(cur);

  return (
    <>
      <section className="sect">
        <h2>Progresión por ejercicio</h2>
        {!ordered.length ? (
          <p className="note">Cuando registres series, aquí verás cómo evoluciona cada ejercicio.</p>
        ) : (
          <>
            <Field id="pg-ex" label="Ejercicio">
              <select id="pg-ex" value={cur} onChange={(e) => setSel(e.target.value)}>
                {ordered.map((id) => <option key={id} value={id}>{exercises.get(id)!.name}</option>)}
              </select>
            </Field>
            {prog && prog.points.length > 0 && ex && (
              <>
                <LineChart
                  label={`${ex.name}: ${prog.unit === 'kg' ? 'peso de la serie más pesada' : 'repeticiones máximas'} por sesión`}
                  dec={prog.unit === 'kg' ? 1 : 0}
                  minPad={prog.unit === 'kg' ? 2 : 1}
                  series={[{ type: 'dots', pts: prog.points.map((p) => [dayNum(p.date), p.v]) }, { type: 'line', cls: 'a', pts: prog.points.map((p) => [dayNum(p.date), p.v]) }]}
                />
                <p className="note">
                  {prog.unit === 'kg' ? 'Serie más pesada de cada sesión (kg).' : 'Repeticiones máximas de cada sesión.'}
                  {' '}{prog.points.length} {prog.points.length === 1 ? 'sesión' : 'sesiones'}.
                </p>
              </>
            )}
          </>
        )}
      </section>
      <section className="sect">
        <h2>Mejores marcas</h2>
        {ordered.filter((id) => best.has(id)).length ? (
          <div>
            {ordered.filter((id) => best.has(id)).map((id) => {
              const b = best.get(id)!;
              return <div className="rec" key={id}><span>{exercises.get(id)!.name}</span><b>{fmtKg(b.kg)} kg × {b.reps} · {shortDate(b.date)}</b></div>;
            })}
          </div>
        ) : <p className="note">Cuando registres series con peso, tus mejores marcas aparecerán aquí.</p>}
      </section>
    </>
  );
}

function Photos({ photos }: { photos: Photo[] }) {
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [pose, setPose] = useState<Pose>('Frente');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Photo | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(f: File) {
    setBusy(true);
    try {
      await addPhoto(date || todayKey(), pose, await shrinkImage(f, PHOTO_MAX_SIDE));
      toast('Foto guardada.');
    } catch (e) {
      toast(e instanceof DOMException && e.name === 'QuotaExceededError' ? 'No hay espacio para más fotos. Haz una copia y borra alguna.' : 'No se pudo leer esa imagen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sect">
      <h2>Fotos de progreso</h2>
      <div className="fgrid">
        <Field id="ph-date" label="Fecha"><input id="ph-date" type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field id="ph-pose" label="Posición">
          <select id="ph-pose" value={pose} onChange={(e) => setPose(e.target.value as Pose)}>{POSES.map((p) => <option key={p}>{p}</option>)}</select>
        </Field>
      </div>
      <div className="btnrow">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} />
        <button className="btn" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Guardando…' : 'Elegir foto'}</button>
      </div>
      <p className="note" style={{ marginTop: 8 }}>Las fotos se guardan solo en este dispositivo y se reducen de tamaño. Misma luz y misma pose cada vez.</p>
      {photos.length > 0 && (
        <div className="pgrid">
          {photos.map((p) => <Thumb key={p.id} p={p} onOpen={() => setOpen(p)} />)}
        </div>
      )}
      {open && <PhotoSheet p={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Thumb({ p, onOpen }: { p: Photo; onOpen: () => void }) {
  const url = useObjectUrl(p.blob);
  return (
    <button className="ph" type="button" aria-label={`Foto ${p.pose} ${shortDate(p.date)}`} onClick={onOpen}>
      {url && <img src={url} alt="" loading="lazy" />}
      <span>{p.pose} · {shortDate(p.date)}</span>
    </button>
  );
}

function PhotoSheet({ p, onClose }: { p: Photo; onClose: () => void }) {
  const url = useObjectUrl(p.blob);
  const [armed, setArmed] = useState(false);
  return (
    <Sheet title={`${p.pose} · ${shortDate(p.date)}`} onClose={onClose}>
      <div className="stack">
        {url && <img className="bigimg" src={url} alt={`Foto de progreso, ${p.pose}, ${shortDate(p.date)}`} />}
        <button className="btn bad" type="button" onClick={async () => {
          if (!armed) { setArmed(true); return; }
          await deletePhoto(p.id);
          onClose();
        }}>{armed ? 'Pulsa otra vez para borrar' : 'Borrar foto'}</button>
      </div>
    </Sheet>
  );
}
