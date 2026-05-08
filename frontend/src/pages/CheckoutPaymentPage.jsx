import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getOrder } from '../api/orders.js';
import { payOrder } from '../api/checkout.js';
import { useCountdown } from '../hooks/useCountdown.js';
import { endCheckout } from '../utils/idempotency.js';
import { formatPeso } from '../utils/formatters.js';
import { useCartStore } from '../stores/cartStore.js';

export default function CheckoutPaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const loadCart = useCartStore((s) => s.load);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getOrder(orderId)
      .then((o) => {
        if (cancelled) return;
        if (o.status === 'PAID') {
          endCheckout();
          navigate(`/checkout/success/${orderId}`, { replace: true });
          return;
        }
        if (o.status === 'FAILED') {
          endCheckout();
          navigate(`/checkout/failed/${orderId}`, { replace: true });
          return;
        }
        if (o.status === 'EXPIRED' || o.status === 'CANCELLED') {
          endCheckout();
          navigate(`/checkout/expired/${orderId}`, { replace: true });
          return;
        }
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
  }, [orderId, navigate]);

  const reservationExpiry = order
    ? new Date(new Date(order.createdAt).getTime() + 15 * 60 * 1000).toISOString()
    : null;
  const { minutes, seconds, expired } = useCountdown(reservationExpiry);

  const handlePay = async () => {
    if (paying || expired) return;
    setPaying(true);
    setPayError(null);
    try {
      const response = await payOrder(orderId);
      endCheckout();
      loadCart();
      if (response.orderStatus === 'PAID') {
        navigate(`/checkout/success/${orderId}`, { replace: true });
      } else if (response.orderStatus === 'FAILED') {
        navigate(`/checkout/failed/${orderId}`, { replace: true });
      } else if (response.orderStatus === 'EXPIRED') {
        navigate(`/checkout/expired/${orderId}`, { replace: true });
      } else {
        setPayError(`Unexpected order state: ${response.orderStatus}`);
        setPaying(false);
      }
    } catch (e) {
      if (e.errorCode === 'ORDER_NOT_PAYABLE') {
        endCheckout();
        try {
          const o = await getOrder(orderId);
          if (o.status === 'PAID') navigate(`/checkout/success/${orderId}`, { replace: true });
          else if (o.status === 'FAILED') navigate(`/checkout/failed/${orderId}`, { replace: true });
          else if (o.status === 'EXPIRED' || o.status === 'CANCELLED') {
            navigate(`/checkout/expired/${orderId}`, { replace: true });
          } else {
            setPayError(`Order is no longer payable (status: ${o.status}).`);
          }
        } catch {
          setPayError('Order is no longer payable.');
        }
      } else {
        setPayError(e.message || 'Payment failed. Please try again.');
      }
      setPaying(false);
    }
  };

  if (loading) return <p className="text-ink-soft">Loading order…</p>;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2 text-ink">Order not found</h1>
          <Link to="/cart" className="btn-secondary">
            Back to cart
          </Link>
        </div>
      );
    }
    return (
      <div className="bg-danger-soft border border-danger/30 rounded-md p-6">
        <p className="font-semibold text-danger">Error loading order</p>
        <p className="text-sm text-danger mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  const timerLow = !expired && minutes < 2;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-ink">Confirm and pay</h1>
      <p className="text-sm text-ink-soft mb-6">Order #{order.id.slice(0, 8)}</p>

      <div
        className={`mb-6 p-4 rounded-lg border ${
          expired
            ? 'bg-danger-soft border-danger/30'
            : timerLow
              ? 'bg-danger-soft border-danger/30'
              : 'bg-white border-cream-border'
        }`}
      >
        {expired ? (
          <p className="text-sm text-danger">
            Reservation expired — return to cart to start over.
          </p>
        ) : (
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-soft">Reservation expires in</span>
            <span
              className={`text-lg font-mono tabular-nums ${
                timerLow ? 'text-danger' : 'text-ink'
              }`}
            >
              {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4 text-ink">Items</h2>
        <div className="space-y-4">
          {order.items.map((item) => (
            <div key={item.id} className="flex gap-3 text-sm">
              {item.primaryImageUrl ? (
                <img
                  src={item.primaryImageUrl}
                  alt=""
                  className="w-16 h-16 object-cover rounded bg-cream flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 bg-cream rounded flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wider text-ink-soft">{item.productBrand}</p>
                <p className="font-medium truncate text-ink">{item.productModel}</p>
                <p className="text-xs text-ink-soft">
                  {item.productColorway} · {item.sizeLabel} · Qty {item.quantity}
                </p>
              </div>
              <p className="font-semibold flex-shrink-0 text-ink">{formatPeso(item.lineTotal)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-ink-soft">Subtotal</span>
          <span className="text-ink">{formatPeso(order.totalAmount)}</span>
        </div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-ink-soft">Shipping</span>
          <span className="text-ink-soft">Free (MVP)</span>
        </div>
        <div className="flex justify-between font-semibold pt-3 border-t border-cream-border mt-3 text-ink">
          <span>Total</span>
          <span className="text-lg">{formatPeso(order.totalAmount)}</span>
        </div>
      </div>

      {payError && (
        <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-4">
          {payError}
        </p>
      )}

      <button
        type="button"
        onClick={handlePay}
        disabled={paying || expired}
        className="btn-primary w-full"
      >
        {expired
          ? 'Reservation expired'
          : paying
            ? 'Processing payment…'
            : `Pay ${formatPeso(order.totalAmount)}`}
      </button>
      <p className="text-xs text-ink-soft text-center mt-3">
        Mock payment for capstone purposes. No real charges are made.
      </p>

      <Link to="/cart" className="block text-center text-sm text-ink-soft hover:text-ink mt-6">
        ← Back to cart
      </Link>
    </div>
  );
}
