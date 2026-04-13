import { ProductCard } from './ProductCard.jsx';

export function ProductGrid({ products }) {
  if (!products.length) {
    return (
      <p className="py-16 text-center text-vault-text-secondary">
        No products match your filters.
      </p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
