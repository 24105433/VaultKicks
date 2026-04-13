import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore.js';
import { useOrderStore } from '../../stores/orderStore.js';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { formatPrice, formatDate, formatOrderNumber } from '../../utils/formatters.js';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'PENDING_PAYMENT', label: 'Pending' },
  { id: 'PAID', label: 'Paid' },
  { id: 'PACKED', label: 'Packed' },
  { id: 'SHIPPED', label: 'Shipped' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

export function OrderHistoryPage() {
  const { currentUser } = useAuthStore();
  const allOrders = useOrderStore((s) => s.orders);
  const [tab, setTab] = useState('ALL');

  const orders = useMemo(() => {
    return allOrders
      .filter((o) => o.userId === currentUser?.id)
      .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
  }, [allOrders, currentUser?.id]);

  const filtered =
    tab === 'ALL' ? orders : orders.filter((o) => o.status === tab);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">
        Order history
      </h1>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
              tab === t.id
                ? 'border-vault-accent bg-vault-accent text-vault-bg'
                : 'border-vault-border bg-vault-card text-vault-text-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-12 text-center text-vault-text-secondary">
          No orders in this filter.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-vault-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-vault-border bg-vault-bg-secondary text-xs uppercase text-vault-muted">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Date</th>
                <th className="p-3">Status</th>
                <th className="p-3">Items</th>
                <th className="p-3">Total</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b border-vault-border/60">
                  <td className="p-3 font-mono text-xs text-vault-accent">
                    {formatOrderNumber(o.orderNumber)}
                  </td>
                  <td className="p-3 text-vault-text-secondary">
                    {formatDate(o.placedAt)}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="p-3">{o.items.length}</td>
                  <td className="p-3 font-mono">{formatPrice(o.total)}</td>
                  <td className="p-3">
                    <Link
                      to={`/orders/${o.id}`}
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
      )}
    </div>
  );
}
