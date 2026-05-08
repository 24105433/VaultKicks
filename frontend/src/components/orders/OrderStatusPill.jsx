const STYLES = {
  PAID: 'bg-success-soft border-success/30 text-success',
  PENDING_PAYMENT: 'bg-warning-soft border-warning/30 text-warning',
  FAILED: 'bg-danger-soft border-danger/30 text-danger',
  EXPIRED: 'bg-cream-dark border-cream-border text-ink-soft',
  CANCELLED: 'bg-cream-dark border-cream-border text-ink-soft',
};

const LABELS = {
  PAID: 'Paid',
  PENDING_PAYMENT: 'Pending payment',
  FAILED: 'Payment failed',
  EXPIRED: 'Reservation expired',
  CANCELLED: 'Cancelled',
};

export default function OrderStatusPill({ status }) {
  const classes = STYLES[status] || 'bg-cream-dark border-cream-border text-ink-soft';
  const label = LABELS[status] || status;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}
