const BADGE_STYLES = {
  AUTHORIZED: 'bg-teal-soft border-teal/30 text-teal-dark',
  SUCCEEDED: 'bg-success-soft border-success/30 text-success',
  CANCELLED: 'bg-cream-dark border-cream-border text-ink-soft',
  FAILED: 'bg-danger-soft border-danger/30 text-danger',
  PENDING: 'bg-warning-soft border-warning/30 text-warning',
};

const BADGE_LABELS = {
  AUTHORIZED: 'Authorized',
  SUCCEEDED: 'Captured',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
  PENDING: 'Pending',
};

const AUTHORIZED_TOOLTIP =
  'Funds are held but not yet captured. Capture occurs after the 1-hour cancellation window closes.';

export function formatPaymentMethod(method) {
  switch (method) {
    case 'CREDIT_CARD':
      return 'Credit Card';
    case 'PAYMAYA':
      return 'PayMaya';
    case 'GCASH':
      return 'GCash';
    default:
      return method;
  }
}

export function getLatestPayment(payments) {
  if (!payments?.length) return null;
  return [...payments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];
}

function InfoTooltipIcon({ title }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-4 h-4 text-teal-dark cursor-help flex-shrink-0"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function PaymentStatusBadge({ status }) {
  const classes = BADGE_STYLES[status] || 'bg-cream-dark border-cream-border text-ink-soft';
  const label = BADGE_LABELS[status] || status;

  if (status === 'AUTHORIZED') {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
          {label}
        </span>
        <InfoTooltipIcon title={AUTHORIZED_TOOLTIP} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}

export function PaymentMethodLine({ paymentMethod }) {
  if (!paymentMethod) return null;
  return (
    <p className="text-sm text-ink-soft mt-1">
      Method: {formatPaymentMethod(paymentMethod)}
    </p>
  );
}
