import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getOrder } from '../api/orders.js';
import { addCartItem } from '../api/cart.js';
import { useCartStore } from '../stores/cartStore.js';
import { formatPeso } from '../utils/formatters.js';

export default function CheckoutFailedPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const loadCart = useCartStore((s) => s.load);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [retryProblems, setRetryProblems] = useState([]);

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

  const handleRetry = async () => {
    if (!order || retrying) return;
    setRetrying(true);
    setRetryProblems([]);
    const problems = [];
    for (const item of order.items) {
      try {
        await addCartItem(item.sizeVariantId, item.quantity);
      } catch (e) {
        problems.push({
          label: `${item.productBrand} ${item.productModel} (${item.sizeLabel})`,
          message: e.message || 'Could not re-add to cart',
        });
      }
    }
    await loadCart();
    setRetryProblems(problems);
    if (problems.length === 0) {
      navigate('/cart', { replace: true });
    } else {
      setRetrying(false);
    }
  };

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

  const failedPayment = order.payments?.find((p) => p.status === 'FAILED');

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-6">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-950 border border-red-900">
          <span className="text-red-300 text-xl">✕</span>
        </span>
        <div>
          <h1 className="text-2xl font-bold">Payment declined</h1>
          <p className="text-sm text-neutral-400">
            Order #{order.id.slice(0, 8)} · {formatPeso(order.totalAmount)}
          </p>
        </div>
      </div>

      <div className="bg-red-950 border border-red-900 rounded-lg p-4 mb-6">
        <p className="text-sm text-red-300">
          The mock payment provider declined this transaction.
          {failedPayment?.mockTransactionId && (
            <span className="block text-xs text-red-400 mt-1 font-mono">
              Reference: {failedPayment.mockTransactionId}
            </span>
          )}
        </p>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4">Items in this order</h2>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-neutral-300">
                {item.productBrand} {item.productModel} · {item.sizeLabel} · Qty {item.quantity}
              </span>
              <span className="font-medium">{formatPeso(item.lineTotal)}</span>
            </div>
          ))}
        </div>
      </div>

      {retryProblems.length > 0 && (
        <div className="bg-amber-950 border border-amber-900 rounded-lg p-4 mb-6">
          <p className="text-sm font-semibold text-amber-300 mb-2">
            Some items could not be added back to your cart:
          </p>
          <ul className="text-sm text-amber-200 space-y-1">
            {retryProblems.map((p, i) => (
              <li key={i}>
                • {p.label}: {p.message}
              </li>
            ))}
          </ul>
          <p className="text-xs text-amber-400 mt-2">
            Other items were added successfully. Visit your cart to continue.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link to="/catalog" className="btn-secondary">
          Back to catalog
        </Link>
        {retryProblems.length > 0 ? (
          <Link to="/cart" className="btn-primary">
            View cart
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="btn-primary"
          >
            {retrying ? 'Restoring cart…' : 'Try again'}
          </button>
        )}
      </div>
    </div>
  );
}
