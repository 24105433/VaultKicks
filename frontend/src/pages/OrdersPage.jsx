import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { listOrders } from '../api/orders.js';
import { formatPeso } from '../utils/formatters.js';
import OrderStatusPill from '../components/orders/OrderStatusPill.jsx';
import Pagination from '../components/Pagination.jsx';

const PAGE_SIZE = 20;

const STATUS_TAB_FILTER = {
  all: () => true,
  pending: (s) => s === 'PENDING_PAYMENT',
  paid: (s) => s === 'PAID',
  cancelled: (s) => s === 'FAILED' || s === 'EXPIRED' || s === 'CANCELLED',
};

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'paid', label: 'Paid' },
  { id: 'cancelled', label: 'Cancelled' },
];

function buildDateRangeOptions(currentDate) {
  const result = [
    { id: 'past-3-months', label: 'Past 3 months' },
    { id: 'past-year', label: 'Past year' },
  ];
  const thisYear = currentDate.getFullYear();
  for (let y = thisYear; y >= thisYear - 2; y--) {
    result.push({ id: `year-${y}`, label: `${y}` });
  }
  return result;
}

function dateFilterMatches(filterId, createdAtIso, now) {
  const created = new Date(createdAtIso);
  if (filterId === 'past-3-months') {
    const cutoff = new Date(now);
    cutoff.setMonth(cutoff.getMonth() - 3);
    return created >= cutoff;
  }
  if (filterId === 'past-year') {
    const cutoff = new Date(now);
    cutoff.setFullYear(cutoff.getFullYear() - 1);
    return created >= cutoff;
  }
  if (filterId.startsWith('year-')) {
    const year = parseInt(filterId.slice(5), 10);
    return created.getFullYear() === year;
  }
  return true;
}

export default function OrdersPage() {
  const authStatus = useAuthStore((s) => s.status);
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [dateFilter, setDateFilter] = useState('past-3-months');

  const dateOptions = useMemo(() => buildDateRangeOptions(new Date()), []);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    listOrders({ page, size: PAGE_SIZE })
      .then((response) => {
        if (cancelled) return;
        setOrders(response.content);
        setTotalPages(response.totalPages);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page, authStatus]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders
      .filter((o) => STATUS_TAB_FILTER[activeTab](o.status))
      .filter((o) => dateFilterMatches(dateFilter, o.createdAt, now));
  }, [orders, activeTab, dateFilter]);

  if (authStatus !== 'authenticated') {
    return <p className="text-ink-soft">Loading…</p>;
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-ink">Your orders</h1>

      <div className="border-b border-cream-border mb-6">
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-teal border-teal'
                  : 'text-ink-soft hover:text-ink border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <span className="text-sm text-ink-soft">Showing orders from</span>
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="bg-white border border-cream-border rounded px-3 py-1.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal focus:border-transparent"
        >
          {dateOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-danger-soft border border-danger/30 rounded-md p-6 mb-6">
          <p className="text-sm text-danger">
            Error loading orders: {error.message || 'Unknown error'}
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-ink-soft">Loading orders…</p>
      ) : filteredOrders.length === 0 ? (
        orders.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="text-xl font-bold mb-2 text-ink">You haven&apos;t placed any orders yet.</h2>
            <Link to="/catalog" className="btn-primary inline-block mt-4">Browse catalog</Link>
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-ink-soft">No orders match the current filters.</p>
          </div>
        )
      ) : (
        <>
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <OrderListCard key={order.id} order={order} />
            ))}
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

function OrderListCard({ order }) {
  return (
    <div className="bg-white border border-cream-border rounded-lg overflow-hidden">
      <div className="bg-cream-dark border-b border-cream-border px-5 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6 text-xs">
          <div>
            <p className="text-ink-soft uppercase tracking-wider mb-0.5">Order placed</p>
            <p className="text-ink">
              {new Date(order.createdAt).toLocaleDateString(undefined, {
                year: 'numeric', month: 'long', day: 'numeric',
              })}
            </p>
          </div>
          <div>
            <p className="text-ink-soft uppercase tracking-wider mb-0.5">Total</p>
            <p className="text-ink font-medium">{formatPeso(order.totalAmount)}</p>
          </div>
          <div>
            <p className="text-ink-soft uppercase tracking-wider mb-0.5">Order #</p>
            <p className="text-ink font-mono">#{order.id.slice(0, 8)}</p>
          </div>
        </div>
        <Link
          to={`/orders/${order.id}`}
          className="text-sm text-teal hover:text-teal-dark"
        >
          View order details
        </Link>
      </div>
      <div className="px-5 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <OrderStatusPill status={order.status} />
          <span className="text-sm text-ink-soft">
            {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
          </span>
        </div>
        {order.paidAt && (
          <p className="text-xs text-ink-soft">
            Paid {new Date(order.paidAt).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  );
}
