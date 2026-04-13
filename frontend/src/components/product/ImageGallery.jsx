import { useMemo } from 'react';
import {
  PRODUCT_IMAGE_FALLBACK,
  onProductImageError,
} from '../../utils/imageFallback.js';

export default function ImageGallery({
  images,
  productName,
  mainImage,
  onMainImageChange,
}) {
  const sorted = useMemo(
    () => [...images].sort((a, b) => a.sortOrder - b.sortOrder),
    [images]
  );

  if (!sorted.length) return null;

  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-xl border border-vault-border bg-vault-bg-secondary">
        <img
          key={mainImage || sorted[0]?.imageUrl}
          src={mainImage || sorted[0]?.imageUrl || PRODUCT_IMAGE_FALLBACK}
          alt={productName}
          className="h-full w-full object-cover transition-opacity duration-200"
          onError={onProductImageError}
        />
      </div>
      {sorted.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sorted.map((im) => (
            <button
              key={im.id}
              type="button"
              onClick={() => onMainImageChange(im.imageUrl)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                mainImage === im.imageUrl
                  ? 'border-vault-accent'
                  : 'border-vault-border opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={im.imageUrl}
                alt=""
                className="h-full w-full object-cover"
                onError={onProductImageError}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
