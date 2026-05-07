import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createAdminProduct } from '../../api/admin.js';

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
    if (!form.basePrice || parseFloat(form.basePrice) < 0) {
      errors.basePrice = 'Valid base price is required';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminProduct({
        sku: form.sku.trim(),
        brand: form.brand.trim(),
        model: form.model.trim(),
        colorway: form.colorway.trim() || null,
        description: form.description.trim() || null,
        condition: form.condition,
        basePrice: parseFloat(form.basePrice),
      });
      navigate(`/admin/products/${created.id}/edit`);
    } catch (e) {
      if (e.errorCode === 'VALIDATION_FAILED' && Array.isArray(e.fieldErrors)) {
        const map = {};
        for (const fe of e.fieldErrors) {
          map[fe.field] = fe.message;
        }
        setFieldErrors(map);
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
      <Link to="/admin/products" className="text-sm text-neutral-400 hover:text-white mb-4 inline-block">
        ← Back to products
      </Link>
      <h1 className="text-3xl font-bold mb-2">New product</h1>
      <p className="text-sm text-neutral-400 mb-8">
        Create the basic record. Add size variants and images on the next page.
      </p>

      {error && (
        <p className="text-sm text-red-400 bg-red-950 border border-red-900 rounded px-4 py-3 mb-6">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 bg-neutral-900 border border-neutral-800 rounded-lg p-6">
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">SKU *</label>
          <input
            type="text"
            value={form.sku}
            onChange={handleChange('sku')}
            disabled={submitting}
            maxLength={50}
            placeholder="e.g. NK-AJ1-RB"
            className="input-field"
          />
          {fieldErrors.sku && <p className="text-xs text-red-400 mt-1">{fieldErrors.sku}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">Brand *</label>
            <input
              type="text"
              value={form.brand}
              onChange={handleChange('brand')}
              disabled={submitting}
              maxLength={100}
              placeholder="Nike"
              className="input-field"
            />
            {fieldErrors.brand && <p className="text-xs text-red-400 mt-1">{fieldErrors.brand}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">Model *</label>
            <input
              type="text"
              value={form.model}
              onChange={handleChange('model')}
              disabled={submitting}
              maxLength={150}
              placeholder="Air Jordan 1 Retro High"
              className="input-field"
            />
            {fieldErrors.model && <p className="text-xs text-red-400 mt-1">{fieldErrors.model}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">Colorway</label>
          <input
            type="text"
            value={form.colorway}
            onChange={handleChange('colorway')}
            disabled={submitting}
            maxLength={150}
            placeholder="Chicago"
            className="input-field"
          />
          {fieldErrors.colorway && <p className="text-xs text-red-400 mt-1">{fieldErrors.colorway}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">Condition *</label>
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
            {fieldErrors.condition && <p className="text-xs text-red-400 mt-1">{fieldErrors.condition}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">Base price (₱) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.basePrice}
              onChange={handleChange('basePrice')}
              disabled={submitting}
              placeholder="8500"
              className="input-field"
            />
            {fieldErrors.basePrice && <p className="text-xs text-red-400 mt-1">{fieldErrors.basePrice}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={handleChange('description')}
            disabled={submitting}
            maxLength={5000}
            rows={4}
            placeholder="Optional. Up to 5000 characters."
            className="input-field resize-none"
          />
          {fieldErrors.description && <p className="text-xs text-red-400 mt-1">{fieldErrors.description}</p>}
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
