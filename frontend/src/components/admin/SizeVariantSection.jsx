import { useState } from 'react';
import { upsertSizeVariant, deactivateSizeVariant } from '../../api/admin.js';
import { formatPeso } from '../../utils/formatters.js';

function sizeLabelSortKey(label) {
  const match = label.match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : Infinity;
}

export default function SizeVariantSection({ productId, colorwayId, variants, onUpdated }) {
  const activeVariants = (variants || [])
    .filter((v) => v.active)
    .sort((a, b) => {
      const aKey = sizeLabelSortKey(a.sizeLabel);
      const bKey = sizeLabelSortKey(b.sizeLabel);
      if (aKey !== bKey) return aKey - bKey;
      return a.sizeLabel.localeCompare(b.sizeLabel);
    });

  if (!colorwayId) {
    return (
      <div className="bg-white border border-cream-border rounded-lg p-6">
        <h2 className="font-semibold text-lg mb-1">Size variants</h2>
        <p className="text-sm text-ink-soft">Select a colorway to manage variants.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-cream-border rounded-lg p-6">
      <h2 className="font-semibold text-lg mb-1">Size variants</h2>
      <p className="text-sm text-ink-soft mb-5">
        Add or update variants by size label. Each variant has its own stock and optional price override.
      </p>

      {activeVariants.length === 0 ? (
        <p className="text-sm text-ink-soft mb-6">No active variants. Add one below.</p>
      ) : (
        <div className="space-y-2 mb-6">
          {activeVariants.map((variant) => (
            <VariantRow
              key={variant.id}
              productId={productId}
              colorwayId={colorwayId}
              variant={variant}
              onUpdated={onUpdated}
            />
          ))}
        </div>
      )}

      <AddVariantForm
        productId={productId}
        colorwayId={colorwayId}
        existingLabels={activeVariants.map((v) => v.sizeLabel.toLowerCase())}
        onUpdated={onUpdated}
      />
    </div>
  );
}

function VariantRow({ productId, colorwayId, variant, onUpdated }) {
  const [stockOnHand, setStockOnHand] = useState(String(variant.stockOnHand));
  const [priceOverride, setPriceOverride] = useState(
    variant.priceOverride != null ? String(variant.priceOverride) : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const isDirty =
    stockOnHand !== String(variant.stockOnHand) ||
    priceOverride !== (variant.priceOverride != null ? String(variant.priceOverride) : '');

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await upsertSizeVariant(productId, colorwayId, {
        sizeLabel: variant.sizeLabel,
        stockOnHand: parseInt(stockOnHand, 10),
        priceOverride: priceOverride.trim() ? parseFloat(priceOverride) : null,
      });
      onUpdated(updated);
    } catch (e) {
      setError(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    setError(null);
    try {
      const updated = await deactivateSizeVariant(productId, colorwayId, variant.id);
      onUpdated(updated);
    } catch (e) {
      setError(e.message || 'Could not deactivate');
      setDeactivating(false);
    }
  };

  return (
    <div className="bg-cream-dark border border-cream-border rounded p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-shrink-0">
          <p className="text-xs uppercase tracking-wider text-ink-soft mb-1">Size</p>
          <p className="font-medium font-mono">{variant.sizeLabel}</p>
        </div>
        <div className="flex-1 min-w-[8rem]">
          <label className="block text-xs uppercase tracking-wider text-ink-soft mb-1">
            Stock on hand
          </label>
          <input
            type="number"
            min="0"
            value={stockOnHand}
            onChange={(e) => setStockOnHand(e.target.value)}
            disabled={saving || deactivating}
            className="input-field !py-1.5 text-sm"
          />
        </div>
        <div className="flex-1 min-w-[8rem]">
          <p className="text-xs uppercase tracking-wider text-ink-soft mb-1">Committed</p>
          <p className="text-sm text-ink-soft py-2">{variant.committedQty}</p>
        </div>
        <div className="flex-1 min-w-[8rem]">
          <p className="text-xs uppercase tracking-wider text-ink-soft mb-1">Available</p>
          <p className="text-sm text-ink py-2 font-medium">{variant.availableStock}</p>
        </div>
        <div className="flex-1 min-w-[10rem]">
          <label className="block text-xs uppercase tracking-wider text-ink-soft mb-1">
            Price override (₱)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={priceOverride}
            onChange={(e) => setPriceOverride(e.target.value)}
            disabled={saving || deactivating}
            placeholder="optional"
            className="input-field !py-1.5 text-sm"
          />
        </div>
        <div className="flex-shrink-0">
          <p className="text-xs uppercase tracking-wider text-ink-soft mb-1">Effective</p>
          <p className="text-sm font-semibold py-2">{formatPeso(variant.effectivePrice)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
        <button
          type="button"
          onClick={handleSave}
          disabled={!isDirty || saving || deactivating}
          className="btn-primary !px-3 !py-1.5 text-xs"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>

        {confirmingDeactivate ? (
          <>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={deactivating}
              className="bg-danger hover:bg-danger/90 text-white px-3 py-1.5 rounded transition-colors text-xs"
            >
              {deactivating ? 'Deactivating…' : 'Yes, deactivate'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDeactivate(false)}
              disabled={deactivating}
              className="text-ink-soft hover:text-ink px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDeactivate(true)}
            disabled={saving}
            className="text-danger hover:text-danger/80 ml-auto"
          >
            Deactivate
          </button>
        )}
      </div>

      {error && (
        <p className="text-xs text-danger mt-2">{error}</p>
      )}
    </div>
  );
}

function AddVariantForm({ productId, colorwayId, existingLabels, onUpdated }) {
  const [sizeLabel, setSizeLabel] = useState('');
  const [stockOnHand, setStockOnHand] = useState('');
  const [priceOverride, setPriceOverride] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const errors = {};
    const trimmedLabel = sizeLabel.trim();
    if (!trimmedLabel) {
      errors.sizeLabel = 'Required';
    } else if (existingLabels.includes(trimmedLabel.toLowerCase())) {
      errors.sizeLabel = 'This size already exists. Edit it in the row above.';
    }
    const stock = parseInt(stockOnHand, 10);
    if (isNaN(stock) || stock < 0) errors.stockOnHand = 'Must be 0 or higher';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await upsertSizeVariant(productId, colorwayId, {
        sizeLabel: trimmedLabel,
        stockOnHand: stock,
        priceOverride: priceOverride.trim() ? parseFloat(priceOverride) : null,
      });
      onUpdated(updated);
      setSizeLabel('');
      setStockOnHand('');
      setPriceOverride('');
    } catch (e) {
      setError(e.message || 'Could not add variant');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-cream-dark border border-dashed border-cream-border rounded p-4">
      <p className="text-sm font-medium mb-3">+ Add new size variant</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs uppercase tracking-wider text-ink-soft mb-1">
            Size label
          </label>
          <input
            type="text"
            value={sizeLabel}
            onChange={(e) => {
              setSizeLabel(e.target.value);
              setFieldErrors((errs) => ({ ...errs, sizeLabel: undefined }));
            }}
            disabled={submitting}
            maxLength={20}
            placeholder="e.g. US 9"
            className="input-field !py-1.5 text-sm"
          />
          {fieldErrors.sizeLabel && <p className="text-xs text-danger mt-1">{fieldErrors.sizeLabel}</p>}
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-ink-soft mb-1">
            Stock on hand
          </label>
          <input
            type="number"
            min="0"
            value={stockOnHand}
            onChange={(e) => {
              setStockOnHand(e.target.value);
              setFieldErrors((errs) => ({ ...errs, stockOnHand: undefined }));
            }}
            disabled={submitting}
            placeholder="5"
            className="input-field !py-1.5 text-sm"
          />
          {fieldErrors.stockOnHand && <p className="text-xs text-danger mt-1">{fieldErrors.stockOnHand}</p>}
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-ink-soft mb-1">
            Price override (₱)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={priceOverride}
            onChange={(e) => setPriceOverride(e.target.value)}
            disabled={submitting}
            placeholder="optional"
            className="input-field !py-1.5 text-sm"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-danger mt-3">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-secondary !px-3 !py-1.5 text-sm mt-3"
      >
        {submitting ? 'Adding…' : 'Add variant'}
      </button>
    </form>
  );
}
