import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProductStore } from '../../stores/productStore.js';
import { useCartStore } from '../../stores/cartStore.js';
import ImageGallery from '../../components/product/ImageGallery.jsx';
import { SizeSelector } from '../../components/product/SizeSelector.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { AuthenticityBadge, VerificationStatusBadge } from '../../components/ui/Badge.jsx';
import { formatPrice } from '../../utils/formatters.js';
import { effectiveVariantPrice } from '../../utils/productHelpers.js';
import { toast } from '../../stores/toastStore.js';

const condLabels = {
  BRAND_NEW: 'Brand New',
  USED_LIKE_NEW: 'Like New',
  USED_GOOD: 'Good',
};

export function ProductDetailPage() {
  const { productId } = useParams();
  const product = useProductStore((s) => s.getProductById(productId));
  const addItem = useCartStore((s) => s.addItem);

  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState(1);
  const [openAcc, setOpenAcc] = useState({ desc: true, auth: false, ship: false });
  const [mainImage, setMainImage] = useState('');

  const sortedImages = useMemo(
    () =>
      product
        ? [...product.images].sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [product]
  );

  useEffect(() => {
    if (!product) return;
    const first = sortedImages[0]?.imageUrl ?? '';
    setMainImage(first);
  }, [product?.id, sortedImages]);

  const anyStock = useMemo(
    () => product?.sizeVariants.some((v) => v.available && v.stockOnHand > 0),
    [product]
  );

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center">
        <p className="text-vault-text-secondary">Product not found.</p>
        <Link to="/catalog" className="mt-4 inline-block text-vault-accent">
          Back to catalog
        </Link>
      </div>
    );
  }

  const customerOk =
    product.verificationStatus === 'AUTHENTIC_VERIFIED' && product.active;

  if (!customerOk) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center">
        <p className="text-vault-text-secondary">
          This product is not available in the catalog.
        </p>
        <Link to="/catalog" className="mt-4 inline-block text-vault-accent">
          Browse catalog
        </Link>
      </div>
    );
  }

  const unit =
    selected != null
      ? effectiveVariantPrice(product, selected)
      : cheapestFallback(product);

  function cheapestFallback(p) {
    const avail = p.sizeVariants.filter((v) => v.available && v.stockOnHand > 0);
    if (!avail.length) return null;
    return Math.min(...avail.map((v) => effectiveVariantPrice(p, v)));
  }

  const maxQty = selected ? selected.stockOnHand : 1;

  const onAdd = () => {
    if (!selected) return;
    addItem(product, selected, qty);
    toast('Added to cart!', 'success');
    setQty(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <ImageGallery
            images={product.images}
            productName={product.model}
            mainImage={mainImage}
            onMainImageChange={setMainImage}
          />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-vault-accent">
            {product.brand}
          </p>
          <h1 className="mt-1 font-display text-4xl leading-tight tracking-wide text-vault-text md:text-5xl">
            {product.model}
          </h1>
          <p className="mt-2 text-vault-text-secondary">{product.colorway}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded border border-vault-border bg-vault-card px-2 py-0.5 text-xs">
              {condLabels[product.condition]}
            </span>
            {product.verificationStatus === 'AUTHENTIC_VERIFIED' && (
              <AuthenticityBadge />
            )}
          </div>

          <p className="mt-6 font-mono text-2xl font-semibold text-vault-text">
            {unit != null ? formatPrice(unit) : '—'}
          </p>

          <div className="mt-8">
            <h2 className="text-xs font-bold uppercase tracking-wider text-vault-muted">
              Select size
            </h2>
            <div className="mt-3">
              <SizeSelector
                product={product}
                selectedId={selected?.id}
                onSelect={(v) => {
                  setSelected(v);
                  setQty(1);
                }}
              />
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm text-vault-text-secondary">Qty</span>
            <div className="flex items-center rounded-lg border border-vault-border">
              <button
                type="button"
                disabled={!selected || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-lg disabled:opacity-40"
              >
                −
              </button>
              <span className="min-w-[2rem] text-center font-mono">{qty}</span>
              <button
                type="button"
                disabled={!selected || qty >= maxQty}
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                className="px-3 py-2 text-lg disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-8">
            {!anyStock ? (
              <Button disabled className="w-full sm:w-auto">
                Out of Stock
              </Button>
            ) : (
              <Button
                disabled={!selected}
                className="w-full sm:w-auto"
                onClick={onAdd}
              >
                Add to Cart
              </Button>
            )}
          </div>

          <Accordion
            title="Description"
            open={openAcc.desc}
            onToggle={() => setOpenAcc((a) => ({ ...a, desc: !a.desc }))}
          >
            <p className="text-sm text-vault-text-secondary">{product.description}</p>
          </Accordion>
          <Accordion
            title="Authenticity Info"
            open={openAcc.auth}
            onToggle={() => setOpenAcc((a) => ({ ...a, auth: !a.auth }))}
          >
            <p className="text-sm text-vault-text-secondary">
              This pair is vault-verified. Our specialists inspect materials, stitching,
              box labels, and SKU data before approval.
            </p>
            <div className="mt-2">
              <VerificationStatusBadge status={product.verificationStatus} />
            </div>
          </Accordion>
          <Accordion
            title="Shipping & Returns"
            open={openAcc.ship}
            onToggle={() => setOpenAcc((a) => ({ ...a, ship: !a.ship }))}
          >
            <p className="text-sm text-vault-text-secondary">
              Flat ₱150 shipping; FREE over ₱5,000. Returns within 7 days of delivery for
              eligible orders — contact support to start a return (demo).
            </p>
          </Accordion>
        </div>
      </div>
    </div>
  );
}

function Accordion({ title, open, onToggle, children }) {
  return (
    <div className="mt-4 border-b border-vault-border pb-4">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-2 text-left font-display text-lg tracking-wide text-vault-text"
      >
        {title}
        <span className="text-vault-accent">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="pt-2">{children}</div>}
    </div>
  );
}
