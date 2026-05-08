import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/catalog.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductCardSkeleton from '../components/ProductCardSkeleton.jsx';
import Pagination from '../components/Pagination.jsx';

const PAGE_SIZE = 20;

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const brandFilter = searchParams.get('brand') || '';
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search input — local immediate state. Debounced into searchQuery.
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Debounce: 300ms after the user stops typing, push searchInput → searchQuery.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(0); // reset to first page on new search
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProducts({
      page,
      size: PAGE_SIZE,
      q: searchQuery || undefined,
      brand: brandFilter || undefined,
    })
      .then((response) => {
        if (cancelled) return;
        setProducts(response.content);
        setTotalPages(response.totalPages);
        setTotalElements(response.totalElements);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page, searchQuery, brandFilter]);

  useEffect(() => {
    setPage(0);
  }, [brandFilter]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1 text-ink">Catalog</h1>
          {!loading && !error && (
            <p className="text-sm text-ink-soft">
              {totalElements} verified product{totalElements === 1 ? '' : 's'}
              {searchQuery && ` matching "${searchQuery}"`}
            </p>
          )}
        </div>
        <input
          type="search"
          placeholder="Search brand, model, SKU..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="input-field sm:max-w-xs"
        />
      </div>

      {brandFilter && (
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-cream-dark border border-cream-border rounded-full text-sm text-ink">
            Showing: <span className="font-semibold">{brandFilter}</span>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="text-ink-soft hover:text-ink text-lg leading-none"
              aria-label="Clear brand filter"
            >
              &times;
            </button>
          </span>
        </div>
      )}

      {error && (
        <div className="bg-danger-soft border border-danger/30 rounded-md p-6">
          <p className="font-semibold text-danger">Error loading products</p>
          <p className="text-sm text-danger mt-1">
            {error.status} {error.errorCode}: {error.message}
          </p>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="py-16 text-center">
          {brandFilter ? (
            <>
              <p className="text-ink-soft mb-4">
                No {brandFilter} products available right now.
              </p>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="text-teal hover:text-teal-dark underline"
              >
                Clear filter
              </button>
            </>
          ) : (
            <p className="text-ink-soft">
              {searchQuery
                ? `No products match "${searchQuery}".`
                : 'No products available.'}
            </p>
          )}
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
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
