import { useEffect, useState } from 'react';
import Modal from '../Modal.jsx';
import { updateColorway } from '../../api/admin.js';

export default function EditColorwayModal({ open, onClose, productId, colorway, onSaved }) {
  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (colorway && open) {
      setName(colorway.name || '');
      setBasePrice(colorway.basePrice != null ? String(colorway.basePrice) : '');
      setActive(!!colorway.active);
      setError(null);
      setFieldErrors({});
    }
  }, [colorway, open]);

  const handleClose = () => {
    if (!submitting) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!colorway) return;
    setError(null);
    setFieldErrors({});

    const errors = {};
    if (!name.trim()) errors.name = 'Name is required';
    const price = parseFloat(basePrice);
    if (!basePrice || Number.isNaN(price) || price < 0.01) {
      errors.basePrice = 'Base price must be at least ₱0.01';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await updateColorway(productId, colorway.id, {
        name: name.trim(),
        basePrice: price,
        active,
      });
      onClose();
      onSaved();
    } catch (err) {
      if (err.errorCode === 'CANNOT_DEACTIVATE_LAST_COLORWAY') {
        setError('Cannot deactivate the only active colorway.');
      } else if (err.errorCode === 'VALIDATION_FAILED' && Array.isArray(err.fieldErrors)) {
        const map = {};
        for (const fe of err.fieldErrors) {
          map[fe.field] = fe.message;
        }
        setFieldErrors(map);
      } else {
        setError(err.message || 'Could not save changes');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!colorway) return null;

  return (
    <Modal open={open} onClose={handleClose} title="Edit colorway">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">SKU</label>
          <input
            type="text"
            value={colorway.sku}
            disabled
            className="input-field opacity-60 cursor-not-allowed"
          />
          <p className="text-xs text-ink-soft mt-1">SKU cannot be changed.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFieldErrors((f) => ({ ...f, name: undefined }));
            }}
            disabled={submitting}
            maxLength={150}
            className="input-field"
          />
          {fieldErrors.name && <p className="text-xs text-danger mt-1">{fieldErrors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Base price (₱) *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={basePrice}
            onChange={(e) => {
              setBasePrice(e.target.value);
              setFieldErrors((f) => ({ ...f, basePrice: undefined }));
            }}
            disabled={submitting}
            className="input-field"
          />
          {fieldErrors.basePrice && <p className="text-xs text-danger mt-1">{fieldErrors.basePrice}</p>}
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            disabled={submitting}
            className="rounded border-cream-border"
          />
          <span className="text-sm text-ink">Active (visible in customer catalog when verified)</span>
        </label>

        {error && (
          <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={handleClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
