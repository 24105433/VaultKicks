import { useState } from 'react';
import Modal from '../Modal.jsx';
import SizeVariantInput from './SizeVariantInput.jsx';
import { createColorway } from '../../api/admin.js';

export default function AddColorwayModal({ open, onClose, productId, onCreated }) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [variants, setVariants] = useState([{ sizeLabel: 'US 9', stockOnHand: 5 }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const reset = () => {
    setSku('');
    setName('');
    setBasePrice('');
    setVariants([{ sizeLabel: 'US 9', stockOnHand: 5 }]);
    setError(null);
    setFieldErrors({});
  };

  const handleClose = () => {
    if (!submitting) {
      reset();
      onClose();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const errors = {};
    if (!sku.trim()) errors.sku = 'SKU is required';
    if (!name.trim()) errors.name = 'Name is required';
    const price = parseFloat(basePrice);
    if (!basePrice || Number.isNaN(price) || price < 0.01) {
      errors.basePrice = 'Base price must be at least ₱0.01';
    }
    if (!variants?.length) errors.variants = 'At least one size variant is required';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createColorway(productId, {
        sku: sku.trim(),
        name: name.trim(),
        basePrice: price,
        variants: variants.map((v) => ({
          sizeLabel: v.sizeLabel,
          stockOnHand: parseInt(v.stockOnHand, 10),
        })),
        images: [],
      });
      reset();
      onClose();
      onCreated(created);
    } catch (err) {
      if (err.errorCode === 'SKU_ALREADY_EXISTS') {
        setFieldErrors({ sku: 'SKU already exists. Choose a different one.' });
      } else if (err.errorCode === 'DUPLICATE_SIZE_LABEL') {
        setError(err.message || 'Each size can only appear once.');
      } else if (err.errorCode === 'VALIDATION_FAILED' && Array.isArray(err.fieldErrors)) {
        const map = {};
        for (const fe of err.fieldErrors) {
          map[fe.field] = fe.message;
        }
        setFieldErrors(map);
      } else {
        setError(err.message || 'Could not create colorway');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Add colorway" maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-ink-soft">
          SKU is permanent after creation. Set one variant row per size; you can add more sizes later.
        </p>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">SKU *</label>
          <input
            type="text"
            value={sku}
            onChange={(e) => {
              setSku(e.target.value);
              setFieldErrors((f) => ({ ...f, sku: undefined }));
            }}
            disabled={submitting}
            maxLength={50}
            className="input-field"
          />
          {fieldErrors.sku && <p className="text-xs text-danger mt-1">{fieldErrors.sku}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Colorway name *</label>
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

        <SizeVariantInput value={variants} onChange={setVariants} />
        {fieldErrors.variants && <p className="text-xs text-danger">{fieldErrors.variants}</p>}

        {error && (
          <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Creating…' : 'Create colorway'}
          </button>
          <button type="button" onClick={handleClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
