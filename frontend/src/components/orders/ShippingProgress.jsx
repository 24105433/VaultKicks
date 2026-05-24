const STEPS = [
  { key: 'PAID', label: 'Paid' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

const FULFILLMENT_STATUSES = new Set(['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED']);

function stepState(stepIndex, status) {
  if (status === 'DELIVERED') {
    return 'completed';
  }
  const currentIndex = { PAID: 0, PROCESSING: 1, SHIPPED: 2 }[status];
  if (stepIndex < currentIndex) return 'completed';
  if (stepIndex === currentIndex) return 'current';
  return 'pending';
}

function StepNode({ state }) {
  if (state === 'completed') {
    return (
      <span
        className="flex h-8 w-8 items-center justify-center rounded-full bg-success text-white text-sm font-semibold"
        aria-hidden="true"
      >
        ✓
      </span>
    );
  }
  if (state === 'current') {
    return (
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-teal bg-white"
        aria-hidden="true"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-teal" />
      </span>
    );
  }
  return (
    <span
      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-cream-border bg-cream"
      aria-hidden="true"
    />
  );
}

function Connector({ filled }) {
  return (
    <div
      className={`mx-2 mt-4 h-0.5 flex-1 min-w-[1rem] ${
        filled ? 'bg-success' : 'bg-cream-border'
      }`}
      aria-hidden="true"
    />
  );
}

export default function ShippingProgress({ status, cancelledAt }) {
  if (status === 'CANCELLED') {
    const formatted = cancelledAt
      ? new Date(cancelledAt).toLocaleString()
      : '—';
    return (
      <div
        className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3"
        role="status"
      >
        <p className="text-sm font-medium text-danger">
          Order cancelled on {formatted}
        </p>
      </div>
    );
  }

  if (!FULFILLMENT_STATUSES.has(status)) {
    return null;
  }

  return (
    <nav className="mb-6" aria-label="Shipping progress">
      <ol className="flex items-start list-none p-0 m-0">
        {STEPS.map((step, index) => {
          const state = stepState(index, status);
          const isLast = index === STEPS.length - 1;
          const connectorFilled = stepState(index, status) === 'completed';

          return (
            <li
              key={step.key}
              className={`flex flex-1 items-start ${isLast ? '' : ''}`}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <div className="flex flex-col items-center flex-shrink-0 min-w-[4.5rem]">
                <StepNode state={state} />
                <span
                  className={`mt-2 text-xs text-center ${
                    state === 'current'
                      ? 'font-semibold text-teal'
                      : state === 'completed'
                        ? 'font-medium text-success'
                        : 'text-ink-soft'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {!isLast && (
                <Connector filled={connectorFilled} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
