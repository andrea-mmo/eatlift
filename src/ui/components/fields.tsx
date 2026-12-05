import { useEffect, useRef, useState, type ReactNode } from 'react';
import { parseNum, toInput } from '../../domain/format';
import { Icon } from './Icon';

/** Botón redondo de «hecho». */
export function CheckButton({ pressed, label, onClick, className }: { pressed: boolean; label: string; onClick: () => void; className?: string }) {
  return (
    <button className={'chk' + (className ? ' ' + className : '')} type="button" aria-pressed={pressed} aria-label={label} onClick={onClick}>
      <Icon name="check" />
    </button>
  );
}

/**
 * Campo numérico que acepta coma o punto. Guarda su propio texto mientras escribes
 * y se actualiza desde la base de datos cuando no tiene el foco.
 * commitOn: 'input' guarda en cada tecla; 'blur' al salir del campo.
 */
export function NumInput(props: {
  id?: string;
  value: number | null | undefined;
  onCommit: (n: number | null) => void;
  decimal?: boolean;
  commitOn?: 'input' | 'blur';
  placeholder?: string;
  'aria-label'?: string;
}) {
  const { value, onCommit, decimal = true, commitOn = 'blur' } = props;
  const [text, setText] = useState(toInput(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(toInput(value));
  }, [value]);
  return (
    <input
      id={props.id}
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      aria-label={props['aria-label']}
      placeholder={props.placeholder}
      value={text}
      onFocus={() => { focused.current = true; }}
      onChange={(e) => { setText(e.target.value); if (commitOn === 'input') onCommit(parseNum(e.target.value)); }}
      onBlur={() => {
        focused.current = false;
        const n = parseNum(text);
        if (commitOn === 'blur' && n !== (value ?? null)) onCommit(n);
        setText(toInput(n));
      }}
    />
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
