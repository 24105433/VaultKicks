const STEPS = [
  'PENDING_PAYMENT',
  'PAID',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
];

const LABELS = {
  PENDING_PAYMENT: 'Pending Payment',
  PAID: 'Paid',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
};

export function OrderStatusStepper({ status }) {
  if (status === 'CANCELLED') {
    return (
      <p className="text-sm font-medium text-vault-muted">Order cancelled</p>
    );
  }
  const idx = STEPS.indexOf(status);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
      {STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-1 font-medium ${
              i <= idx
                ? 'bg-vault-accent text-vault-bg'
                : 'bg-vault-card text-vault-muted border border-vault-border'
            }`}
          >
            {LABELS[s]}
          </span>
          {i < STEPS.length - 1 && (
            <span className="text-vault-muted hidden sm:inline">—</span>
          )}
        </div>
      ))}
    </div>
  );
}
