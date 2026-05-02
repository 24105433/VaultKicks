import { Link } from 'react-router-dom';
import { formatPeso } from '../utils/formatters.js';

export default function ProductCard({ product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden hover:border-neutral-600 transition-colors block"
    >
      <div className="relative aspect-[4/3] bg-neutral-800 overflow-hidden">
        {product.primaryImageUrl ? (
          <img
            src={product.primaryImageUrl}
            alt={`${product.brand} ${product.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-600 text-sm">
            No image
          </div>
        )}
        {product.verificationStatus === 'AUTHENTIC_VERIFIED' && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 bg-green-950 border border-green-800 rounded-full text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <span className="text-green-300 font-medium tracking-wide">VERIFIED</span>
          </div>
        )}
      </div>
      <div className="p-5">
        <p className="text-xs uppercase tracking-wider text-neutral-500 mb-1">
          {product.brand}
        </p>
        <h2 className="font-semibold text-lg leading-tight mb-1 group-hover:text-white transition-colors">
          {product.model}
        </h2>
        <p className="text-sm text-neutral-400 mb-4">{product.colorway}</p>
        <p className="text-xl font-bold mb-2">{formatPeso(product.basePrice)}</p>
        <p className="text-xs text-neutral-500">SKU: {product.sku}</p>
      </div>
    </Link>
  );
}
