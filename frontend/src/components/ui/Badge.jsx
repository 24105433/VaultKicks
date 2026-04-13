function MiniLock() {
  return (
    <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 17a2 2 0 100-4 2 2 0 000 4zm6-5V9a6 6 0 10-12 0v3H4v10h16V12h-2zM8 9a4 4 0 118 0v3H8V9z" />
    </svg>
  );
}

export function AuthenticityBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-vault-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-vault-bg ${className}`}
    >
      <MiniLock />
      Authentic Verified
    </span>
  );
}

const statusStyles = {
  PENDING_PAYMENT: 'bg-vault-warning/20 text-vault-warning border-vault-warning/40',
  PAID: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
  PACKED: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  SHIPPED: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
  DELIVERED: 'bg-vault-success/20 text-vault-success border-vault-success/40',
  CANCELLED: 'bg-vault-muted/30 text-vault-text-secondary border-vault-border',
};

const statusLabels = {
  PENDING_PAYMENT: 'Pending Payment',
  PAID: 'Paid',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export function StatusBadge({ status }) {
  const cls = statusStyles[status] || statusStyles.CANCELLED;
  return (
    <span
      className={`inline-flex rounded border px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {statusLabels[status] || status}
    </span>
  );
}

export function StockBadge({ soldOut, lowStock }) {
  if (soldOut) {
    return (
      <span className="rounded bg-vault-muted/40 px-2 py-0.5 text-[10px] font-semibold uppercase text-vault-text-secondary">
        Sold out
      </span>
    );
  }
  if (lowStock) {
    return (
      <span className="rounded bg-vault-warning/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-vault-warning">
        Low stock
      </span>
    );
  }
  return null;
}

export function VerificationStatusBadge({ status }) {
  const map = {
    AUTHENTIC_VERIFIED: 'text-vault-success border-vault-success/40 bg-vault-success/10',
    PENDING_VERIFICATION: 'text-vault-warning border-vault-warning/40 bg-vault-warning/10',
    REJECTED: 'text-vault-danger border-vault-danger/40 bg-vault-danger/10',
  };
  const labels = {
    AUTHENTIC_VERIFIED: 'Verified',
    PENDING_VERIFICATION: 'Pending',
    REJECTED: 'Rejected',
  };
  return (
    <span
      className={`inline-flex rounded border px-2 py-0.5 text-xs font-medium ${map[status]}`}
    >
      {labels[status]}
    </span>
  );
}
