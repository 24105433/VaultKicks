export function effectiveVariantPrice(product, variant) {
  return variant.priceOverride ?? product.basePrice;
}

export function cheapestAvailablePrice(product) {
  const avail = product.sizeVariants.filter(
    (v) => v.available && v.stockOnHand > 0
  );
  if (!avail.length) return null;
  return Math.min(...avail.map((v) => effectiveVariantPrice(product, v)));
}

export function isFullySoldOut(product) {
  return !product.sizeVariants.some((v) => v.available && v.stockOnHand > 0);
}

export const BRANDS = [
  'Nike',
  'Jordan',
  'Adidas',
  'New Balance',
  'Asics',
  'Puma',
];

export const SIZE_OPTIONS = (() => {
  const out = [];
  for (let u = 7; u <= 13; u += 0.5) {
    const label = u % 1 === 0 ? `US ${u}` : `US ${Math.floor(u)}.5`;
    out.push(label);
  }
  return out;
})();
