import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listAdminProducts, deactivateAdminProduct } from '../../api/admin.js';
import { formatPeso } from '../../utils/formatters.js';
import AdminProductStatusPill from '../../components/admin/AdminProductStatusPill.jsx';

/** Large page size so the admin list can filter client-side without a search API. */
const FETCH_SIZE = 500;

const SEARCH_PLACEHOLDER = 'Search by brand, model, SKU, or colorway...';

const TABS = [
  { id: 'all', label: 'All', filter: () => true },
  { id: 'pending', label: 'Pending', filter: (p) => p.verificationStatus === 'PENDING' },
  { id: 'verified', label: 'Verified', filter: (p) => p.verificationStatus === 'AUTHENTIC_VERIFIED' },
  { id: 'rejected', label: 'Rejected', filter: (p) => p.verificationStatus === 'REJECTED' },
];

const CONDITION_LABELS = {
  NEW: 'New',
  LIKE_NEW: 'Like New',
  GENTLY_USED: 'Gently Used',
};

function adminProductMatchesQuery(product, queryLower) {
  if (!queryLower) return true;
  const chunks = [
    product.brand,
    product.model,
    product.description,
    ...(product.colorways || []).flatMap((cw) => [cw.name, cw.sku]),
  ];
  for (const c of chunks) {
    if (c != null && String(c).toLowerCase().includes(queryLower)) return true;
  }
  return false;
}

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => setSearchQuery(searchInput), 150);
    return () => clearTimeout(id);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listAdminProducts({ page: 0, size: FETCH_SIZE });
      setProducts(response.content);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const tabFiltered = useMemo(() => {
    const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
    return products.filter(tab.filter);
  }, [products, activeTab]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabFiltered;
    return tabFiltered.filter((p) => adminProductMatchesQuery(p, q));
  }, [tabFiltered, searchQuery]);

  const clearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
  };

  const handleDeactivate = async (id) => {
    setDeactivating(id);
    try {
      await deactivateAdminProduct(id);
      await load();
      setConfirmingDeactivate(null);
    } catch (e) {
      setError(e);
    } finally {
      setDeactivating(null);
    }
  };

  const showSearchNoResults =
    !loading &&
    products.length > 0 &&
    tabFiltered.length > 0 &&
    filteredProducts.length === 0 &&
    searchQuery.trim().length > 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">
          + New product
        </Link>
      </div>

      <div className="relative mb-6 max-w-3xl">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              clearSearch();
            }
          }}
          placeholder={SEARCH_PLACEHOLDER}
          disabled={loading}
          aria-label="Search products"
          className="input-field pr-10"
        />
        {searchInput ? (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-ink-soft hover:text-ink hover:bg-cream-dark transition-colors"
            aria-label="Clear search"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden>
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        ) : null}
      </div>

      <div className="border-b border-cream-border mb-6">
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-ink border-ink'
                  : 'text-ink-soft hover:text-ink border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-danger-soft border border-danger/30 rounded-md p-4 mb-6">
          <p className="text-sm text-danger">
            {error.status} {error.errorCode}: {error.message || 'Unknown error'}
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-ink-soft">Loading products…</p>
      ) : showSearchNoResults ? (
        <div className="py-16 text-center">
          <p className="text-ink-soft">
            No products match &apos;{searchQuery.trim()}&apos;. Try a different search.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        products.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="text-xl font-bold mb-2">No products yet</h2>
            <p className="text-ink-soft mb-6">Create your first product to get started.</p>
            <Link to="/admin/products/new" className="btn-primary">+ New product</Link>
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-ink-soft">No products match the current filter.</p>
          </div>
        )
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const totalStock = (product.sizeVariants || [])
              .filter((v) => v.active)
              .reduce((sum, v) => sum + (v.availableStock ?? 0), 0);
            const variantCount = (product.sizeVariants || []).filter((v) => v.active).length;
            const isConfirming = confirmingDeactivate === product.id;
            const isBusy = deactivating === product.id;

            return (
              <div
                key={product.id}
                className={`bg-white border rounded-lg p-5 ${
                  !product.active ? 'opacity-60 border-cream-border' : 'border-cream-border'
                }`}
              >
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <p className="text-xs uppercase tracking-wider text-ink-soft">{product.sku}</p>
                      <span className="inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium bg-cream-dark border-cream-border text-ink">
                        {CONDITION_LABELS[product.condition] || product.condition}
                      </span>
                      <AdminProductStatusPill status={product.verificationStatus} />
                      {!product.active && (
                        <span className="inline-flex items-center px-2 py-0.5 bg-cream-dark border border-cream-border rounded text-xs text-ink-soft">
                          Deactivated
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-base">
                      {product.brand} {product.model}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {product.colorway || '—'}
                    </p>
                    <p className="text-sm text-ink-soft mt-1">
                      {variantCount} variant{variantCount === 1 ? '' : 's'}, {totalStock} in stock
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-lg">{formatPeso(product.basePrice)}</p>
                    <p className="text-xs text-ink-soft mt-1">
                      Updated {new Date(product.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDeactivate(product.id)}
                        disabled={isBusy}
                        className="bg-danger hover:bg-danger/90 text-white px-3 py-1.5 rounded transition-colors text-xs"
                      >
                        {isBusy ? 'Deactivating…' : 'Yes, deactivate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDeactivate(null)}
                        disabled={isBusy}
                        className="text-ink-soft hover:text-ink px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/products/${product.id}/edit`)}
                        className="text-ink-soft hover:text-ink"
                      >
                        Edit
                      </button>
                      {product.active && (
                        <button
                          type="button"
                          onClick={() => setConfirmingDeactivate(product.id)}
                          className="text-danger hover:text-danger/80 ml-auto"
                        >
                          Deactivate
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
