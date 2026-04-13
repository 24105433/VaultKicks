import { Link } from 'react-router-dom';
import { useProductStore } from '../../stores/productStore.js';
import { useOrderStore } from '../../stores/orderStore.js';
import { formatPrice } from '../../utils/formatters.js';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { useAuthStore } from '../../stores/authStore.js';

export function AdminDashboardPage() {
  const products = useProductStore((s) => s.products);
  const orders = useOrderStore((s) => s.orders);
  const userPool = useAuthStore((s) => s.userPool);

  const totalProducts = products.length;
  const pendingVer = products.filter(
    (p) => p.verificationStatus === 'PENDING_VERIFICATION'
  ).length;
  const activeOrders = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED'].includes(o.status)
  ).length;
  const revenueOrders = orders.filter((o) =>
    ['PAID', 'PACKED', 'SHIPPED', 'DELIVERED'].includes(o.status)
  );
  const revenue = revenueOrders.reduce((s, o) => s + o.total, 0);

  const recent = [...orders]
    .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt))
    .slice(0, 5);

  const custName = (uid) => {
    const u = userPool.find((x) => x.id === uid);
    return u ? `${u.firstName} ${u.lastName}` : uid;
  };

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Dashboard</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Products', value: totalProducts },
          { label: 'Pending Verification', value: pendingVer },
          { label: 'Active Orders', value: activeOrders },
          { label: 'Total Revenue', value: formatPrice(revenue), mono: true },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-vault-border bg-vault-card p-5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-vault-muted">
              {c.label}
            </p>
            <p
              className={`mt-2 text-2xl font-semibold text-vault-text ${c.mono ? 'font-mono text-xl' : ''}`}
            >
              {c.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          to="/admin/verification"
          className="text-sm font-medium text-vault-accent hover:underline"
        >
          Go to Verification →
        </Link>
        <Link
          to="/admin/inventory"
          className="text-sm font-medium text-vault-accent hover:underline"
        >
          Manage Inventory →
        </Link>
      </div>

      <h2 className="mt-12 font-display text-2xl tracking-wide">Recent orders</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-vault-border">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-vault-border bg-vault-bg-secondary text-xs uppercase text-vault-muted">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Status</th>
              <th className="p-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id} className="border-b border-vault-border/60">
                <td className="p-3 font-mono text-xs text-vault-accent">
                  {o.orderNumber}
                </td>
                <td className="p-3">{custName(o.userId)}</td>
                <td className="p-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="p-3 font-mono">{formatPrice(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
