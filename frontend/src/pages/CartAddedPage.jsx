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
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-success-soft border border-success/30">
          <span className="text-success text-lg">✓</span>
        </span>
        <h1 className="text-2xl font-bold text-ink">Added to your cart</h1>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-5 flex gap-4 mb-8">
        {item.primaryImageUrl ? (
          <img
            src={item.primaryImageUrl}
            alt={`${item.productBrand} ${item.productModel}`}
            className="w-24 h-24 object-cover rounded bg-cream flex-shrink-0"
          />
        ) : (
          <div className="w-24 h-24 bg-cream rounded flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-wider text-ink-soft">{item.productBrand}</p>
          <p className="font-semibold text-ink">{item.productModel}</p>
          <p className="text-sm text-ink-soft">
            {item.productColorway} · {item.sizeLabel}
          </p>
          <p className="text-sm text-ink-soft mt-1">
            Qty: {item.quantity}
          </p>
        </div>
        <p className="font-semibold text-right flex-shrink-0 text-ink">{formatPeso(item.lineTotal)}</p>
      </div>

      <div className="bg-white border border-cream-border rounded-lg p-5 mb-8">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-ink-soft">Cart subtotal</span>
          <span className="text-ink">{formatPeso(totalPrice ?? item.lineTotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-ink-soft">Shipping</span>
          {/* TODO: F-future — compute real shipping fee */}
          <span className="text-ink-soft">Calculated at checkout</span>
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
