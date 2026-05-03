import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import { getOrder } from '../api/orders.js';
import { addCartItem } from '../api/cart.js';
import { formatPeso } from '../utils/formatters.js';
import OrderStatusPill from '../components/orders/OrderStatusPill.jsx';

const RESERVATION_TTL_MINUTES = 15;

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const authStatus = useAuthStore((s) => s.status);
  const loadCart = useCartStore((s) => s.load);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [buyAgainItemId, setBuyAgainItemId] = useState(null);
  const [buyAgainMessages, setBuyAgainMessages] = useState({});

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !orderId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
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
    return () => { cancelled = true; };
  }, [orderId, authStatus]);

  const handleBuyAgain = async (item) => {
    setBuyAgainItemId(item.id);
    setBuyAgainMessages((prev) => ({ ...prev, [item.id]: null }));
    try {
      await addCartItem(item.sizeVariantId, item.quantity);
      await loadCart();
      setBuyAgainMessages((prev) => ({
        ...prev,
        [item.id]: { type: 'success', text: 'Added to cart' },
      }));
    } catch (e) {
      const outOfStock = e.status === 409 || e.errorCode === 'INSUFFICIENT_STOCK';
      setBuyAgainMessages((prev) => ({
        ...prev,
        [item.id]: {
          type: 'error',
          text: outOfStock
            ? 'Not enough stock.'
            : e.message || 'Could not add to cart',
        },
      }));
    } finally {
      setBuyAgainItemId(null);
    }
  };

  if (authStatus !== 'authenticated') {
    return <p className="text-neutral-400">Loading…</p>;
  }

  if (loading) return <p className="text-neutral-400">Loading order…</p>;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2">Order not found</h1>
          <Link to="/orders" className="btn-secondary">Back to orders</Link>
        </div>
      );
    }
    return (
      <div className="bg-red-950 border border-red-900 rounded-md p-6">
        <p className="font-semibold text-red-300">Error loading order</p>
        <p className="text-sm text-red-400 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  const reservationExpiry = new Date(
    new Date(order.createdAt).getTime() + RESERVATION_TTL_MINUTES * 60 * 1000
  );
  const reservationActive = order.status === 'PENDING_PAYMENT' && reservationExpiry > new Date();

  const successfulPayment = order.payments?.find((p) => p.status === 'SUCCEEDED');
  const failedPayment = order.payments?.find((p) => p.status === 'FAILED');

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/orders" className="text-sm text-neutral-400 hover:text-white mb-4 inline-block">
        ← Back to orders
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Order #{order.id.slice(0, 8)}</h1>
          <p className="text-sm text-neutral-400">
            Placed {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <OrderStatusPill status={order.status} />
      </div>

      {order.status === 'PENDING_PAYMENT' && reservationActive && (
        <div className="bg-amber-950 border border-amber-900 rounded-lg p-4 mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="font-semibold text-amber-300 mb-1">Pending payment</p>
            <p className="text-sm text-amber-200">
              Your stock reservation is still active. Continue to payment to complete this order.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/checkout/payment/${order.id}`)}
            className="btn-primary !px-4 !py-2 text-sm flex-shrink-0"
          >
            Continue payment
          </button>
        </div>
      )}
      {order.status === 'PENDING_PAYMENT' && !reservationActive && (
        <div className="bg-red-950 border border-red-900 rounded-lg p-4 mb-6">
          <p className="text-sm text-red-300">
            The stock reservation for this order has expired. The order will be marked as expired
            on your next payment attempt — please start a new checkout from your cart.
          </p>
        </div>
      )}
      {order.status === 'EXPIRED' && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 mb-6">
          <p className="text-sm text-neutral-300">
            This order&apos;s stock reservation expired before payment was completed.
          </p>
        </div>
      )}
      {order.status === 'FAILED' && failedPayment && (
        <div className="bg-red-950 border border-red-900 rounded-lg p-4 mb-6">
          <p className="text-sm text-red-300">
            Payment for this order was declined.
            {failedPayment.mockTransactionId && (
              <span className="block text-xs text-red-400 font-mono mt-1">
                Reference: {failedPayment.mockTransactionId}
              </span>
            )}
          </p>
        </div>
      )}

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4">Items ({order.items.length})</h2>
        <div className="space-y-5">
          {order.items.map((item) => {
            const message = buyAgainMessages[item.id];
            const isBuying = buyAgainItemId === item.id;
            return (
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
                  <p className="text-sm text-neutral-400 mb-2">
                    {item.productColorway} · {item.sizeLabel} · Qty {item.quantity}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleBuyAgain(item)}
                      disabled={isBuying}
                      className="btn-secondary !px-3 !py-1.5 text-xs"
                    >
                      {isBuying ? 'Adding…' : 'Buy it again'}
                    </button>
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-xs text-neutral-400 hover:text-white"
                    >
                      View your item
                    </Link>
                  </div>
                  {message && (
                    <p className={`text-xs mt-2 ${
                      message.type === 'success' ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {message.text}
                    </p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-semibold">{formatPeso(item.lineTotal)}</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    {formatPeso(item.unitPriceAtPurchase)} each
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-3">Shipping to</h2>
        <p className="text-sm text-neutral-300 whitespace-pre-line">{order.shippingAddress}</p>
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
            {order.paidAt && (
              <p className="text-xs text-neutral-500 mt-1">
                Paid {new Date(order.paidAt).toLocaleString()}
              </p>
            )}
          </>
        ) : failedPayment ? (
          <p className="text-sm text-neutral-400">No successful payment.</p>
        ) : (
          <p className="text-sm text-neutral-400">No payment attempted yet.</p>
        )}

        <div className="border-t border-neutral-800 mt-4 pt-4 flex justify-between font-semibold">
          <span>Total</span>
          <span className="text-lg">{formatPeso(order.totalAmount)}</span>
        </div>
      </div>
    </div>
  );
}
