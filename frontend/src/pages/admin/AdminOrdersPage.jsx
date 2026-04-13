import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrderStore } from '../../stores/orderStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { formatPrice, formatDate } from '../../utils/formatters.js';

const TABS = [
  'ALL',
  'PENDING_PAYMENT',
  'PAID',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export function AdminOrdersPage() {
  const orders = useOrderStore((s) => s.orders);
  const userPool = useAuthStore((s) => s.userPool);
  const [tab, setTab] = useState('ALL');
  const [q, setQ] = useState('');

  const custName = (uid) => {
    const u = userPool.find((x) => x.id === uid);
    return u ? `${u.firstName} ${u.lastName}` : uid;
  };

  const filtered = useMemo(() => {
    return orders
      .filter((o) => tab === 'ALL' || o.status === tab)
      .filter((o) => {
        if (!q.trim()) return true;
        const n = custName(o.userId).toLowerCase();
        const on = o.orderNumber.toLowerCase();
        const qq = q.toLowerCase();
        return n.includes(qq) || on.includes(qq);
      })
      .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
  }, [orders, tab, q, userPool]);

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Orders</h1>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search order # or customer…"
        className="mt-6 max-w-md rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              tab === t
                ? 'border-vault-accent bg-vault-accent text-vault-bg'
                : 'border-vault-border bg-vault-card'
            }`}
          >
            {t === 'ALL' ? 'All' : t.replace(/_/g, ' ')}
          </button>
        ))}
      </div>
      <div className="mt-6 overflow-x-auto rounded-xl border border-vault-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-vault-border bg-vault-bg-secondary text-xs uppercase text-vault-muted">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Date</th>
              <th className="p-3">Status</th>
              <th className="p-3">Total</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="border-b border-vault-border/60">
                <td className="p-3 font-mono text-xs text-vault-accent">
                  {o.orderNumber}
                </td>
                <td className="p-3">{custName(o.userId)}</td>
                <td className="p-3 text-vault-text-secondary">
                  {formatDate(o.placedAt)}
                </td>
                <td className="p-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="p-3 font-mono">{formatPrice(o.total)}</td>
                <td className="p-3">
                  <Link
                    to={`/admin/orders/${o.id}`}
                    className="text-vault-accent hover:underline"
                  >
                    View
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
