const ALL_SIZES = [
  'US 6', 'US 6.5', 'US 7', 'US 7.5', 'US 8', 'US 8.5',
  'US 9', 'US 9.5', 'US 10', 'US 10.5', 'US 11', 'US 11.5',
  'US 12', 'US 12.5', 'US 13', 'US 13.5', 'US 14',
];

const DEFAULT_STOCK = 5;

export default function SizeVariantInput({ value, onChange }) {
  const usedSizes = new Set(value.map((v) => v.sizeLabel));
  const allSizesUsed = usedSizes.size >= ALL_SIZES.length;

  const handleSizeChange = (idx, newSize) => {
    const next = [...value];
    next[idx] = { ...next[idx], sizeLabel: newSize };
    onChange(next);
  };

  const handleStockChange = (idx, newStock) => {
    const next = [...value];
    next[idx] = { ...next[idx], stockOnHand: newStock };
    onChange(next);
  };

  const handleAdd = () => {
    const firstUnused = ALL_SIZES.find((s) => !usedSizes.has(s));
    if (!firstUnused) return;
    onChange([...value, { sizeLabel: firstUnused, stockOnHand: DEFAULT_STOCK }]);
  };

  const handleRemove = (idx) => {
    if (value.length <= 1) return;
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-ink">Size variants</label>
        <span className="text-xs text-ink-soft">At least one required</span>
      </div>

      {value.map((variant, idx) => (
        <div key={idx} className="flex gap-3 items-start bg-cream-dark border border-cream-border rounded-md p-3">
          <div className="flex-1">
            <label className="block text-xs uppercase text-ink-soft mb-1">Size</label>
            <select
              value={variant.sizeLabel}
              onChange={(e) => handleSizeChange(idx, e.target.value)}
              className="input-field"
            >
              {ALL_SIZES.map((s) => {
                const isUsedByOther = value.some((v, i) => i !== idx && v.sizeLabel === s);
                return (
                  <option key={s} value={s} disabled={isUsedByOther}>
                    {s}{isUsedByOther ? ' (already added)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs uppercase text-ink-soft mb-1">Stock on hand</label>
            <input
              type="number"
              min="0"
              value={variant.stockOnHand}
              onChange={(e) => handleStockChange(idx, parseInt(e.target.value, 10) || 0)}
              className="input-field"
            />
          </div>

          <div className="pt-6">
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              disabled={value.length <= 1}
              className="text-danger hover:text-danger/80 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Remove
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={handleAdd}
        disabled={allSizesUsed}
        className="btn-secondary text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {allSizesUsed ? 'All sizes added' : '+ Add size'}
      </button>
    </div>
  );
}
