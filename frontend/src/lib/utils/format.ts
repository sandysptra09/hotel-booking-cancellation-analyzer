/**
 * Helper pemformatan tampilan angka untuk UI Bahasa Indonesia.
 * Tidak melakukan perhitungan statistik inferensial apa pun.
 */

export function formatInt(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDecimal(
  value: number | null | undefined,
  digits = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPercent(
  proportion: number | null | undefined,
  digits = 2
): string {
  if (proportion === null || proportion === undefined || Number.isNaN(proportion)) {
    return "—";
  }
  return `${formatDecimal(proportion * 100, digits)}%`;
}
