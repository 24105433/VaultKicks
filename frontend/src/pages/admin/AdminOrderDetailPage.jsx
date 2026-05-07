import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listAdminOrders, getAdminOrder } from '../../api/admin.js';
import { formatPeso } from '../../utils/formatters.js';
import OrderStatusPill from '../../components/orders/OrderStatusPill.jsx';

// TODO: Phase 12 fulfillment — once backend supports order state transitions
// (PROCESSING/SHIPPED/DELIVERED), add a status-update action panel here showing
// timeline of state changes and a "Mark as shipped" button + tracking field.

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [summary, setSummary] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setSummary(null);
    setDetail(null);

    Promise.all([
      listAdminOrders({ orderIdPrefix: id, size: 1, page: 0 }),
      getAdminOrder(id),
    ])
      .then(([listResponse, detailResponse]) => {
        if (cancelled) return;
        const rows = listResponse.content || [];
        const summaryRecord = rows.find((o) => o.id === id) ?? rows[0];
        if (!rows.length || !summaryRecord || summaryRecord.id !== id) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setSummary(summaryRecord);
        setDetail(detailResponse);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e.status === 404) {
          setNotFound(true);
        } else {
          setError(e);
        }
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <p className="text-neutral-400">Loading order…</p>;

  if (notFound) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Order not found</h1>
        <Link to="/admin/orders" className="btn-secondary">Back to orders</Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-950 border border-red-900 rounded-md p-6">
        <p className="font-semibold text-red-300">Error loading order</p>
        <p className="text-sm text-red-400 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  if (!detail) return null;

  const successfulPayment = detail.payments?.find((p) => p.status === 'SUCCEEDED');
  const failedPayment = detail.payments?.find((p) => p.status === 'FAILED');

  return (
    <div className="max-w-3xl">
      <Link to="/admin/orders" className="text-sm text-neutral-400 hover:text-white mb-4 inline-block">
        ← Back to orders
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1 font-mono">#{detail.id.slice(0, 8)}</h1>
          <p className="text-sm text-neutral-400">
            Placed {new Date(detail.createdAt).toLocaleString()}
          </p>
        </div>
        <OrderStatusPill status={detail.status} />
      </div>

      {summary && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
          <p className="text-xs uppercase tracking-wider text-neutral-500 mb-3">Customer</p>
          <p className="text-lg font-semibold mb-1">
            {summary.customerFirstName} {summary.customerLastName}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <div>
              <p className="text-neutral-500 text-xs">Email</p>
              <p className="text-neutral-300">{summary.customerEmail}</p>
            </div>
            <div>
              <p className="text-neutral-500 text-xs">Phone</p>
              <p className="text-neutral-300">{summary.customerPhoneNumber || '—'}</p>
            </div>
          </div>
          <p className="text-xs text-neutral-500 mt-3 font-mono">
            Customer ID: {summary.customerId}
          </p>
        </div>
      )}

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4">Items ({detail.items.length})</h2>
        <div className="space-y-5">
          {detail.items.map((item) => (
            <div key={item.id} className="flex gap-4 pb-5 border-b border-neutral-800 last:border-0 last:pb-0">
              {item.primaryImageUrl ? (
                <img
                  src={item.primaryImageUrl}
                  alt=""
                  className="w-20 h-20 object-cover rounded bg-neutral-800 flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 bg-neutral-800 rounded flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-neutral-500">{item.productBrand}</p>
                <p className="font-medium truncate">{item.productModel}</p>
                <p className="text-sm text-neutral-400">
                  {item.productColorway} · {item.sizeLabel} · Qty {item.quantity}
                </p>
                <p className="text-xs text-neutral-500 mt-1 font-mono">SKU: {item.productSku}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-semibold">{formatPeso(item.lineTotal)}</p>
                <p className="text-xs text-neutral-500 mt-1">
                  {formatPeso(item.unitPriceAtPurchase)} each
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-3">Shipping address</h2>
        <p className="text-sm text-neutral-300 whitespace-pre-line">{detail.shippingAddress}</p>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-3">Payment</h2>
        {successfulPayment ? (
          <>
            <p className="text-sm text-neutral-300">
              Mock transaction:{' '}
              <span className="font-mono text-xs text-neutral-400">
                {successfulPayment.mockTransactionId}
              </span>
            </p>
            {detail.paidAt && (
              <p className="text-xs text-neutral-500 mt-1">
                Paid {new Date(detail.paidAt).toLocaleString()}
              </p>
            )}
          </>
        ) : failedPayment ? (
          <p className="text-sm text-neutral-400">
            Payment declined.{' '}
            {failedPayment.mockTransactionId && (
              <span className="font-mono text-xs">Ref: {failedPayment.mockTransactionId}</span>
            )}
          </p>
        ) : (
          <p className="text-sm text-neutral-400">No payment attempted yet.</p>
        )}

        <div className="border-t border-neutral-800 mt-4 pt-4 flex justify-between font-semibold">
          <span>Total</span>
          <span className="text-lg">{formatPeso(detail.totalAmount)}</span>
        </div>
      </div>
    </div>
  );
}
