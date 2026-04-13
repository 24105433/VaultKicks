import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useOrderStore } from '../../stores/orderStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { toast } from '../../stores/toastStore.js';
import { delay } from '../../utils/delay.js';

export function AdminShipmentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const order = useOrderStore((s) => s.getOrderById(orderId));
  const updateShipment = useOrderStore((s) => s.updateShipment);

  const today = new Date().toISOString().slice(0, 10);
  const { register, handleSubmit } = useForm({
    defaultValues: {
      courierName: 'J&T Express',
      trackingNumber: '',
      shippedAt: today,
    },
  });

  const onSubmit = handleSubmit(async (data) => {
    await delay(350);
    updateShipment(order.id, {
      courier: data.courierName,
      trackingNumber: data.trackingNumber,
      shippedAt: new Date(data.shippedAt).toISOString(),
    });
    toast('Order marked as shipped. Customer will be notified (demo).', 'success');
    navigate(`/admin/orders/${order.id}`);
  });

  if (!order) {
    return (
      <div className="py-16 text-center text-vault-text-secondary">Order not found.</div>
    );
  }

  if (order.status !== 'PACKED') {
    return (
      <div className="py-16 text-center">
        <p className="text-vault-text-secondary">
          Shipment can only be added when order is Packed.
        </p>
        <Link to={`/admin/orders/${order.id}`} className="mt-4 inline-block text-vault-accent">
          Back to order
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <Link
        to={`/admin/orders/${order.id}`}
        className="text-sm text-vault-accent hover:underline"
      >
        ← Order detail
      </Link>
      <h1 className="mt-4 font-display text-3xl tracking-wide">Shipment</h1>
      <p className="mt-1 font-mono text-sm text-vault-accent">{order.orderNumber}</p>

      <form
        onSubmit={onSubmit}
        className="mt-8 space-y-4 rounded-xl border border-vault-border bg-vault-card p-6"
      >
        <div>
          <label className="text-xs text-vault-muted">Courier name</label>
          <input
            {...register('courierName', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Tracking number</label>
          <input
            {...register('trackingNumber', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Shipped at</label>
          <input
            type="date"
            {...register('shippedAt', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit" className="w-full">
          Save & Mark Shipped
        </Button>
      </form>
    </div>
  );
}
