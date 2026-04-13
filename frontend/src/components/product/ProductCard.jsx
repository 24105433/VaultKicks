import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatPrice } from '../../utils/formatters.js';
import {
  cheapestAvailablePrice,
  isFullySoldOut,
} from '../../utils/productHelpers.js';
import { AuthenticityBadge } from '../ui/Badge.jsx';
import { PRODUCT_IMAGE_FALLBACK } from '../../utils/imageFallback.js';

export function ProductCard({ product }) {
  const price = cheapestAvailablePrice(product);
  const soldOut = isFullySoldOut(product);
  const lowStock =
    !soldOut &&
    product.sizeVariants.some(
      (v) => v.available && v.stockOnHand === 1
    );

  const primary = product.images[0]?.imageUrl ?? PRODUCT_IMAGE_FALLBACK;
  const [src, setSrc] = useState(primary);

  useEffect(() => {
    setSrc(product.images[0]?.imageUrl ?? PRODUCT_IMAGE_FALLBACK);
  }, [product.id, product.images]);

  const handleError = () => setSrc(PRODUCT_IMAGE_FALLBACK);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="group"
    >
      <Link
        to={`/catalog/${product.id}`}
        className="block overflow-hidden rounded-xl border border-vault-border bg-vault-card transition-shadow hover:border-vault-accent/40 hover:shadow-[0_0_24px_rgba(232,255,0,0.08)]"
      >
        <div className="relative aspect-square overflow-hidden bg-vault-bg-secondary">
          <img
            src={src}
            alt={product.model}
            className="w-full h-full object-cover"
            onError={handleError}
          />
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
              <span className="font-display text-xl text-vault-text">Sold Out</span>
            </div>
          )}
        </div>
        <div className="space-y-2 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-vault-accent">
              {product.brand}
            </span>
            {product.verificationStatus === 'AUTHENTIC_VERIFIED' && (
              <AuthenticityBadge className="!text-[9px] !py-0" />
            )}
          </div>
          <h3 className="line-clamp-2 font-display text-lg leading-tight tracking-wide text-vault-text">
            {product.model}
          </h3>
          <p className="line-clamp-1 text-xs text-vault-text-secondary">
            {product.colorway}
          </p>
          <div className="flex items-center justify-between pt-1">
            <span className="font-mono text-sm font-semibold text-vault-text">
              {price != null ? formatPrice(price) : '—'}
            </span>
            {lowStock && (
              <span className="text-[10px] font-semibold uppercase text-vault-warning">
                Low stock
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
