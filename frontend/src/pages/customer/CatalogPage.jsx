import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProductStore } from '../../stores/productStore.js';
import { ProductGrid } from '../../components/product/ProductGrid.jsx';
import { BRANDS, SIZE_OPTIONS, cheapestAvailablePrice } from '../../utils/productHelpers.js';
import { Button } from '../../components/ui/Button.jsx';

const CONDITIONS = [
  { value: 'BRAND_NEW', label: 'Brand New' },
  { value: 'USED_LIKE_NEW', label: 'Like New' },
  { value: 'USED_GOOD', label: 'Good' },
];

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name A–Z' },
];

export function CatalogPage() {
  const [searchParams] = useSearchParams();
  const brandParam = searchParams.get('brand');

  const products = useProductStore((s) => s.products);
  const base = useMemo(
    () =>
      products.filter(
        (p) =>
          p.verificationStatus === 'AUTHENTIC_VERIFIED' && p.active
      ),
    [products]
  );

  const [search, setSearch] = useState('');
  const [brands, setBrands] = useState(() =>
    brandParam && BRANDS.includes(brandParam) ? [brandParam] : []
  );
  const [conditions, setConditions] = useState([]);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(50000);
  const [sizes, setSizes] = useState([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount = useMemo(() => {
    let n = brands.length + conditions.length + sizes.length;
    if (minPrice > 0 || maxPrice < 50000) n += 1;
    if (inStockOnly) n += 1;
    return n;
  }, [brands, conditions, sizes, minPrice, maxPrice, inStockOnly]);

  const filtered = useMemo(() => {
    let list = base.filter((p) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const blob = `${p.brand} ${p.model} ${p.colorway}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      if (brands.length && !brands.includes(p.brand)) return false;
      if (conditions.length && !conditions.includes(p.condition)) return false;
      const cheap = cheapestAvailablePrice(p);
      if (cheap != null) {
        if (cheap < minPrice || cheap > maxPrice) return false;
      } else if (minPrice > 0) return false;

      if (sizes.length) {
        const ok = sizes.some((sz) =>
          p.sizeVariants.some(
            (v) => v.sizeLabel === sz && v.stockOnHand > 0 && v.available
          )
        );
        if (!ok) return false;
      }
      if (inStockOnly) {
        const has = p.sizeVariants.some((v) => v.stockOnHand > 0 && v.available);
        if (!has) return false;
      }
      return true;
    });

    if (sort === 'newest') {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    } else if (sort === 'price-asc') {
      list = [...list].sort(
        (a, b) =>
          (cheapestAvailablePrice(a) ?? Infinity) -
          (cheapestAvailablePrice(b) ?? Infinity)
      );
    } else if (sort === 'price-desc') {
      list = [...list].sort(
        (a, b) =>
          (cheapestAvailablePrice(b) ?? 0) - (cheapestAvailablePrice(a) ?? 0)
      );
    } else if (sort === 'name') {
      list = [...list].sort((a, b) => a.model.localeCompare(b.model));
    }
    return list;
  }, [
    base,
    search,
    brands,
    conditions,
    minPrice,
    maxPrice,
    sizes,
    inStockOnly,
    sort,
  ]);

  const toggle = (arr, v, set) => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const FilterPanel = ({ onClose } = {}) => (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-vault-muted">
          Brand
        </h3>
        <div className="mt-2 flex flex-col gap-2">
          {BRANDS.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={brands.includes(b)}
                onChange={() => toggle(brands, b, setBrands)}
                className="rounded border-vault-border bg-vault-bg text-vault-accent"
              />
              {b}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-vault-muted">
          Condition
        </h3>
        <div className="mt-2 flex flex-col gap-2">
          {CONDITIONS.map((c) => (
            <label key={c.value} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={conditions.includes(c.value)}
                onChange={() => toggle(conditions, c.value, setConditions)}
                className="rounded border-vault-border bg-vault-bg text-vault-accent"
              />
              {c.label}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-vault-muted">
          Price (₱)
        </h3>
        <div className="mt-3 space-y-2">
          <div className="flex justify-between text-xs text-vault-text-secondary">
            <span>₱{minPrice.toLocaleString()}</span>
            <span>₱{maxPrice.toLocaleString()}</span>
          </div>
          <label className="block text-[10px] text-vault-muted">Min</label>
          <input
            type="range"
            min={0}
            max={50000}
            step={500}
            value={minPrice}
            onChange={(e) => {
              const v = +e.target.value;
              setMinPrice(Math.min(v, maxPrice));
            }}
            className="w-full accent-vault-accent"
          />
          <label className="block text-[10px] text-vault-muted">Max</label>
          <input
            type="range"
            min={0}
            max={50000}
            step={500}
            value={maxPrice}
            onChange={(e) => {
              const v = +e.target.value;
              setMaxPrice(Math.max(v, minPrice));
            }}
            className="w-full accent-vault-accent"
          />
        </div>
      </div>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-vault-muted">
          Size
        </h3>
        <div className="mt-2 grid max-h-40 grid-cols-3 gap-1 overflow-y-auto text-xs">
          {SIZE_OPTIONS.map((sz) => (
            <label key={sz} className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={sizes.includes(sz)}
                onChange={() => toggle(sizes, sz, setSizes)}
                className="rounded border-vault-border bg-vault-bg text-vault-accent"
              />
              {sz.replace('US ', '')}
            </label>
          ))}
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="rounded border-vault-border bg-vault-bg text-vault-accent"
        />
        In stock only
      </label>
      {onClose && (
        <Button type="button" variant="secondary" className="w-full lg:hidden" onClick={onClose}>
          Done
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Catalog</h1>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 rounded-xl border border-vault-border bg-vault-card p-4">
            <FilterPanel />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="search"
              placeholder="Search brand, model, colorway…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-vault-border bg-vault-card px-4 py-2.5 text-sm text-vault-text placeholder:text-vault-muted focus:border-vault-accent focus:outline-none sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="relative rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm font-medium lg:hidden"
              >
                Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-vault-accent px-1 text-[10px] font-bold text-vault-bg">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text focus:border-vault-accent focus:outline-none"
              >
                {SORTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="mt-4 text-sm text-vault-text-secondary">
            Showing {filtered.length} of {base.length} products
          </p>

          <div className="mt-6">
            <ProductGrid products={filtered} />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 lg:hidden"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28 }}
              className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl border border-vault-border bg-vault-card p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-display text-xl">Filters</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="text-vault-text-secondary"
                >
                  Close
                </button>
              </div>
              <FilterPanel onClose={() => setMobileFiltersOpen(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
