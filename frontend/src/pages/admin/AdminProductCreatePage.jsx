import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createAdminProduct } from '../../api/admin.js';
import BrandSelector from '../../components/admin/BrandSelector.jsx';
import SizeVariantInput from '../../components/admin/SizeVariantInput.jsx';

const CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GENTLY_USED', label: 'Gently Used' },
];

export default function AdminProductCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    sku: '',
    brand: '',
    model: '',
    colorway: '',
    description: '',
    condition: 'NEW',
    basePrice: '',
    variants: [{ sizeLabel: 'US 9', stockOnHand: 5 }],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setFieldErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const errors = {};
    if (!form.sku.trim()) errors.sku = 'SKU is required';
    if (!form.brand.trim()) errors.brand = 'Brand is required';
    if (!form.model.trim()) errors.model = 'Model is required';
    if (!form.condition) errors.condition = 'Condition is required';
    if (!form.basePrice || parseFloat(form.basePrice) < 0.01) {
      errors.basePrice = 'Base price must be at least ₱0.01';
    }
    if (!form.variants || form.variants.length === 0) {
      errors.variants = 'At least one size variant is required';
    }
    if (
      form.variants?.some(
        (v) =>
          v.stockOnHand === '' ||
          v.stockOnHand === null ||
          v.stockOnHand === undefined ||
          Number(v.stockOnHand) < 0
      )
    ) {
      errors.variants = 'Each variant must have a stock value of 0 or more';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminProduct({
        brand: form.brand.trim(),
        model: form.model.trim(),
        description: form.description.trim() || null,
        condition: form.condition,
        firstColorway: {
          sku: form.sku.trim(),
          name: (form.colorway.trim() || 'Default'),
          basePrice: parseFloat(form.basePrice),
          variants: form.variants.map((v) => ({
            sizeLabel: v.sizeLabel,
            stockOnHand: parseInt(v.stockOnHand, 10),
          })),
          images: [],
        },
      });
      navigate(`/admin/products/${created.id}/edit`);
    } catch (e) {
      if (e.errorCode === 'VALIDATION_FAILED' && Array.isArray(e.fieldErrors)) {
        const map = {};
        for (const fe of e.fieldErrors) {
          map[fe.field] = fe.message;
        }
        setFieldErrors(map);
      } else if (e.errorCode === 'DUPLICATE_SIZE_LABEL') {
        setError(e.message || 'Each size can only appear once.');
      } else if (e.message?.toLowerCase().includes('sku already exists')) {
        setFieldErrors({ sku: 'SKU already exists. Choose a different one.' });
      } else {
        setError(e.message || 'Could not create product');
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <Link to="/admin/products" className="text-sm text-ink-soft hover:text-ink mb-4 inline-block">
        ← Back to products
      </Link>
      <h1 className="text-3xl font-bold mb-2">New product</h1>
      <p className="text-sm text-ink-soft mb-8">
        Set brand, model, and condition for the product, then the first colorway (SKU, name, price, sizes).
        Upload images on the edit page after create.
      </p>

      {error && (
        <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-6">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-cream-border rounded-lg p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Brand *</label>
            <BrandSelector
              value={form.brand}
              onChange={(newValue) => {
                setForm((f) => ({ ...f, brand: newValue }));
                setFieldErrors((errs) => ({ ...errs, brand: undefined }));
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
              placeholder="Air Jordan 1 Retro High"
              className="input-field"
            />
            {fieldErrors.model && <p className="text-xs text-danger mt-1">{fieldErrors.model}</p>}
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
            placeholder="Optional. Up to 5000 characters."
            className="input-field resize-none"
          />
          {fieldErrors.description && <p className="text-xs text-danger mt-1">{fieldErrors.description}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Condition *</label>
          <select
            value={form.condition}
            onChange={handleChange('condition')}
            disabled={submitting}
            className="input-field max-w-xs"
          >
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          {fieldErrors.condition && <p className="text-xs text-danger mt-1">{fieldErrors.condition}</p>}
        </div>

        <p className="text-sm font-medium text-ink pt-4 border-t border-cream-border">First colorway</p>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">SKU *</label>
          <input
            type="text"
            value={form.sku}
            onChange={handleChange('sku')}
            disabled={submitting}
            maxLength={50}
            placeholder="e.g. NK-AJ1-RB"
            className="input-field"
          />
          {fieldErrors.sku && <p className="text-xs text-danger mt-1">{fieldErrors.sku}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Colorway name *</label>
          <input
            type="text"
            value={form.colorway}
            onChange={handleChange('colorway')}
            disabled={submitting}
            maxLength={150}
            placeholder="Chicago"
            className="input-field"
          />
          {fieldErrors.colorway && <p className="text-xs text-danger mt-1">{fieldErrors.colorway}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1">Base price (₱) *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={form.basePrice}
            onChange={handleChange('basePrice')}
            disabled={submitting}
            placeholder="8500"
            className="input-field max-w-xs"
          />
          {fieldErrors.basePrice && <p className="text-xs text-danger mt-1">{fieldErrors.basePrice}</p>}
        </div>

        <div>
          <SizeVariantInput
            value={form.variants}
            onChange={(newVariants) => {
              setForm((f) => ({ ...f, variants: newVariants }));
              setFieldErrors((errs) => ({ ...errs, variants: undefined }));
            }}
          />
          {fieldErrors.variants && <p className="text-xs text-danger mt-1">{fieldErrors.variants}</p>}
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Creating…' : 'Create product'}
          </button>
          <Link to="/admin/products" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
