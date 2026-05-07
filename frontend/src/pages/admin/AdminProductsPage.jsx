import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listAdminProducts, deactivateAdminProduct } from '../../api/admin.js';
import { formatPeso } from '../../utils/formatters.js';
import AdminProductStatusPill from '../../components/admin/AdminProductStatusPill.jsx';
import Pagination from '../../components/Pagination.jsx';

const PAGE_SIZE = 20;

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

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listAdminProducts({ page, size: PAGE_SIZE });
      setProducts(response.content);
      setTotalPages(response.totalPages);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page]);

  const filteredProducts = useMemo(() => {
    const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
    return products.filter(tab.filter);
  }, [products, activeTab]);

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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">
          + New product
        </Link>
      </div>

      <div className="border-b border-neutral-800 mb-6">
        <div className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-white border-white'
                  : 'text-neutral-400 hover:text-white border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-900 rounded-md p-4 mb-6">
          <p className="text-sm text-red-300">
            {error.status} {error.errorCode}: {error.message || 'Unknown error'}
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-neutral-400">Loading products…</p>
      ) : filteredProducts.length === 0 ? (
        products.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="text-xl font-bold mb-2">No products yet</h2>
            <p className="text-neutral-400 mb-6">Create your first product to get started.</p>
            <Link to="/admin/products/new" className="btn-primary">+ New product</Link>
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-neutral-400">No products match the current filter.</p>
          </div>
        )
      ) : (
        <>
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
                  className={`bg-neutral-900 border rounded-lg p-5 ${
                    !product.active ? 'opacity-60 border-neutral-900' : 'border-neutral-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="text-xs uppercase tracking-wider text-neutral-500">{product.sku}</p>
                        <span className="inline-flex items-center px-2.5 py-1 border rounded-full text-xs font-medium bg-neutral-800 border-neutral-700 text-neutral-300">
                          {CONDITION_LABELS[product.condition] || product.condition}
                        </span>
                        <AdminProductStatusPill status={product.verificationStatus} />
                        {!product.active && (
                          <span className="inline-flex items-center px-2 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-xs text-neutral-400">
                            Deactivated
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-base">
                        {product.brand} {product.model}
                      </p>
                      <p className="text-sm text-neutral-400">
                        {product.colorway || '—'}
                      </p>
                      <p className="text-sm text-neutral-400 mt-1">
                        {variantCount} variant{variantCount === 1 ? '' : 's'}, {totalStock} in stock
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-semibold text-lg">{formatPeso(product.basePrice)}</p>
                      <p className="text-xs text-neutral-500 mt-1">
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
                          className="bg-red-900 hover:bg-red-800 text-red-100 px-3 py-1.5 rounded transition-colors text-xs"
                        >
                          {isBusy ? 'Deactivating…' : 'Yes, deactivate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingDeactivate(null)}
                          disabled={isBusy}
                          className="text-neutral-400 hover:text-white px-3 py-1.5 text-xs"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/products/${product.id}/edit`)}
                          className="text-neutral-400 hover:text-white"
                        >
                          Edit
                        </button>
                        {product.active && (
                          <button
                            type="button"
                            onClick={() => setConfirmingDeactivate(product.id)}
                            className="text-red-400 hover:text-red-300 ml-auto"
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
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
