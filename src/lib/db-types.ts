/**
 * Helper para conversão segura de boolean ↔ INTEGER no SQLite/Turso.
 * Evita espalhar `=== 1` / `? 1 : 0` pelo código.
 */
export function toBool(value: number | boolean | null | undefined): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  return false;
}

export function toInt(value: boolean | number | null | undefined): number {
  if (typeof value === 'number') return value ? 1 : 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return 0;
}