import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Hoja inferior modal. Se cierra con Escape, con la X o tocando fuera, y devuelve el foco al cerrar.
 * onBack muestra una flecha para volver a la vista anterior dentro de la misma hoja.
 */
export function Sheet({ title, onClose, onBack, children }: { title: string; onClose: () => void; onBack?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Al abrir: Escape cierra; al cerrar: el foco vuelve a donde estaba.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, []);

  // Al abrir o cambiar de vista: arriba del todo y foco en el primer campo (o en el título).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.scrollTop = 0;
    const first = root.querySelector<HTMLElement>('.sheet-head ~ * :is(input, select, textarea)');
    (first ?? root.querySelector<HTMLElement>('.sheet-head h2'))?.focus();
  }, [title]);

  return (
    <div className="scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          {onBack && <button className="iconbtn" type="button" aria-label="Volver" onClick={onBack}><Icon name="prev" /></button>}
          <h2 tabIndex={-1} style={{ flex: 1 }}>{title}</h2>
          <button className="iconbtn" type="button" aria-label="Cerrar" onClick={onClose}><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
