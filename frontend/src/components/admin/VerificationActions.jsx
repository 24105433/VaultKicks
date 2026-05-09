import { useState } from 'react';
import { verifyProduct, rejectProduct } from '../../api/admin.js';
import Modal from '../Modal.jsx';

export default function VerificationActions({ product, onUpdated }) {
  const [verifying, setVerifying] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectNotes, setRejectNotes] = useState('');
  const [rejectSubmitting, setRejectSubmitting] = useState(false);
  const [rejectError, setRejectError] = useState(null);
  const [generalError, setGeneralError] = useState(null);

  const handleVerify = async () => {
    setVerifying(true);
    setGeneralError(null);
    try {
      const updated = await verifyProduct(product.id, '');
      onUpdated(updated);
    } catch (e) {
      setGeneralError(e.message || 'Could not verify product');
    } finally {
      setVerifying(false);
    }
  };

  const handleReject = async () => {
    if (!rejectNotes.trim()) {
      setRejectError('Rejection reason is required.');
      return;
    }
    setRejectSubmitting(true);
    setRejectError(null);
    try {
      const updated = await rejectProduct(product.id, rejectNotes.trim());
      onUpdated(updated);
      setRejectModalOpen(false);
      setRejectNotes('');
    } catch (e) {
      setRejectError(e.message || 'Could not reject product');
    } finally {
      setRejectSubmitting(false);
    }
  };

  // Banner content depends on current status
  const bannerContent = (() => {
    if (product.verificationStatus === 'PENDING') {
      return {
        bgClass: 'bg-warning-soft border-warning/30',
        textClass: 'text-warning',
        title: 'Pending verification',
        description: 'Review this product and decide whether to verify or reject it.',
        primaryButton: 'Verify product',
        primaryAction: handleVerify,
        primaryClass: 'bg-success hover:bg-success/90 text-white',
        secondaryButton: 'Reject',
        secondaryAction: () => setRejectModalOpen(true),
        secondaryClass: 'bg-danger hover:bg-danger/90 text-white',
      };
    }
    if (product.verificationStatus === 'AUTHENTIC_VERIFIED') {
      return {
        bgClass: 'bg-success-soft border-success/30',
        textClass: 'text-success',
        title: 'This product is verified',
        description: 'It is currently visible to customers in the catalog.',
        primaryButton: null,
        secondaryButton: 'Reject',
        secondaryAction: () => setRejectModalOpen(true),
        secondaryClass: 'bg-danger hover:bg-danger/90 text-white text-xs px-3 py-1.5',
      };
    }
    if (product.verificationStatus === 'REJECTED') {
      return {
        bgClass: 'bg-danger-soft border-danger/30',
        textClass: 'text-danger',
        title: 'This product was rejected',
        description: 'It is hidden from the catalog. Verify if you want to reverse this.',
        primaryButton: 'Verify product',
        primaryAction: handleVerify,
        primaryClass: 'bg-success hover:bg-success/90 text-white',
        secondaryButton: null,
      };
    }
    return null;
  })();

  if (!bannerContent) return null;

  return (
    <>
      <div className={`rounded-lg border p-5 ${bannerContent.bgClass}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className={`font-semibold ${bannerContent.textClass}`}>{bannerContent.title}</p>
            <p className={`text-sm ${bannerContent.textClass} opacity-80 mt-1`}>{bannerContent.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            {bannerContent.primaryButton && (
              <button
                type="button"
                onClick={bannerContent.primaryAction}
                disabled={verifying}
                className={`${bannerContent.primaryClass} px-4 py-2 rounded transition-colors text-sm font-medium`}
              >
                {verifying ? 'Verifying…' : bannerContent.primaryButton}
              </button>
            )}
            {bannerContent.secondaryButton && (
              <button
                type="button"
                onClick={bannerContent.secondaryAction}
                className={`${bannerContent.secondaryClass} rounded transition-colors font-medium ${
                  bannerContent.primaryButton ? 'px-4 py-2 text-sm' : ''
                }`}
              >
                {bannerContent.secondaryButton}
              </button>
            )}
          </div>
        </div>
        {generalError && (
          <p className="text-sm text-danger mt-3">{generalError}</p>
        )}
      </div>

      <Modal
        open={rejectModalOpen}
        onClose={() => !rejectSubmitting && setRejectModalOpen(false)}
        title="Reject product"
        maxWidth="max-w-xl"
      >
        <p className="text-sm text-ink-soft mb-4">
          Provide a reason for rejecting this product. The reason will be saved with the verification record.
        </p>
        <textarea
          value={rejectNotes}
          onChange={(e) => {
            setRejectNotes(e.target.value);
            setRejectError(null);
          }}
          disabled={rejectSubmitting}
          rows={5}
          maxLength={5000}
          placeholder="e.g. Suspected counterfeit based on stitching detail in image 3"
          className="input-field resize-none w-full"
        />
        {rejectError && (
          <p className="text-xs text-danger mt-1">{rejectError}</p>
        )}
        <div className="flex gap-3 mt-4">
          <button
            type="button"
            onClick={handleReject}
            disabled={rejectSubmitting}
            className="bg-danger hover:bg-danger/90 text-white px-4 py-2 rounded transition-colors text-sm font-medium"
          >
            {rejectSubmitting ? 'Rejecting…' : 'Confirm rejection'}
          </button>
          <button
            type="button"
            onClick={() => setRejectModalOpen(false)}
            disabled={rejectSubmitting}
            className="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </>
  );
}
