import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

const Ctx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const t = useRef<number>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m); setOn(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOn(false), 2600);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className={'toast' + (on ? ' on' : '')} role="status" aria-live="polite">{msg}</div>
    </Ctx.Provider>
  );
}
