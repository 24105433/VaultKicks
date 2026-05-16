import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import { formatPeso } from '../utils/formatters.js';

const MAX_QTY_PER_ITEM = 10;

export default function CartPage() {
  const authStatus = useAuthStore((s) => s.status);
  const cartLoaded = useCartStore((s) => s.loaded);
  const cartLoading = useCartStore((s) => s.loading);
  const items = useCartStore((s) => s.items);
  const totalItemCount = useCartStore((s) => s.totalItemCount);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const remove = useCartStore((s) => s.remove);
  const navigate = useNavigate();

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  if (authStatus !== 'authenticated' || !cartLoaded) {
    return <p className="text-ink-soft">Loading cart…</p>;
  }

  const cartEmpty = items.length === 0;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2 text-ink">Your cart</h1>
      <p className="text-sm text-ink-soft mb-8">
        {totalItemCount} item{totalItemCount === 1 ? '' : 's'}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {cartEmpty ? (
            <div className="py-12 text-center bg-white border border-cream-border rounded-lg">
              <h2 className="text-xl font-bold mb-2 text-ink">Your cart is empty</h2>
              <p className="text-ink-soft mb-6">Find some kicks worth keeping.</p>
              <Link to="/catalog" className="btn-primary">Browse catalog</Link>
            </div>
          ) : (
            items.map((item) => (
              <CartLineItem
                key={item.id}
                item={item}
                cartLoading={cartLoading}
                onUpdate={updateQuantity}
                onRemove={remove}
              />
            ))
          )}
        </div>

        <div className="bg-white border border-cream-border rounded-lg p-6 h-fit lg:sticky lg:top-24">
          <h2 className="font-semibold text-lg mb-4 text-ink">Order summary</h2>
          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span className="text-ink-soft">Subtotal</span>
              <span className="text-ink">{formatPeso(totalPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-soft">Shipping</span>
              <span className="text-ink-soft">Calculated at checkout</span>
            </div>
          </div>
          <div className="border-t border-cream-border pt-4 mb-6">
            <div className="flex justify-between font-semibold text-ink">
              <span>Total</span>
              <span className="text-lg">{formatPeso(totalPrice)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            disabled={cartEmpty || cartLoading}
            title={cartEmpty ? 'Your cart is empty' : undefined}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Checkout
          </button>
          <Link to="/catalog" className="block text-center text-sm text-ink-soft hover:text-ink mt-4">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

function CartLineItem({ item, cartLoading, onUpdate, onRemove }) {
  const canDecrement = item.quantity > 1;
  const canIncrement =
    item.quantity < MAX_QTY_PER_ITEM &&
    item.quantity < (item.availableStock ?? 0);

  return (
    <div className={`bg-white border border-cream-border rounded-lg p-4 flex gap-4 ${
      !item.stillPurchasable ? 'opacity-60' : ''
    }`}>
      <Link to={`/products/${item.productId}`} className="flex-shrink-0">
        {item.primaryImageUrl ? (
          <img
            src={item.primaryImageUrl}
            alt={`${item.productBrand} ${item.productModel}`}
            className="w-24 h-24 object-cover rounded bg-cream"
          />
        ) : (
          <div className="w-24 h-24 bg-cream rounded flex items-center justify-center text-ink-faint text-xs">
            No image
          </div>
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <p className="text-xs uppercase tracking-wider text-ink-soft">{item.productBrand}</p>
        <Link to={`/products/${item.productId}`} className="font-semibold hover:underline block truncate text-ink">
          {item.productModel}
        </Link>
        <p className="text-sm text-ink-soft">
          {item.productColorway} · {item.sizeLabel}
        </p>

        {!item.stillPurchasable && (
          <p className="text-xs text-warning mt-1">
            No longer available — please remove
          </p>
        )}

        <div className="mt-3 flex items-center gap-3">
          <div className="inline-flex items-center border border-cream-border rounded-md bg-white">
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity - 1)}
              disabled={!canDecrement || cartLoading || !item.stillPurchasable}
              className="w-9 h-9 flex items-center justify-center text-ink-soft hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-10 text-center text-sm tabular-nums text-ink">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity + 1)}
              disabled={!canIncrement || cartLoading || !item.stillPurchasable}
              className="w-9 h-9 flex items-center justify-center text-ink-soft hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={cartLoading}
            className="text-xs text-ink-soft hover:text-ink underline disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <p className="font-semibold text-ink">{formatPeso(item.lineTotal)}</p>
        <p className="text-xs text-ink-soft mt-1">
          {formatPeso(item.unitPrice)} each
        </p>
      </div>
    </div>
  );
}
