export const PRODUCT_IMAGE_FALLBACK =
  'https://placehold.co/600x600/1C1C1C/E8FF00?text=VAULT+KICKS';

/** Prevents infinite `onError` loops if the fallback also fails */
export function onProductImageError(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = PRODUCT_IMAGE_FALLBACK;
}
