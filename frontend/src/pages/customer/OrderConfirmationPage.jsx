import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useOrderStore } from '../../stores/orderStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { addresses as seedAddresses } from '../../data/addresses.js';
import { Button } from '../../components/ui/Button.jsx';
import { formatPrice, formatOrderNumber, formatDate } from '../../utils/formatters.js';

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const order = useOrderStore((s) => s.getOrderById(orderId));
  const { currentUser } = useAuthStore();

  const addr =
    order &&
    (currentUser?.addresses?.find((a) => a.id === order.addressId) ||
      seedAddresses.find((a) => a.id === order.addressId));

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-vault-text-secondary">Order not found.</p>
        <Link to="/catalog" className="mt-4 inline-block text-vault-accent">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-vault-accent text-4xl text-vault-accent"
      >
        ✓
      </motion.div>
      <h1 className="mt-8 font-display text-4xl tracking-wide text-vault-text">
        Order Confirmed!
      </h1>
      <p className="mt-2 font-mono text-lg text-vault-accent">
        {formatOrderNumber(order.orderNumber)}
      </p>
      <p className="mt-1 text-sm text-vault-text-secondary">
        Placed {formatDate(order.placedAt)}
      </p>

      <div className="mt-10 rounded-xl border border-vault-border bg-vault-card p-6 text-left">
        <h2 className="font-display text-lg tracking-wide">Items</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.items.map((i) => (
            <li key={i.sizeVariantId} className="flex justify-between gap-2">
              <span>
                {i.productSnapshot.model} — {i.sizeLabel} × {i.qty}
              </span>
              <span className="font-mono shrink-0">
                {formatPrice(i.unitPrice * i.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-vault-border pt-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-mono">{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span className="font-mono">
              {order.shippingFee === 0 ? 'FREE' : formatPrice(order.shippingFee)}
            </span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-vault-success">
              <span>Discount</span>
              <span>−{formatPrice(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span className="font-mono text-vault-accent">
              {formatPrice(order.total)}
            </span>
          </div>
        </div>
        {addr && (
          <div className="mt-6 border-t border-vault-border pt-4">
            <h3 className="text-sm font-semibold">Shipping address</h3>
            <p className="mt-1 text-sm text-vault-text-secondary">
              {addr.recipientName}, {addr.phone}
              <br />
              {addr.street}, {addr.barangay}, {addr.city}, {addr.province}{' '}
              {addr.zipCode}
            </p>
          </div>
        )}
      </div>

      <p className="mt-8 text-sm text-vault-text-secondary">
        A confirmation email has been sent to{' '}
        <span className="text-vault-text">{currentUser?.email}</span> (mock).
      </p>

      <Link to="/orders" className="mt-8 inline-block">
        <Button>View My Orders</Button>
      </Link>
    </div>
  );
}
