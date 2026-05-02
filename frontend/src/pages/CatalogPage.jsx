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
    return <p className="text-neutral-400">Loading products...</p>;
  }

  if (error) {
    return (
      <div className="bg-red-950 border border-red-900 rounded-md p-6">
        <p className="font-semibold text-red-300">Error loading products</p>
        <p className="text-sm text-red-400 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Catalog</h1>
      <p className="text-sm text-neutral-400 mb-8">
        {products.length} verified product{products.length === 1 ? '' : 's'}
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((p) => (
          <div
            key={p.id}
            className="bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden hover:border-neutral-700 transition-colors"
          >
            {p.primaryImageUrl && (
              <div className="aspect-[4/3] bg-neutral-800">
                <img
                  src={p.primaryImageUrl}
                  alt={`${p.brand} ${p.model}`}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-5">
              <p className="text-xs uppercase tracking-wider text-neutral-500 mb-1">
                {p.brand}
              </p>
              <h2 className="font-semibold text-lg leading-tight mb-1">{p.model}</h2>
              <p className="text-sm text-neutral-400 mb-4">{p.colorway}</p>
              <p className="text-xl font-bold mb-2">
                ₱{Number(p.basePrice).toLocaleString()}
              </p>
              <p className="text-xs text-neutral-500">SKU: {p.sku}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
