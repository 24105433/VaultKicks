import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { getProduct } from '../api/catalog.js';
import { formatPeso } from '../utils/formatters.js';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import SizeChartModal from '../components/SizeChartModal.jsx';
import ProductDetailColorwayPicker from './ProductDetailColorwayPicker.jsx';

function getActiveColorways(product) {
  const list = product?.colorways ?? [];
  return list.filter((cw) => cw.active !== false);
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const authStatus = useAuthStore((s) => s.status);
  const cartLoading = useCartStore((s) => s.loading);
  const addToCart = useCartStore((s) => s.add);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedColorwayId, setSelectedColorwayId] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  /** null | 'cart' | 'buy' while a cart mutation is in flight */
  const [pendingAction, setPendingAction] = useState(null);
  const [addedToCartBanner, setAddedToCartBanner] = useState(false);
  const [addError, setAddError] = useState(null);
  const [showSizeChart, setShowSizeChart] = useState(false);

  useEffect(() => {
    if (!addedToCartBanner) return;
    const t = setTimeout(() => setAddedToCartBanner(false), 3000);
    return () => clearTimeout(t);
  }, [addedToCartBanner]);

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
        setAddError(null);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  const activeColorways = useMemo(
    () => (product ? getActiveColorways(product) : []),
    [product]
  );

  useEffect(() => {
    if (!product || activeColorways.length === 0) return;
    const param = searchParams.get('colorway');
    const match = param && activeColorways.find((c) => c.sku === param);
    const nextId = (match ?? activeColorways[0]).id;
    setSelectedColorwayId(nextId);
  }, [product, activeColorways, searchParams]);

  const selectedColorway = useMemo(() => {
    if (!activeColorways.length) return null;
    return activeColorways.find((c) => c.id === selectedColorwayId) ?? activeColorways[0];
  }, [activeColorways, selectedColorwayId]);

  const handleSelectColorway = (cw) => {
    setSelectedColorwayId(cw.id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('colorway', cw.sku);
      return next;
    });
    setActiveImageIndex(0);
    setSelectedVariantId(null);
    setAddError(null);
  };

  const runAddToCartForUser = async () => {
    if (!selectedVariantId || pendingAction) return;

    if (authStatus !== 'authenticated') {
      navigate('/login', { state: { from: location } });
      return;
    }

    setPendingAction('cart');
    setAddError(null);
    try {
      await addToCart(selectedVariantId, 1);
      setAddedToCartBanner(true);
    } catch (e) {
      setAddError(e.message || 'Failed to add to cart');
    } finally {
      setPendingAction(null);
    }
  };

  const handleAddToCart = () => {
    void runAddToCartForUser();
  };

  if (loading) return <ProductDetailSkeleton />;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2 text-ink">Product not found</h1>
          <p className="text-ink-soft mb-6">
            This product may have been removed or is not available.
          </p>
          <Link to="/catalog" className="btn-secondary">Back to catalog</Link>
        </div>
      );
    }
    return (
      <div className="bg-danger-soft border border-danger/30 rounded-md p-6">
        <p className="font-semibold text-danger">Error loading product</p>
        <p className="text-sm text-danger mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  if (!selectedColorway || activeColorways.length === 0) {
    return (
      <div className="py-16 text-center max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-2 text-ink">Currently unavailable</h1>
        <p className="text-ink-soft mb-6">
          This product has no active colorways right now. Please check back later or browse the catalog.
        </p>
        <Link to="/catalog" className="btn-secondary">Back to catalog</Link>
      </div>
    );
  }

  const imageUrls = selectedColorway.imageUrls || [];
  const mainImageUrl = imageUrls[activeImageIndex];

  const sortedVariants = [...(selectedColorway.sizeVariants || [])].sort((a, b) =>
    a.sizeLabel.localeCompare(b.sizeLabel, undefined, { numeric: true })
  );

  const handleBuyNow = async () => {
    if (!selectedVariantId || pendingAction) return;

    if (authStatus !== 'authenticated') {
      navigate('/login', { state: { from: location } });
      return;
    }

    setPendingAction('buy');
    setAddError(null);
    try {
      await addToCart(selectedVariantId, 1);
      navigate(`/checkout?mode=buynow&variantId=${encodeURIComponent(selectedVariantId)}`);
    } catch (e) {
      setAddError(e.message || 'Failed to add to cart');
    } finally {
      setPendingAction(null);
    }
  };

  const selectedVariant = sortedVariants.find((v) => v.id === selectedVariantId);
  const displayPrice = selectedVariant?.effectivePrice ?? selectedColorway.basePrice;

  const hasAnyStock = sortedVariants.some((v) => (v.availableStock ?? 0) > 0);

  let addLabel = 'Add to Cart';
  let buyLabel = 'Buy Now';
  let buttonReason = null;

  if (!hasAnyStock) {
    addLabel = 'Out of stock';
    buyLabel = 'Out of stock';
  } else if (pendingAction === 'cart') {
    addLabel = 'Adding…';
  } else if (pendingAction === 'buy') {
    buyLabel = 'Adding…';
  }

  const stockOrWait =
    !hasAnyStock || !selectedVariantId || cartLoading || pendingAction !== null;
  const actionsDisabled = stockOrWait;

  if (hasAnyStock && !selectedVariantId && !cartLoading && pendingAction === null) {
    buttonReason = 'Select a size first';
  }

  return (
    <div>
      <Link to="/catalog" className="text-sm text-ink-soft hover:text-ink mb-6 inline-block">
        ← Back to catalog
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Image gallery */}
        <div>
          <div className="aspect-square bg-white border border-cream-border rounded-lg overflow-hidden mb-4">
            {mainImageUrl ? (
              <img
                src={mainImageUrl}
                alt={`${product.brand} ${product.model}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-ink-faint">
                No image available
              </div>
            )}
          </div>
          {imageUrls.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {imageUrls.map((url, i) => (
                <button
                  type="button"
                  key={`${url}-${i}`}
                  onClick={() => setActiveImageIndex(i)}
                  className={`aspect-square bg-white border rounded overflow-hidden transition-colors ${
                    i === activeImageIndex ? 'border-teal' : 'border-cream-border hover:border-ink-soft'
                  }`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-sm uppercase tracking-wider text-ink-soft mb-1">
            {product.brand}
          </p>
          <h1 className="text-3xl font-bold leading-tight mb-1 text-ink">{product.model}</h1>
          <p className="text-lg text-ink-soft mb-6">{selectedColorway.name}</p>

          <p className="text-3xl font-bold mb-6 text-ink">{formatPeso(displayPrice)}</p>

          {product.description && (
            <div className="mb-8 pb-8 border-b border-cream-border">
              <p className="text-xs uppercase tracking-wider text-ink-soft mb-2">Description</p>
              <p className="text-ink leading-relaxed whitespace-pre-line">{product.description}</p>
            </div>
          )}

          <ProductDetailColorwayPicker
            colorways={activeColorways}
            selectedId={selectedColorway.id}
            onSelect={handleSelectColorway}
          />

          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-ink">Select size</p>
              <button
                type="button"
                onClick={() => setShowSizeChart(true)}
                className="text-xs text-teal hover:text-teal-dark underline"
              >
                Size guide
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {sortedVariants.map((v) => {
                const available = v.availableStock ?? 0;
                const purchasable = available > 0;
                const isSelected = selectedVariantId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!purchasable}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`relative px-4 py-3 border rounded-md text-sm transition-colors ${
                      !purchasable
                        ? 'border-cream-border bg-cream-dark text-ink-faint cursor-not-allowed'
                        : isSelected
                          ? 'border-teal bg-teal-soft text-teal-dark font-semibold'
                          : 'border-cream-border bg-white text-ink hover:border-ink-soft'
                    }`}
                    title={purchasable ? '' : 'No stock'}
                  >
                    {v.sizeLabel}
                    {!purchasable && (
                      <span className="block text-[10px] text-ink-faint mt-0.5">
                        No stock
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {sortedVariants.length === 0 && (
              <p className="text-sm text-ink-soft">No sizes available.</p>
            )}
          </div>

          {addError && (
            <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-4">
              {addError}
            </p>
          )}

          {addedToCartBanner && (
            <div
              role="status"
              data-testid="added-to-cart-banner"
              className="flex flex-wrap items-center gap-2 text-sm bg-teal-soft border border-teal/30 text-teal-dark rounded-md px-4 py-3 mb-4"
            >
              <span className="font-medium">Added to cart</span>
              <Link to="/cart" className="font-semibold text-teal underline hover:text-teal-dark">
                View cart
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={actionsDisabled}
              className="btn-secondary w-full min-h-[2.75rem]"
            >
              {addLabel}
            </button>
            <button
              type="button"
              onClick={() => void handleBuyNow()}
              disabled={actionsDisabled}
              className="btn-primary w-full min-h-[2.75rem]"
            >
              {buyLabel}
            </button>
          </div>
          {buttonReason && (
            <p className="text-xs text-ink-soft mt-2 text-center">{buttonReason}</p>
          )}

          <div className="mt-8 pt-6 border-t border-cream-border text-sm text-ink-soft space-y-1">
            <p>SKU: <span className="text-ink" data-testid="product-detail-sku">{selectedColorway.sku}</span></p>
          </div>
        </div>
      </div>

      <SizeChartModal open={showSizeChart} onClose={() => setShowSizeChart(false)} />
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
      <div>
        <div className="aspect-square bg-stone-200 rounded-lg mb-4" />
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square bg-stone-200 rounded" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-6 bg-stone-200 rounded w-24" />
        <div className="h-3 bg-stone-200 rounded w-1/4" />
        <div className="h-8 bg-stone-200 rounded w-3/4" />
        <div className="h-5 bg-stone-200 rounded w-1/2" />
        <div className="h-10 bg-stone-200 rounded w-1/3 mt-6" />
        <div className="h-20 bg-stone-200 rounded" />
        <div className="h-32 bg-stone-200 rounded" />
      </div>
    </div>
  );
}
