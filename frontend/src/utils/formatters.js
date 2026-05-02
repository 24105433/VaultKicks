/**
 * Format a number as PHP currency: 8500 → "₱8,500".
 * Accepts number or string (BigDecimal serializes to string in some Spring configs).
 */
export function formatPeso(value) {
  if (value === null || value === undefined) return '';
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return '';
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
