import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProduct } from '../api/catalog.js';
import { formatPeso } from '../utils/formatters.js';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProduct(id)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setActiveImageIndex(0);
        setSelectedVariantId(null);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <ProductDetailSkeleton />;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2">Product not found</h1>
          <p className="text-neutral-400 mb-6">
            This product may have been removed or is not available.
          </p>
          <Link to="/catalog" className="btn-secondary">Back to catalog</Link>
        </div>
      );
    }
    return (
      <div className="bg-red-950 border border-red-900 rounded-md p-6">
        <p className="font-semibold text-red-300">Error loading product</p>
        <p className="text-sm text-red-400 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  const sortedImages = [...(product.images || [])].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const mainImage = sortedImages[activeImageIndex];

  const sortedVariants = [...(product.sizeVariants || [])].sort((a, b) =>
    a.sizeLabel.localeCompare(b.sizeLabel, undefined, { numeric: true })
  );

  const selectedVariant = sortedVariants.find((v) => v.id === selectedVariantId);
  const displayPrice =
    selectedVariant != null
      ? (selectedVariant.priceOverride ?? product.basePrice)
      : product.basePrice;

  return (
    <div>
      <Link to="/catalog" className="text-sm text-neutral-400 hover:text-white mb-6 inline-block">
        ← Back to catalog
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Image gallery */}
        <div>
          <div className="aspect-square bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden mb-4">
            {mainImage ? (
              <img
                src={mainImage.imageUrl}
                alt={`${product.brand} ${product.model}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-600">
                No image available
              </div>
            )}
          </div>
          {sortedImages.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {sortedImages.map((img, i) => (
                <button
                  type="button"
                  key={img.id}
                  onClick={() => setActiveImageIndex(i)}
                  className={`aspect-square bg-neutral-900 border rounded overflow-hidden transition-colors ${
                    i === activeImageIndex ? 'border-white' : 'border-neutral-800 hover:border-neutral-600'
                  }`}
                >
                  <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.verificationStatus === 'AUTHENTIC_VERIFIED' && (
            <div className="inline-flex items-center gap-1 px-2 py-1 bg-green-950 border border-green-800 rounded-full text-xs mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              <span className="text-green-300 font-medium tracking-wide">AUTHENTIC VERIFIED</span>
            </div>
          )}

          <p className="text-sm uppercase tracking-wider text-neutral-500 mb-1">
            {product.brand}
          </p>
          <h1 className="text-3xl font-bold leading-tight mb-1">{product.model}</h1>
          <p className="text-lg text-neutral-400 mb-6">{product.colorway}</p>

          <p className="text-3xl font-bold mb-6">{formatPeso(displayPrice)}</p>

          {product.description && (
            <p className="text-neutral-300 leading-relaxed mb-8">{product.description}</p>
          )}

          <div className="mb-6">
            <p className="text-sm font-medium text-neutral-300 mb-3">Select size</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {sortedVariants.map((v) => {
                const available = v.stockOnHand - v.committedQty;
                const purchasable = v.active && available > 0;
                const isSelected = selectedVariantId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!purchasable}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-4 py-3 border rounded-md text-sm transition-colors ${
                      !purchasable
                        ? 'border-neutral-900 text-neutral-700 line-through cursor-not-allowed'
                        : isSelected
                          ? 'border-white bg-white text-black font-semibold'
                          : 'border-neutral-800 text-white hover:border-neutral-600'
                    }`}
                  >
                    {v.sizeLabel}
                  </button>
                );
              })}
            </div>
            {sortedVariants.length === 0 && (
              <p className="text-sm text-neutral-500">No sizes available.</p>
            )}
          </div>

          <button
            type="button"
            disabled
            className="btn-primary w-full !cursor-not-allowed !opacity-50"
            title="Cart functionality is coming in F4"
          >
            Add to cart (coming in F4)
          </button>

          <div className="mt-8 pt-6 border-t border-neutral-800 text-sm text-neutral-500 space-y-1">
            <p>SKU: <span className="text-neutral-300">{product.sku}</span></p>
            {product.productCondition && (
              <p>Condition: <span className="text-neutral-300">{formatCondition(product.productCondition)}</span></p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatCondition(c) {
  if (!c) return '';
  return c
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function ProductDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
      <div>
        <div className="aspect-square bg-neutral-900 rounded-lg mb-4" />
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square bg-neutral-900 rounded" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-6 bg-neutral-900 rounded w-24" />
        <div className="h-3 bg-neutral-900 rounded w-1/4" />
        <div className="h-8 bg-neutral-900 rounded w-3/4" />
        <div className="h-5 bg-neutral-900 rounded w-1/2" />
        <div className="h-10 bg-neutral-900 rounded w-1/3 mt-6" />
        <div className="h-20 bg-neutral-900 rounded" />
        <div className="h-32 bg-neutral-900 rounded" />
      </div>
    </div>
  );
}
