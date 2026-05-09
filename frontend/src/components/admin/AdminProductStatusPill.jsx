const STYLES = {
  AUTHENTIC_VERIFIED: 'bg-success-soft border-success/30 text-success',
  PENDING: 'bg-warning-soft border-warning/30 text-warning',
  REJECTED: 'bg-danger-soft border-danger/30 text-danger',
};

const LABELS = {
  AUTHENTIC_VERIFIED: 'Verified',
  PENDING: 'Pending review',
  REJECTED: 'Rejected',
};

export default function AdminProductStatusPill({ status }) {
  const classes = STYLES[status] || 'bg-cream-dark border-cream-border text-ink-soft';
  const label = LABELS[status] || status;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}
