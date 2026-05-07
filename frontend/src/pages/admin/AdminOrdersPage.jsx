import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAdminOrders } from '../../api/admin.js';
import { formatPeso } from '../../utils/formatters.js';
import OrderStatusPill from '../../components/orders/OrderStatusPill.jsx';
import Pagination from '../../components/Pagination.jsx';

const PAGE_SIZE = 20;

const TABS = [
  { id: 'all', label: 'All', status: null },
  { id: 'pending', label: 'Pending', status: 'PENDING_PAYMENT' },
  { id: 'paid', label: 'Paid', status: 'PAID' },
  // "Cancelled" tab covers FAILED + EXPIRED + CANCELLED in F6 (client-side). Admin API
  // filters one status; this tab uses CANCELLED only. FAILED and EXPIRED appear under All.
  { id: 'cancelled', label: 'Cancelled', status: 'CANCELLED' },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [emailInput, setEmailInput] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');

  const [emailFilter, setEmailFilter] = useState('');
  const [orderIdFilter, setOrderIdFilter] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setEmailFilter(emailInput.trim()), 400);
    return () => clearTimeout(id);
  }, [emailInput]);

  useEffect(() => {
    const id = setTimeout(() => setOrderIdFilter(orderIdInput.trim()), 400);
    return () => clearTimeout(id);
  }, [orderIdInput]);

  useEffect(() => {
    setPage(0);
  }, [activeTab, emailFilter, orderIdFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const tabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];

    listAdminOrders({
      page,
      size: PAGE_SIZE,
      status: tabConfig.status || undefined,
      email: emailFilter || undefined,
      orderIdPrefix: orderIdFilter || undefined,
    })
      .then((response) => {
        if (cancelled) return;
        setOrders(response.content || []);
        setTotalPages(response.totalPages ?? 0);
        setTotalElements(
          typeof response.totalElements === 'number' ? response.totalElements : 0,
        );
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [page, activeTab, emailFilter, orderIdFilter]);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Orders</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        <div>
          <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
            Customer email
          </label>
          <input
            type="text"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Search by email…"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
            Order #
          </label>
          <input
            type="text"
            value={orderIdInput}
            onChange={(e) => setOrderIdInput(e.target.value)}
            placeholder="e.g. c11e026c"
            className="input-field font-mono"
          />
        </div>
      </div>

      <div className="border-b border-neutral-800 mb-6">
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-white border-white'
                  : 'text-neutral-400 hover:text-white border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-900 rounded-md p-4 mb-6">
          <p className="text-sm text-red-300">
            {error.status} {error.errorCode}: {error.message || 'Unknown error'}
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-neutral-400">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-neutral-400">No orders match the current filters.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-neutral-500 mb-3">
            Showing {orders.length} of {totalElements} matching orders
          </p>
          <div className="space-y-3">
            {orders.map((order) => (
              <AdminOrderCard key={order.id} order={order} />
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

function AdminOrderCard({ order }) {
  return (
    <Link
      to={`/admin/orders/${order.id}`}
      className="block bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden hover:border-neutral-700 transition-colors"
    >
      <div className="bg-neutral-950 border-b border-neutral-800 px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-6">
          <div>
            <p className="text-neutral-500 uppercase tracking-wider mb-0.5">Placed</p>
            <p className="text-neutral-300">
              {new Date(order.createdAt).toLocaleDateString(undefined, {
                year: 'numeric', month: 'short', day: 'numeric',
              })}
            </p>
          </div>
          <div>
            <p className="text-neutral-500 uppercase tracking-wider mb-0.5">Total</p>
            <p className="text-neutral-300 font-medium">{formatPeso(order.totalAmount)}</p>
          </div>
          <div>
            <p className="text-neutral-500 uppercase tracking-wider mb-0.5">Order #</p>
            <p className="text-neutral-300 font-mono">#{order.id.slice(0, 8)}</p>
          </div>
        </div>
        <span className="text-neutral-400">View details →</span>
      </div>
      <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <OrderStatusPill status={order.status} />
          <span className="text-sm text-neutral-400">
            {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
          </span>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium">
            {order.customerFirstName} {order.customerLastName}
          </p>
          <p className="text-xs text-neutral-500">{order.customerEmail}</p>
        </div>
      </div>
    </Link>
  );
}
