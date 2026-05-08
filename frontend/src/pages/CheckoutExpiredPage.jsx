import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getOrder } from '../api/orders.js';
import { addCartItem } from '../api/cart.js';
import { useCartStore } from '../stores/cartStore.js';
import { formatPeso } from '../utils/formatters.js';

export default function CheckoutExpiredPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const loadCart = useCartStore((s) => s.load);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreProblems, setRestoreProblems] = useState([]);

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

  const handleReturnToCart = async () => {
    if (!order || restoring) return;
    setRestoring(true);
    setRestoreProblems([]);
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
    setRestoreProblems(problems);
    if (problems.length === 0) {
      navigate('/cart', { replace: true });
    } else {
      setRestoring(false);
    }
  };

  if (loading) return <p className="text-ink-soft">Loading order…</p>;
  if (error) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold mb-2 text-ink">Could not load order</h1>
        <Link to="/catalog" className="btn-secondary">
          Back to catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-6">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-warning-soft border border-warning/30">
          <span className="text-warning text-xl">⏱</span>
        </span>
        <div>
          <h1 className="text-2xl font-bold text-ink">Reservation expired</h1>
          <p className="text-sm text-ink-soft">
            Order #{order.id.slice(0, 8)} · {formatPeso(order.totalAmount)}
          </p>
        </div>
      </div>

      <div className="bg-warning-soft border border-warning/30 rounded-lg p-4 mb-6">
        <p className="text-sm text-warning">
          We held these items for 15 minutes. The reservation has expired and the stock is back in our
          catalog. You can try again — but they may be gone.
        </p>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4 text-ink">Items from this order</h2>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-ink">
                {item.productBrand} {item.productModel} · {item.sizeLabel} · Qty {item.quantity}
              </span>
              <span className="font-medium text-ink">{formatPeso(item.lineTotal)}</span>
            </div>
          ))}
        </div>
      </div>

      {restoreProblems.length > 0 && (
        <div className="bg-warning-soft border border-warning/30 rounded-lg p-4 mb-6">
          <p className="text-sm font-semibold text-warning mb-2">Some items could not be restored:</p>
          <ul className="text-sm text-warning space-y-1">
            {restoreProblems.map((p, i) => (
              <li key={i}>
                • {p.label}: {p.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link to="/catalog" className="btn-secondary">
          Browse catalog
        </Link>
        {restoreProblems.length > 0 ? (
          <Link to="/cart" className="btn-primary">
            View cart
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleReturnToCart}
            disabled={restoring}
            className="btn-primary"
          >
            {restoring ? 'Restoring cart…' : 'Try again with these items'}
          </button>
        )}
      </div>
    </div>
  );
}
