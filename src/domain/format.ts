/** Número con formato español y d decimales. */
export function fmt(n: number, d = 0): string {
  return Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
}
/** Lee un número escrito por el usuario («58,4» o «58.4»). Vacío o inválido → null. */
export function parseNum(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
/** Kilos con decimal solo si hace falta. */
export function fmtKg(kg: number): string {
  return fmt(kg, kg % 1 ? 1 : 0);
}
/** Valor para un campo de texto: 58.4 → «58,4». */
export function toInput(n: number | null | undefined): string {
  return n == null ? '' : String(n).replace('.', ',');
}
export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
