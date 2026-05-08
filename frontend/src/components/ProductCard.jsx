import { Link } from 'react-router-dom';
import { formatPeso } from '../utils/formatters.js';

export default function ProductCard({ product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group bg-white border border-cream-border rounded-lg overflow-hidden hover:border-teal hover:shadow-md transition-all block"
    >
      <div className="relative aspect-[4/3] bg-cream overflow-hidden">
        {product.primaryImageUrl ? (
          <img
            src={product.primaryImageUrl}
            alt={`${product.brand} ${product.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-ink-faint text-sm">
            No image
          </div>
        )}
        
      </div>
      <div className="p-5">
        <p className="text-xs uppercase tracking-wider text-ink-soft mb-1">
          {product.brand}
        </p>
        <h2 className="font-semibold text-lg leading-tight mb-1 text-ink group-hover:text-teal transition-colors">
          {product.model}
        </h2>
        <p className="text-sm text-ink-soft mb-4">{product.colorway}</p>
        <p className="text-xl font-bold mb-2 text-ink">{formatPeso(product.basePrice)}</p>
        <p className="text-xs text-ink-soft">SKU: {product.sku}</p>
      </div>
    </Link>
  );
}
