import { useEffect, useState } from 'react';
import { getProducts } from '../api/catalog.js';

export default function CatalogPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getProducts({ page: 0, size: 20 })
      .then((page) => {
        if (cancelled) return;
        setProducts(page.content);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return <p className="p-8 text-gray-600">Loading products...</p>;
  }

  if (error) {
    return (
      <div className="p-8">
        <p className="font-semibold text-red-700">Error loading products</p>
        <p className="text-sm text-red-600 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
        <p className="text-xs text-gray-500 mt-3">
          Make sure the backend is running on http://localhost:8080.
        </p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-2">VaultKicks — Catalog</h1>
      <p className="text-sm text-gray-600 mb-6">
        Connected to backend. Showing {products.length} verified product
        {products.length === 1 ? '' : 's'}.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <div key={p.id} className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
            {p.primaryImageUrl && (
              <img
                src={p.primaryImageUrl}
                alt={`${p.brand} ${p.model}`}
                className="w-full h-48 object-cover rounded mb-3 bg-gray-100"
              />
            )}
            <p className="text-xs uppercase tracking-wide text-gray-500">{p.brand}</p>
            <h2 className="font-semibold text-lg leading-tight">{p.model}</h2>
            <p className="text-sm text-gray-600">{p.colorway}</p>
            <p className="mt-3 text-xl font-bold">
              ₱{Number(p.basePrice).toLocaleString()}
            </p>
            <p className="text-xs text-gray-400 mt-2">SKU: {p.sku}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
