import { useEffect, useState } from 'react';
import { updateAdminProduct } from '../../api/admin.js';
import BrandSelector from './BrandSelector.jsx';

const CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GENTLY_USED', label: 'Gently Used' },
];

function deriveFormFromProduct(product) {
  return {
    brand: product.brand || '',
    model: product.model || '',
    colorway: product.colorway || '',
    description: product.description || '',
    condition: product.condition || 'NEW',
    basePrice: product.basePrice != null ? String(product.basePrice) : '',
  };
}

export default function ProductBasicForm({ product, onUpdated }) {
  const [form, setForm] = useState(() => deriveFormFromProduct(product));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedMessage, setSavedMessage] = useState(null);

  // Re-sync form when product is updated externally (e.g., after verify)
  useEffect(() => {
    setForm(deriveFormFromProduct(product));
  }, [product]);

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setFieldErrors((errs) => ({ ...errs, [field]: undefined }));
    setSavedMessage(null);
  };

  // Detect dirty state by comparing to product
  const isDirty = (() => {
    if (form.brand !== (product.brand || '')) return true;
    if (form.model !== (product.model || '')) return true;
    if (form.colorway !== (product.colorway || '')) return true;
    if (form.description !== (product.description || '')) return true;
    if (form.condition !== product.condition) return true;
    const currentBasePrice = product.basePrice != null ? String(product.basePrice) : '';
    if (form.basePrice !== currentBasePrice) return true;
    return false;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSavedMessage(null);

    // Client-side validation
    const errors = {};
    if (!form.brand.trim()) errors.brand = 'Brand is required';
    if (!form.model.trim()) errors.model = 'Model is required';
    if (!form.condition) errors.condition = 'Condition is required';
    if (!form.basePrice || parseFloat(form.basePrice) < 0) {
      errors.basePrice = 'Valid base price is required';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateAdminProduct(product.id, {
        brand: form.brand.trim(),
        model: form.model.trim(),
        colorway: form.colorway.trim() || null,
        description: form.description.trim() || null,
        condition: form.condition,
        basePrice: parseFloat(form.basePrice),
      });
      onUpdated(updated);
      setSavedMessage('Changes saved.');
    } catch (e) {
      if (e.errorCode === 'VALIDATION_FAILED' && Array.isArray(e.fieldErrors)) {
        const map = {};
        for (const fe of e.fieldErrors) {
          map[fe.field] = fe.message;
        }
        setFieldErrors(map);
      } else {
        setError(e.message || 'Could not save changes');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-cream-border rounded-lg p-6">
      <h2 className="font-semibold text-lg mb-1">Basic info</h2>
      <p className="text-sm text-ink-soft mb-5">
        SKU is set when creating the product and cannot be changed.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">SKU</label>
          <input
            type="text"
            value={product.sku}
            disabled
            className="input-field opacity-60 cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Brand *</label>
            <BrandSelector
              value={form.brand}
              onChange={(newValue) => {
                setForm((f) => ({ ...f, brand: newValue }));
                setFieldErrors((errs) => ({ ...errs, brand: undefined }));
                setSavedMessage(null);
              }}
              disabled={submitting}
            />
            {fieldErrors.brand && <p className="text-xs text-danger mt-1">{fieldErrors.brand}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Model *</label>
            <input
              type="text"
              value={form.model}
              onChange={handleChange('model')}
              disabled={submitting}
              maxLength={150}
              className="input-field"
            />
            {fieldErrors.model && <p className="text-xs text-danger mt-1">{fieldErrors.model}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Colorway</label>
          <input
            type="text"
            value={form.colorway}
            onChange={handleChange('colorway')}
            disabled={submitting}
            maxLength={150}
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Condition *</label>
            <select
              value={form.condition}
              onChange={handleChange('condition')}
              disabled={submitting}
              className="input-field"
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Base price (₱) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.basePrice}
              onChange={handleChange('basePrice')}
              disabled={submitting}
              className="input-field"
            />
            {fieldErrors.basePrice && <p className="text-xs text-danger mt-1">{fieldErrors.basePrice}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={handleChange('description')}
            disabled={submitting}
            maxLength={5000}
            rows={4}
            className="input-field resize-none"
          />
        </div>

        {error && (
          <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || !isDirty}
            className="btn-primary"
          >
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
          {savedMessage && (
            <p className="text-sm text-success">{savedMessage}</p>
          )}
        </div>
      </form>
    </div>
  );
}
