import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProductStore } from '../../stores/productStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { VerificationStatusBadge } from '../../components/ui/Badge.jsx';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore.js';

export function AdminVerificationPage() {
  const products = useProductStore((s) => s.products);
  const setVerification = useProductStore((s) => s.setVerification);
  const [tab, setTab] = useState('PENDING');
  const [rejectModal, setRejectModal] = useState(null);
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { reason: '' },
  });

  const pending = products.filter(
    (p) => p.verificationStatus === 'PENDING_VERIFICATION'
  );
  const verified = products.filter(
    (p) => p.verificationStatus === 'AUTHENTIC_VERIFIED'
  );
  const rejected = products.filter((p) => p.verificationStatus === 'REJECTED');

  const onReject = handleSubmit((data) => {
    if (!rejectModal) return;
    setVerification(rejectModal.id, 'REJECTED', {
      rejectionReason: data.reason,
      active: false,
    });
    toast('Product rejected.', 'error');
    setRejectModal(null);
    reset();
  });

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide text-vault-text">
        Verification
      </h1>
      <div className="mt-6 flex gap-2 border-b border-vault-border">
        {[
          { id: 'PENDING', label: 'Pending' },
          { id: 'VERIFIED', label: 'Verified' },
          { id: 'REJECTED', label: 'Rejected' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.id
                ? 'border-vault-accent text-vault-accent'
                : 'border-transparent text-vault-text-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'PENDING' && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {pending.map((p) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                className="rounded-xl border border-vault-border bg-vault-card p-4"
              >
                <img
                  src={p.images[0]?.imageUrl}
                  alt=""
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <p className="mt-2 text-xs font-semibold uppercase text-vault-accent">
                  {p.brand}
                </p>
                <p className="font-medium line-clamp-2">{p.model}</p>
                <p className="mt-1 font-mono text-xs text-vault-muted">{p.sku}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    className="bg-vault-success text-white hover:bg-green-600"
                    onClick={() => {
                      setVerification(p.id, 'AUTHENTIC_VERIFIED', {
                        active: true,
                        rejectionReason: undefined,
                      });
                      toast('Product verified and now purchasable', 'success');
                    }}
                  >
                    Mark Authentic ✓
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => setRejectModal(p)}
                  >
                    Reject ✗
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {tab === 'VERIFIED' && (
        <ul className="mt-8 space-y-2">
          {verified.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-vault-border bg-vault-card p-3 text-sm"
            >
              <span>
                {p.brand} — {p.model}
              </span>
              <VerificationStatusBadge status="AUTHENTIC_VERIFIED" />
            </li>
          ))}
        </ul>
      )}

      {tab === 'REJECTED' && (
        <ul className="mt-8 space-y-3">
          {rejected.map((p) => (
            <li
              key={p.id}
              className="rounded-lg border border-vault-border bg-vault-card p-4 text-sm"
            >
              <p className="font-medium">
                {p.brand} — {p.model}
              </p>
              <p className="mt-1 text-xs text-vault-muted">{p.sku}</p>
              <p className="mt-2 text-vault-text-secondary">
                {p.rejectionReason || 'No reason recorded.'}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!rejectModal}
        onClose={() => setRejectModal(null)}
        title="Rejection reason"
      >
        <form onSubmit={onReject}>
          <textarea
            {...register('reason', { required: true })}
            rows={3}
            className="w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
            placeholder="Explain why this listing was rejected…"
          />
          <div className="mt-4 flex gap-2">
            <Button type="submit">Confirm reject</Button>
            <Button type="button" variant="secondary" onClick={() => setRejectModal(null)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
