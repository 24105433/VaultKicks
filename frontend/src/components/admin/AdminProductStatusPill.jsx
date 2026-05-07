const STYLES = {
  AUTHENTIC_VERIFIED: 'bg-green-950 border-green-800 text-green-300',
  PENDING: 'bg-amber-950 border-amber-800 text-amber-300',
  REJECTED: 'bg-red-950 border-red-800 text-red-300',
};

const LABELS = {
  AUTHENTIC_VERIFIED: 'Verified',
  PENDING: 'Pending review',
  REJECTED: 'Rejected',
};

export default function AdminProductStatusPill({ status }) {
  const classes = STYLES[status] || 'bg-neutral-800 border-neutral-700 text-neutral-400';
  const label = LABELS[status] || status;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}
