import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/catalog.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductCardSkeleton from '../components/ProductCardSkeleton.jsx';
import Pagination from '../components/Pagination.jsx';

const PAGE_SIZE = 20;

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQ = searchParams.get('q') || '';
  const urlBrand = searchParams.get('brand') || '';
  const urlMinPrice = searchParams.get('minPrice') || '';
  const urlMaxPrice = searchParams.get('maxPrice') || '';
  const urlSort = searchParams.get('sort') || '';

  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search input — local immediate state, debounced into URL ?q=.
  const [searchInput, setSearchInput] = useState(urlQ);

  // Price inputs — controlled local state until the user clicks "Apply filters".
  const [localMinPrice, setLocalMinPrice] = useState(urlMinPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState(urlMaxPrice);

  // Sync URL → search input when ?q= changes externally (back/forward, clear).
  useEffect(() => {
    setSearchInput(urlQ);
  }, [urlQ]);

  // Sync URL → price inputs when ?minPrice / ?maxPrice change externally.
  useEffect(() => {
    setLocalMinPrice(urlMinPrice);
    setLocalMaxPrice(urlMaxPrice);
  }, [urlMinPrice, urlMaxPrice]);

  // Debounce search input (300ms) and push trimmed value into ?q=.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlQ) return;
    const t = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
        return next;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, urlQ, setSearchParams]);

  // Any URL filter / sort change resets pagination to the first page.
  useEffect(() => {
    setPage(0);
  }, [urlQ, urlBrand, urlMinPrice, urlMaxPrice, urlSort]);

  // Fetch — URL is the source of truth.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProducts({
      page,
      size: PAGE_SIZE,
      q: urlQ || undefined,
      brand: urlBrand || undefined,
      minPrice: urlMinPrice || undefined,
      maxPrice: urlMaxPrice || undefined,
      sort: urlSort || undefined,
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
  }, [page, urlQ, urlBrand, urlMinPrice, urlMaxPrice, urlSort]);

  const anyFilterActive = !!(urlQ || urlBrand || urlMinPrice || urlMaxPrice || urlSort);
  const applyDisabled = localMinPrice === urlMinPrice && localMaxPrice === urlMaxPrice;

  const handleApply = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      const min = String(localMinPrice ?? '').trim();
      const max = String(localMaxPrice ?? '').trim();
      if (min) next.set('minPrice', min);
      else next.delete('minPrice');
      if (max) next.set('maxPrice', max);
      else next.delete('maxPrice');
      return next;
    });
  };

  const handleSortChange = (e) => {
    const value = e.target.value;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set('sort', value);
      else next.delete('sort');
      return next;
    });
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1 text-ink">Catalog</h1>
        {!loading && !error && (
          <p className="text-sm text-ink-soft">
            {totalElements} verified product{totalElements === 1 ? '' : 's'}
            {urlQ && ` matching "${urlQ}"`}
          </p>
        )}
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
          <input
            type="search"
            placeholder="Search brand, model, SKU..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="input-field sm:flex-[3]"
            aria-label="Search products"
          />
          <select
            value={urlSort}
            onChange={handleSortChange}
            className="input-field sm:flex-[2] sm:max-w-xs"
            aria-label="Sort products"
          >
            <option value="">Newest first</option>
            <option value="basePrice,asc">Price: low to high</option>
            <option value="basePrice,desc">Price: high to low</option>
            <option value="model,asc">Name: A to Z</option>
          </select>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
          <input
            type="number"
            min="0"
            step="100"
            placeholder="Min ₱"
            value={localMinPrice}
            onChange={(e) => setLocalMinPrice(e.target.value)}
            className="input-field sm:max-w-[10rem]"
            aria-label="Minimum price"
          />
          <input
            type="number"
            min="0"
            step="100"
            placeholder="Max ₱"
            value={localMaxPrice}
            onChange={(e) => setLocalMaxPrice(e.target.value)}
            className="input-field sm:max-w-[10rem]"
            aria-label="Maximum price"
          />
          <button
            type="button"
            onClick={handleApply}
            disabled={applyDisabled}
            className="btn-primary"
          >
            Apply filters
          </button>
          {anyFilterActive && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-teal hover:text-teal-dark underline text-sm"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {urlBrand && (
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-cream-dark border border-cream-border rounded-full text-sm text-ink">
            Showing: <span className="font-semibold">{urlBrand}</span>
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
          {anyFilterActive ? (
            <>
              <p className="text-ink-soft mb-4">No products match these filters.</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-teal hover:text-teal-dark underline text-sm"
              >
                Clear all filters
              </button>
            </>
          ) : (
            <p className="text-ink-soft">No products available.</p>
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
