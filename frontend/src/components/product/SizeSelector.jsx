import { formatPrice } from '../../utils/formatters.js';
import { effectiveVariantPrice } from '../../utils/productHelpers.js';

export function SizeSelector({
  product,
  selectedId,
  onSelect,
}) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
      {product.sizeVariants.map((v) => {
        const available = v.available && v.stockOnHand > 0;
        const selected = selectedId === v.id;
        const price = effectiveVariantPrice(product, v);
        const low = available && v.stockOnHand === 1;

        return (
          <div key={v.id} className="relative">
            <button
              type="button"
              disabled={!available}
              onClick={() => available && onSelect(v)}
              className={`relative w-full rounded-lg border px-2 py-2.5 text-center text-sm font-medium transition-colors ${
                !available
                  ? 'cursor-not-allowed border-vault-border bg-vault-bg opacity-50'
                  : selected
                    ? 'border-vault-accent bg-vault-accent text-vault-bg'
                    : 'border-vault-border bg-vault-card text-vault-text hover:border-vault-accent'
              }`}
            >
              {!available && (
                <span
                  className="pointer-events-none absolute inset-2 rotate-[-12deg] border-t border-vault-muted"
                  aria-hidden
                />
              )}
              <span className="block">{v.sizeLabel}</span>
              <span className="mt-0.5 block font-mono text-[10px] opacity-80">
                {formatPrice(price)}
              </span>
            </button>
            {low && available && (
              <p className="mt-1 text-center text-[10px] font-semibold text-vault-warning">
                Only 1 left!
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
