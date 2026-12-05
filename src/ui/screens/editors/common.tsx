import type { ReactNode } from 'react';
import { Icon } from '../../components/Icon';

/** Fila que lleva a otra vista del editor. */
export function NavRow({ title, sub, onClick, archived }: { title: string; sub?: string; onClick: () => void; archived?: boolean }) {
  return (
    <button type="button" className={'navrow' + (archived ? ' archived' : '')} onClick={onClick}>
      <span className="grow"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      <Icon name="next" />
    </button>
  );
}

export function ErrorBox({ msg }: { msg: string | null }) {
  return msg ? <p className="err" role="alert">{msg}</p> : null;
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="lbl">{title}</div>
      {children}
    </div>
  );
}

/** Texto de un número para un campo editable. */
export const numText = (n: number | undefined) => (n == null || Number.isNaN(n) ? '' : String(n).replace('.', ','));
