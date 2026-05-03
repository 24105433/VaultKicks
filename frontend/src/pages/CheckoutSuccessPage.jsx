import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrder } from '../api/orders.js';
import { formatPeso } from '../utils/formatters.js';

export default function CheckoutSuccessPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getOrder(orderId)
      .then((o) => {
        if (cancelled) return;
        setOrder(o);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) return <p className="text-neutral-400">Loading order…</p>;
  if (error) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Could not load order</h1>
        <Link to="/catalog" className="btn-secondary">
          Back to catalog
        </Link>
      </div>
    );
  }

  const successfulPayment = order.payments?.find((p) => p.status === 'SUCCEEDED');

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-6">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-green-900 border border-green-800">
          <span className="text-green-300 text-xl">✓</span>
        </span>
        <div>
          <h1 className="text-2xl font-bold">Payment received</h1>
          <p className="text-sm text-neutral-400">
            Order #{order.id.slice(0, 8)} · {formatPeso(order.totalAmount)}
          </p>
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4">Items</h2>
        <div className="space-y-4">
          {order.items.map((item) => (
            <div key={item.id} className="flex gap-3 text-sm">
              {item.primaryImageUrl ? (
                <img
                  src={item.primaryImageUrl}
                  alt=""
                  className="w-16 h-16 object-cover rounded bg-neutral-800 flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 bg-neutral-800 rounded flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-neutral-500">{item.productBrand}</p>
                <p className="font-medium truncate">{item.productModel}</p>
                <p className="text-xs text-neutral-400">
                  {item.productColorway} · {item.sizeLabel} · Qty {item.quantity}
                </p>
              </div>
              <p className="font-semibold flex-shrink-0">{formatPeso(item.lineTotal)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6 text-sm">
        <h2 className="font-semibold mb-3">Shipping to</h2>
        <p className="text-neutral-300 whitespace-pre-line mb-4">{order.shippingAddress}</p>

        <h2 className="font-semibold mb-2">Payment</h2>
        <p className="text-neutral-300">
          Mock transaction:{' '}
          <span className="font-mono text-xs text-neutral-400">
            {successfulPayment?.mockTransactionId || 'n/a'}
          </span>
        </p>
        {order.paidAt && (
          <p className="text-neutral-500 text-xs mt-1">Paid {new Date(order.paidAt).toLocaleString()}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link to="/catalog" className="btn-secondary">
          Continue shopping
        </Link>
        <Link to={`/orders/${orderId}`} className="btn-primary">
          View order details
        </Link>
      </div>
      <p className="text-xs text-neutral-600 text-center mt-4">
        Order detail page is coming in F6. Continue shopping for now.
      </p>
    </div>
  );
}
