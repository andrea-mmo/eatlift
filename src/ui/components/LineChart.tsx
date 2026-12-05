import { dayNumLabel } from '../../domain/dates';
import { fmt } from '../../domain/format';

export interface ChartSeries {
  type: 'dots' | 'line';
  /** Clase de color para líneas: 'a' (principal) o 'b' (secundario). */
  cls?: 'a' | 'b';
  /** [x = dayNum, y] */
  pts: [number, number][];
}

/** Gráfica de líneas en SVG sin dependencias (portada del prototipo). Marca y etiqueta el último valor. */
export function LineChart({ label, series, dec = 1, minPad = 0.4 }: { label: string; series: ChartSeries[]; dec?: number; minPad?: number }) {
  const W = 360, H = 190, L = 36, R = 14, T = 14, B = 26;
  const all = series.flatMap((s) => s.pts);
  if (!all.length) return null;
  let x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  if (x1 === x0) { x0 -= 3; x1 += 3; }
  let y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
  const pd = Math.max((y1 - y0) * 0.25, minPad);
  y0 -= pd; y1 += pd;
  const sx = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [0, 1, 2, 3];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      {ticks.map((i) => {
        const yv = y0 + ((y1 - y0) * i) / 3, yy = sy(yv);
        return (
          <g key={'y' + i}>
            <line x1={L} x2={W - R} y1={yy} y2={yy} className="grid" />
            <text x={L - 6} y={yy + 3} textAnchor="end">{fmt(yv, dec)}</text>
          </g>
        );
      })}
      {ticks.map((i) => {
        const xv = Math.round(x0 + ((x1 - x0) * i) / 3);
        return <text key={'x' + i} x={sx(xv)} y={H - 8} textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}>{dayNumLabel(xv)}</text>;
      })}
      {series.map((s, si) => {
        if (s.type === 'dots') return s.pts.map((p, i) => <circle key={`d${si}-${i}`} cx={sx(p[0])} cy={sy(p[1])} r={3.2} className="dot" />);
        const lp = s.pts[s.pts.length - 1];
        if (!lp) return null;
        const lx = sx(lp[0]);
        return (
          <g key={'s' + si}>
            {s.pts.length > 1 && <polyline points={s.pts.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')} className={'ln ' + s.cls} />}
            <circle cx={lx} cy={sy(lp[1])} r={5} className={'end ' + s.cls} />
            <text x={Math.min(lx, W - R - 2)} y={sy(lp[1]) - 10} textAnchor={lx > W - 50 ? 'end' : 'middle'} className="val">{fmt(lp[1], dec)}</text>
          </g>
        );
      })}
    </svg>
  );
}
