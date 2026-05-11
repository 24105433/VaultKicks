/**
 * Horizontal colorway thumbnail strip (customer product detail).
 * Hidden when there is only one active colorway.
 */
export default function ProductDetailColorwayPicker({ colorways, selectedId, onSelect }) {
  if (!colorways || colorways.length <= 1) return null;

  return (
    <div className="mb-6" data-testid="colorway-picker">
      <p className="text-sm font-medium text-ink mb-3">Color</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {colorways.map((cw) => {
          const thumb = cw.imageUrls?.[0];
          const isSelected = cw.id === selectedId;
          return (
            <button
              key={cw.id}
              type="button"
              title={cw.name}
              aria-label={cw.name}
              aria-pressed={isSelected}
              onClick={() => onSelect(cw)}
              className={`shrink-0 w-16 h-16 rounded-md overflow-hidden border transition-colors bg-white ${
                isSelected
                  ? 'border-teal bg-teal-soft'
                  : 'border-cream-border hover:border-ink-soft'
              }`}
            >
              {thumb ? (
                <img src={thumb} alt={cw.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-ink-faint px-1 text-center leading-tight">
                  {cw.name}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
