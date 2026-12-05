import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

interface Api {
  start: (seconds: number) => void;
}
const Ctx = createContext<Api>({ start: () => {} });
export const useRestTimer = () => useContext(Ctx);

const KEY = 'eatlift.restEndAt';

/** «1:05» */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Temporizador de descanso. Se basa en la hora de fin, así que sigue bien aunque
 * la pantalla se bloquee. Al terminar suena un aviso corto si la app está abierta.
 */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [endAt, setEndAt] = useState<number | null>(() => {
    const v = Number(localStorage.getItem(KEY));
    return v > Date.now() ? v : null;
  });
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const beeps = useRef<OscillatorNode[]>([]);

  const cancelBeeps = () => { beeps.current.forEach((o) => { try { o.stop(); } catch { /* ya parado */ } }); beeps.current = []; };

  const schedule = useCallback((end: number) => {
    cancelBeeps();
    const ctx = audio.current;
    if (!ctx) return;
    const at = ctx.currentTime + Math.max(0, (end - Date.now()) / 1000);
    // Tres pitidos cortos.
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, at + i * 0.3);
      g.gain.exponentialRampToValueAtTime(0.25, at + i * 0.3 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + i * 0.3 + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(at + i * 0.3);
      o.stop(at + i * 0.3 + 0.2);
      beeps.current.push(o);
    }
  }, []);

  const set = useCallback((end: number | null) => {
    setEndAt(end);
    setFinished(false);
    if (end) localStorage.setItem(KEY, String(end));
    else localStorage.removeItem(KEY);
    if (end) schedule(end); else cancelBeeps();
  }, [schedule]);

  const start = useCallback((seconds: number) => {
    // El audio solo se puede activar desde un toque: se crea aquí.
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    } catch { /* sin audio */ }
    set(Date.now() + seconds * 1000);
  }, [set]);

  useEffect(() => {
    if (!endAt) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endAt) {
        setFinished(true);
        navigator.vibrate?.(300);
        window.clearInterval(id);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [endAt]);

  // El aviso de «terminado» se queda unos segundos y desaparece.
  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(() => set(null), 6000);
    return () => window.clearTimeout(id);
  }, [finished, set]);

  const left = endAt ? (endAt - now) / 1000 : 0;

  return (
    <Ctx.Provider value={{ start }}>
      {children}
      {endAt && (
        <div className={'restbar' + (finished ? ' done' : '')} role="group" aria-label="Temporizador de descanso">
          <span className="restbar-t" aria-hidden={!finished}>
            <small>Descanso</small>
            <span className="num">{finished ? 'Terminado' : mmss(left)}</span>
          </span>
          {!finished && (
            <>
              <button className="btn sm" type="button" aria-label="Quitar 15 segundos" onClick={() => set(Math.max(Date.now() + 1000, endAt - 15000))}>−15 s</button>
              <button className="btn sm" type="button" aria-label="Añadir 15 segundos" onClick={() => set(endAt + 15000)}>+15 s</button>
            </>
          )}
          <button className="btn sm" type="button" onClick={() => set(null)}>{finished ? 'Cerrar' : 'Saltar'}</button>
          <span className="visually-hidden" role="status">{finished ? 'Descanso terminado' : ''}</span>
        </div>
      )}
    </Ctx.Provider>
  );
}
