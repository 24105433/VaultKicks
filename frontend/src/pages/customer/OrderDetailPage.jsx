import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useOrderStore } from '../../stores/orderStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { addresses as seedAddresses } from '../../data/addresses.js';
import { OrderStatusStepper } from '../../components/OrderStatusStepper.jsx';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { formatPrice, formatOrderNumber, formatDate } from '../../utils/formatters.js';

export function OrderDetailPage() {
  const { orderId } = useParams();
  const order = useOrderStore((s) => s.getOrderById(orderId));
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const { currentUser } = useAuthStore();
  const [cancelOpen, setCancelOpen] = useState(false);

  const addr =
    order &&
    (currentUser?.addresses?.find((a) => a.id === order.addressId) ||
      seedAddresses.find((a) => a.id === order.addressId));

  if (!order || order.userId !== currentUser?.id) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-vault-text-secondary">Order not found.</p>
        <Link to="/orders" className="mt-4 inline-block text-vault-accent">
          Back to orders
        </Link>
      </div>
    );
  }

  const canCancel = ['PENDING_PAYMENT', 'PAID', 'PACKED'].includes(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <Link to="/orders" className="text-sm text-vault-accent hover:underline">
        ← Orders
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-wide">
            {formatOrderNumber(order.orderNumber)}
          </h1>
          <p className="mt-1 text-sm text-vault-text-secondary">
            {formatDate(order.placedAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
        <h2 className="text-xs font-bold uppercase text-vault-muted">Progress</h2>
        <div className="mt-3">
          <OrderStatusStepper status={order.status} />
        </div>
      </div>

      <div className="mt-8">
        <h2 className="font-display text-xl tracking-wide">Items</h2>
        <ul className="mt-4 space-y-3">
          {order.items.map((i) => (
            <li
              key={i.sizeVariantId}
              className="flex gap-4 rounded-lg border border-vault-border p-3"
            >
              <img
                src={i.productSnapshot.imageUrl}
                alt=""
                className="h-20 w-20 rounded object-cover"
              />
              <div>
                <p className="font-medium">{i.productSnapshot.model}</p>
                <p className="text-sm text-vault-text-secondary">
                  {i.sizeLabel} × {i.qty}
                </p>
                <p className="font-mono text-sm">{formatPrice(i.unitPrice * i.qty)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {addr && (
        <div className="mt-8 rounded-xl border border-vault-border bg-vault-bg-secondary p-4">
          <h2 className="font-display text-lg tracking-wide">Shipping address</h2>
          <p className="mt-2 text-sm text-vault-text-secondary">
            {addr.recipientName}, {addr.phone}
            <br />
            {addr.street}, {addr.barangay}, {addr.city}, {addr.province} {addr.zipCode}
          </p>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
        <h2 className="font-display text-lg tracking-wide">Payment</h2>
        <p className="mt-2 text-sm text-vault-text-secondary">
          Provider: {order.paymentProvider}
          <br />
          Reference: {order.paymentReference || '—'}
          <br />
          Status: {order.paymentStatus}
        </p>
      </div>

      {(order.status === 'SHIPPED' || order.status === 'DELIVERED') &&
        order.shipment && (
          <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
            <h2 className="font-display text-lg tracking-wide">Shipment</h2>
            <p className="mt-2 text-sm text-vault-text-secondary">
              {order.shipment.courier} — {order.shipment.trackingNumber}
              <br />
              Shipped {formatDate(order.shipment.shippedAt)}
            </p>
          </div>
        )}

      {canCancel && (
        <Button
          variant="danger"
          className="mt-10"
          onClick={() => setCancelOpen(true)}
        >
          Cancel Order
        </Button>
      )}

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel order?">
        <p className="text-sm text-vault-text-secondary">
          This will cancel order {formatOrderNumber(order.orderNumber)}.
        </p>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" onClick={() => setCancelOpen(false)}>
            Keep order
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              cancelOrder(order.id);
              setCancelOpen(false);
            }}
          >
            Confirm cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
