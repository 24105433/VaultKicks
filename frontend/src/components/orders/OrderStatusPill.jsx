const STYLES = {
  PAID: 'bg-green-950 border-green-800 text-green-300',
  PENDING_PAYMENT: 'bg-amber-950 border-amber-800 text-amber-300',
  FAILED: 'bg-red-950 border-red-800 text-red-300',
  EXPIRED: 'bg-neutral-800 border-neutral-700 text-neutral-400',
  CANCELLED: 'bg-neutral-800 border-neutral-700 text-neutral-400',
};

const LABELS = {
  PAID: 'Paid',
  PENDING_PAYMENT: 'Pending payment',
  FAILED: 'Payment failed',
  EXPIRED: 'Reservation expired',
  CANCELLED: 'Cancelled',
};

export default function OrderStatusPill({ status }) {
  const classes = STYLES[status] || 'bg-neutral-800 border-neutral-700 text-neutral-400';
  const label = LABELS[status] || status;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}
