import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import { cancelOrder, getOrder } from '../api/orders.js';
import { addCartItem } from '../api/cart.js';
import { formatPeso } from '../utils/formatters.js';
import OrderStatusPill from '../components/orders/OrderStatusPill.jsx';
import PaymentStatusBadge, { getLatestPayment, PaymentMethodLine } from '../components/orders/PaymentStatusBadge.jsx';
import ShippingProgress from '../components/orders/ShippingProgress.jsx';
import Modal from '../components/Modal.jsx';

const RESERVATION_TTL_MINUTES = 15;
const CANCEL_WINDOW_MS = 60 * 60 * 1000;

const FULFILLMENT_STATUSES = new Set([
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]);

const PILL_HEADER_STATUSES = new Set(['PENDING_PAYMENT', 'FAILED', 'EXPIRED']);

function isWithinCancelWindow(paidAt) {
  if (!paidAt) return false;
  return Date.now() < new Date(paidAt).getTime() + CANCEL_WINDOW_MS;
}

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const authStatus = useAuthStore((s) => s.status);
  const loadCart = useCartStore((s) => s.load);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [buyAgainItemId, setBuyAgainItemId] = useState(null);
  const [buyAgainMessages, setBuyAgainMessages] = useState({});
  const [dismissedPlacedBanner, setDismissedPlacedBanner] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [cancelToast, setCancelToast] = useState(false);

  const placedFromQuery = searchParams.get('placed') === 'true';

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

  useEffect(() => {
    if (!cancelToast) return undefined;
    const t = setTimeout(() => setCancelToast(false), 4000);
    return () => clearTimeout(t);
  }, [cancelToast]);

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

  const openCancelModal = () => {
    setCancelError(null);
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    setCancelError(null);
    setCancelling(true);
    try {
      const updated = await cancelOrder(orderId);
      setOrder(updated);
      setCancelModalOpen(false);
      setCancelToast(true);
    } catch (e) {
      if (e.status === 409 && e.errorCode === 'ORDER_NOT_CANCELLABLE') {
        setCancelError(
          'This order can no longer be cancelled — it has already started shipping. Please refresh the page.',
        );
      } else {
        setCancelError('Could not cancel order. Please try again.');
      }
    } finally {
      setCancelling(false);
    }
  };

  if (authStatus !== 'authenticated') {
    return <p className="text-ink-soft">Loading…</p>;
  }

  if (loading) return <p className="text-ink-soft">Loading order…</p>;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2 text-ink">Order not found</h1>
          <Link to="/orders" className="btn-secondary">Back to orders</Link>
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

  const reservationExpiry = new Date(
    new Date(order.createdAt).getTime() + RESERVATION_TTL_MINUTES * 60 * 1000
  );
  const reservationActive = order.status === 'PENDING_PAYMENT' && reservationExpiry > new Date();

  const displayPayment = getLatestPayment(order.payments);
  const failedPayment = order.payments?.find((p) => p.status === 'FAILED');
  const showPlacedBanner = placedFromQuery && !dismissedPlacedBanner && order?.status === 'PAID';

  const showFulfillmentProgress = FULFILLMENT_STATUSES.has(order.status);
  const showHeaderPill = PILL_HEADER_STATUSES.has(order.status);
  const showCancelButton =
    order.status === 'PAID' && isWithinCancelWindow(order.paidAt);

  const dismissPlacedBanner = () => {
    setDismissedPlacedBanner(true);
    navigate(`/orders/${orderId}`, { replace: true });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/orders" className="text-sm text-ink-soft hover:text-ink mb-4 inline-block">
        ← Back to orders
      </Link>

      {showPlacedBanner && (
        <div className="mb-6 rounded-lg border border-success/30 bg-success-soft px-4 py-3 flex items-start justify-between gap-3">
          <p className="text-sm text-success flex-1">
            ✓ Order placed! Confirmation #
            {order.id.slice(0, 8)}
          </p>
          <button
            type="button"
            onClick={dismissPlacedBanner}
            className="text-success hover:text-success/80 p-1 rounded flex-shrink-0"
            aria-label="Dismiss"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      )}

      {cancelToast && (
        <div
          className="mb-6 rounded-lg border border-success/30 bg-success-soft px-4 py-3"
          role="status"
        >
          <p className="text-sm text-success font-medium">
            Order cancelled. Stock returned to inventory.
          </p>
        </div>
      )}

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1 text-ink">Order #{order.id.slice(0, 8)}</h1>
          <p className="text-sm text-ink-soft">
            Placed {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {showHeaderPill && <OrderStatusPill status={order.status} />}
          {showCancelButton && (
            <button
              type="button"
              onClick={openCancelModal}
              className="btn-secondary text-danger"
            >
              Cancel order
            </button>
          )}
        </div>
      </div>

      {showFulfillmentProgress && (
        <ShippingProgress status={order.status} cancelledAt={order.cancelledAt} />
      )}

      {cancelError && !cancelModalOpen && (
        <div className="bg-danger-soft border border-danger/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-danger">{cancelError}</p>
        </div>
      )}

      {order.status === 'PENDING_PAYMENT' && reservationActive && (
        <div className="bg-warning-soft border border-warning/30 rounded-lg p-4 mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="font-semibold text-warning mb-1">Pending payment</p>
            <p className="text-sm text-warning">
              Your stock reservation is still active. Continue to payment to complete this order.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/checkout?orderId=${encodeURIComponent(order.id)}`)}
            className="btn-primary !px-4 !py-2 text-sm flex-shrink-0"
          >
            Continue payment
          </button>
        </div>
      )}
      {order.status === 'PENDING_PAYMENT' && !reservationActive && (
        <div className="bg-danger-soft border border-danger/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-danger">
            The stock reservation for this order has expired. The order will be marked as expired
            on your next payment attempt — please start a new checkout from your cart.
          </p>
        </div>
      )}
      {order.status === 'EXPIRED' && (
        <div className="bg-cream-dark border border-cream-border rounded-lg p-4 mb-6">
          <p className="text-sm text-ink-soft">
            This order&apos;s stock reservation expired before payment was completed.
          </p>
        </div>
      )}
      {order.status === 'FAILED' && failedPayment && (
        <div className="bg-danger-soft border border-danger/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-danger">
            Payment for this order was declined.
            {failedPayment.mockTransactionId && (
              <span className="block text-xs text-danger font-mono mt-1">
                Reference: {failedPayment.mockTransactionId}
              </span>
            )}
          </p>
        </div>
      )}

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-4 text-ink">Items ({order.items.length})</h2>
        <div className="space-y-5">
          {order.items.map((item) => {
            const message = buyAgainMessages[item.id];
            const isBuying = buyAgainItemId === item.id;
            return (
              <div key={item.id} className="flex gap-4 pb-5 border-b border-cream-border last:border-0 last:pb-0">
                {item.primaryImageUrl ? (
                  <img
                    src={item.primaryImageUrl}
                    alt=""
                    className="w-20 h-20 object-cover rounded bg-cream flex-shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 bg-cream rounded flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider text-ink-soft">{item.productBrand}</p>
                  <p className="font-medium truncate text-ink">{item.productModel}</p>
                  <p className="text-sm text-ink-soft mb-2">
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
                      className="text-xs text-ink-soft hover:text-ink"
                    >
                      View your item
                    </Link>
                  </div>
                  {message && (
                    <p className={`text-xs mt-2 ${
                      message.type === 'success' ? 'text-success' : 'text-danger'
                    }`}>
                      {message.text}
                    </p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-semibold text-ink">{formatPeso(item.lineTotal)}</p>
                  <p className="text-xs text-ink-soft mt-1">
                    {formatPeso(item.unitPriceAtPurchase)} each
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-3 text-ink">Shipping to</h2>
        <p className="text-sm text-ink whitespace-pre-line">{order.shippingAddress}</p>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-3 text-ink">Payment</h2>
        {displayPayment ? (
          <>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-ink-soft">Payment status:</span>
              <PaymentStatusBadge status={displayPayment.status} />
            </div>
            <PaymentMethodLine paymentMethod={displayPayment.paymentMethod} />
            {displayPayment.mockTransactionId && (
              <p className="text-sm text-ink mt-2">
                Mock transaction:{' '}
                <span className="font-mono text-xs text-ink-soft">
                  {displayPayment.mockTransactionId}
                </span>
              </p>
            )}
            {order.paidAt && (
              <p className="text-xs text-ink-soft mt-1">
                Paid {new Date(order.paidAt).toLocaleString()}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-soft">No payment attempted yet.</p>
        )}

        <div className="border-t border-cream-border mt-4 pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-soft">Subtotal</span>
            <span className="text-ink">
              {formatPeso(
                order.subtotalAmount != null
                  ? order.subtotalAmount
                  : order.items.reduce((s, it) => s + Number(it.lineTotal), 0),
              )}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Shipping</span>
            <span className="text-ink">
              {order.shippingFee != null && Number(order.shippingFee) === 0
                ? 'Free'
                : formatPeso(order.shippingFee ?? 0)}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-ink pt-2 border-t border-cream-border">
            <span>Total</span>
            <span className="text-lg">{formatPeso(order.totalAmount)}</span>
          </div>
        </div>
      </div>

      <Modal
        open={cancelModalOpen}
        onClose={() => {
          if (!cancelling) {
            setCancelModalOpen(false);
            setCancelError(null);
          }
        }}
        title="Cancel order"
      >
        <p className="text-sm text-ink-soft mb-4">
          Cancel this order? Your stock will be returned to inventory and this cannot be undone.
        </p>
        {cancelError && cancelModalOpen && (
          <p className="text-sm text-danger mb-4">{cancelError}</p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setCancelModalOpen(false);
              setCancelError(null);
            }}
            disabled={cancelling}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmCancel}
            disabled={cancelling}
            className="btn-primary"
          >
            {cancelling ? 'Cancelling…' : 'Confirm'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
