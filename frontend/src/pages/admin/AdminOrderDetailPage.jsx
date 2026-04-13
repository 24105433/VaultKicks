import { Link, useParams } from 'react-router-dom';
import { useOrderStore } from '../../stores/orderStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { addresses as seedAddresses } from '../../data/addresses.js';
import { OrderStatusStepper } from '../../components/OrderStatusStepper.jsx';
import { StatusBadge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { formatPrice, formatOrderNumber, formatDate } from '../../utils/formatters.js';

function nextAdminStatus(current) {
  if (current === 'PENDING_PAYMENT') return 'PAID';
  if (current === 'PAID') return 'PACKED';
  if (current === 'SHIPPED') return 'DELIVERED';
  return null;
}

export function AdminOrderDetailPage() {
  const { orderId } = useParams();
  const order = useOrderStore((s) => s.getOrderById(orderId));
  const updateOrderStatus = useOrderStore((s) => s.updateOrderStatus);
  const userPool = useAuthStore((s) => s.userPool);

  const custName = order
    ? (() => {
        const u = userPool.find((x) => x.id === order.userId);
        return u ? `${u.firstName} ${u.lastName}` : order.userId;
      })()
    : '';

  const addr = order && seedAddresses.find((a) => a.id === order.addressId);

  if (!order) {
    return (
      <div className="py-16 text-center text-vault-text-secondary">Order not found.</div>
    );
  }

  const next = nextAdminStatus(order.status);

  const onAdvance = (e) => {
    const v = e.target.value;
    if (!v) return;
    updateOrderStatus(order.id, v);
    e.target.value = '';
  };

  return (
    <div>
      <Link to="/admin/orders" className="text-sm text-vault-accent hover:underline">
        ← All orders
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-wide">
            {formatOrderNumber(order.orderNumber)}
          </h1>
          <p className="text-sm text-vault-text-secondary">{custName}</p>
          <p className="text-sm text-vault-text-secondary">
            {formatDate(order.placedAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-6 rounded-xl border border-vault-border bg-vault-card p-4">
        <h2 className="text-xs font-bold uppercase text-vault-muted">Progress</h2>
        <div className="mt-3">
          <OrderStatusStepper status={order.status} />
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-vault-accent/30 bg-vault-bg-secondary p-4">
        <h2 className="font-display text-lg tracking-wide text-vault-accent">
          Admin actions
        </h2>
        {order.status === 'PACKED' && (
          <div className="mt-3">
            <p className="text-sm text-vault-text-secondary">
              Shipment details are required before marking shipped.
            </p>
            <Link to={`/admin/orders/${order.id}/shipment`}>
              <Button className="mt-3">Add shipment & mark shipped</Button>
            </Link>
          </div>
        )}
        {next && order.status !== 'PACKED' && (
          <div className="mt-3">
            <label className="text-xs text-vault-muted">Advance to next status</label>
            <select
              defaultValue=""
              onChange={onAdvance}
              className="mt-1 block w-full max-w-xs rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
            >
              <option value="" disabled>
                Select…
              </option>
              <option value={next}>{next.replace(/_/g, ' ')}</option>
            </select>
          </div>
        )}
        {order.status === 'DELIVERED' && (
          <p className="mt-2 text-sm text-vault-muted">Final state reached.</p>
        )}
        {order.status === 'CANCELLED' && (
          <p className="mt-2 text-sm text-vault-muted">Order cancelled.</p>
        )}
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
        <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
          <h2 className="font-display text-lg tracking-wide">Shipping address</h2>
          <p className="mt-2 text-sm text-vault-text-secondary">
            {addr.recipientName}, {addr.phone}
            <br />
            {addr.street}, {addr.barangay}, {addr.city}
          </p>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
        <h2 className="font-display text-lg tracking-wide">Payment</h2>
        <p className="mt-2 text-sm text-vault-text-secondary">
          {order.paymentProvider} / {order.paymentReference || '—'} /{' '}
          {order.paymentStatus}
        </p>
      </div>

      {order.shipment && (
        <div className="mt-8 rounded-xl border border-vault-border bg-vault-card p-4">
          <h2 className="font-display text-lg tracking-wide">Shipment</h2>
          <p className="mt-2 text-sm">
            {order.shipment.courier} — {order.shipment.trackingNumber}
          </p>
        </div>
      )}
    </div>
  );
}
