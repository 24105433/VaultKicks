import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProductStore } from '../../stores/productStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { VerificationStatusBadge } from '../../components/ui/Badge.jsx';
import { formatPrice } from '../../utils/formatters.js';
import { cheapestAvailablePrice } from '../../utils/productHelpers.js';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'VERIFIED', label: 'Verified' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'ARCHIVED', label: 'Archived' },
];

export function AdminInventoryPage() {
  const products = useProductStore((s) => s.products);
  const toggleActive = useProductStore((s) => s.toggleActive);
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (q) {
        const blob = `${p.sku} ${p.brand} ${p.model}`.toLowerCase();
        if (!blob.includes(q.toLowerCase())) return false;
      }
      if (filter === 'VERIFIED')
        return p.verificationStatus === 'AUTHENTIC_VERIFIED';
      if (filter === 'PENDING')
        return p.verificationStatus === 'PENDING_VERIFICATION';
      if (filter === 'REJECTED') return p.verificationStatus === 'REJECTED';
      if (filter === 'ARCHIVED') return !p.active;
      return true;
    });
  }, [products, filter, q]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-4xl tracking-wide text-vault-text">
          Inventory
        </h1>
        <Link to="/admin/inventory/new">
          <Button>Add New Product</Button>
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search SKU, brand, model…"
          className="max-w-md rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                filter === f.id
                  ? 'border-vault-accent bg-vault-accent text-vault-bg'
                  : 'border-vault-border bg-vault-card'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-vault-border">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-vault-border bg-vault-bg-secondary text-xs uppercase text-vault-muted">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">Brand</th>
              <th className="p-3">Model</th>
              <th className="p-3">Price</th>
              <th className="p-3">Verification</th>
              <th className="p-3">Active</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-vault-border/60">
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3">{p.brand}</td>
                <td className="p-3 max-w-[200px] truncate">{p.model}</td>
                <td className="p-3 font-mono text-xs">
                  {formatPrice(cheapestAvailablePrice(p) ?? p.basePrice)}
                </td>
                <td className="p-3">
                  <VerificationStatusBadge status={p.verificationStatus} />
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(p.id)}
                    className={`rounded px-2 py-1 text-xs font-semibold ${
                      p.active ? 'bg-vault-success/20 text-vault-success' : 'bg-vault-muted/30'
                    }`}
                  >
                    {p.active ? 'Live' : 'Archived'}
                  </button>
                </td>
                <td className="p-3">
                  <Link
                    to={`/admin/inventory/${p.id}/edit`}
                    className="text-vault-accent hover:underline"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
