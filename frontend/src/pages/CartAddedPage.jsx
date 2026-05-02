import { useLocation, Link, Navigate } from 'react-router-dom';
import { formatPeso } from '../utils/formatters.js';

export default function CartAddedPage() {
  const location = useLocation();
  const item = location.state?.item;
  const totalPrice = location.state?.totalPrice;

  // Only reachable via add-to-cart flow. Direct URL access → /cart.
  if (!item) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center gap-2 mb-6">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-900 border border-green-800">
          <span className="text-green-300 text-lg">✓</span>
        </span>
        <h1 className="text-2xl font-bold">Added to your cart</h1>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5 flex gap-4 mb-8">
        {item.primaryImageUrl ? (
          <img
            src={item.primaryImageUrl}
            alt={`${item.productBrand} ${item.productModel}`}
            className="w-24 h-24 object-cover rounded bg-neutral-800 flex-shrink-0"
          />
        ) : (
          <div className="w-24 h-24 bg-neutral-800 rounded flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-wider text-neutral-500">{item.productBrand}</p>
          <p className="font-semibold">{item.productModel}</p>
          <p className="text-sm text-neutral-400">
            {item.productColorway} · {item.sizeLabel}
          </p>
          <p className="text-sm text-neutral-400 mt-1">
            Qty: {item.quantity}
          </p>
        </div>
        <p className="font-semibold text-right flex-shrink-0">{formatPeso(item.lineTotal)}</p>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5 mb-8">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-neutral-400">Cart subtotal</span>
          <span>{formatPeso(totalPrice ?? item.lineTotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-400">Shipping</span>
          {/* TODO: F-future — compute real shipping fee */}
          <span className="text-neutral-500">Calculated at checkout</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link to="/catalog" className="btn-secondary">Continue shopping</Link>
        <Link to="/cart" className="btn-secondary">View cart</Link>
        <button
          type="button"
          disabled
          className="btn-primary !cursor-not-allowed !opacity-50"
          title="Checkout coming in F5"
        >
          Checkout (F5)
        </button>
      </div>
    </div>
  );
}
