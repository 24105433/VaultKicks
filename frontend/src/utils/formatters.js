export function formatPrice(amountPhp) {
  const n = Math.round(Number(amountPhp) || 0);
  return `₱${n.toLocaleString('en-PH')}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatOrderNumber(id) {
  if (!id) return '—';
  const s = String(id);
  if (s.startsWith('VK-')) return s;
  return `VK-${s}`;
}
