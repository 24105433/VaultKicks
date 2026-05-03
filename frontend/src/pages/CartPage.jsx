import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import { listAddresses } from '../api/addresses.js';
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
  const [checkingOut, setCheckingOut] = useState(false);
  const [genericError, setGenericError] = useState(null);

  const handleCheckout = async () => {
    if (checkingOut) return;
    setCheckingOut(true);
    setGenericError(null);
    try {
      const addresses = await listAddresses();
      if (addresses.length === 0) {
        navigate('/profile?reason=checkout', { replace: false });
      } else {
        navigate('/checkout/review');
      }
    } catch (e) {
      setGenericError(e.message || 'Could not start checkout. Please try again.');
    } finally {
      setCheckingOut(false);
    }
  };

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  if (authStatus !== 'authenticated' || !cartLoaded) {
    return <p className="text-neutral-400">Loading cart…</p>;
  }

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-neutral-400 mb-6">Find some kicks worth keeping.</p>
        <Link to="/catalog" className="btn-primary">Browse catalog</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Your cart</h1>
      <p className="text-sm text-neutral-400 mb-8">
        {totalItemCount} item{totalItemCount === 1 ? '' : 's'}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items list */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <CartLineItem
              key={item.id}
              item={item}
              cartLoading={cartLoading}
              onUpdate={updateQuantity}
              onRemove={remove}
            />
          ))}
        </div>

        {/* Summary */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 h-fit lg:sticky lg:top-24">
          <h2 className="font-semibold text-lg mb-4">Order summary</h2>
          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span className="text-neutral-400">Subtotal</span>
              <span>{formatPeso(totalPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-400">Shipping</span>
              <span className="text-neutral-500">
                {/* TODO: F-future — compute real shipping fee */}
                Free (MVP)
              </span>
            </div>
          </div>
          <div className="border-t border-neutral-800 pt-4 mb-6">
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span className="text-lg">{formatPeso(totalPrice)}</span>
            </div>
          </div>
          {genericError && (
            <p className="text-sm text-red-400 bg-red-950 border border-red-900 rounded px-3 py-2 mb-4">
              {genericError}
            </p>
          )}
          <button
            type="button"
            onClick={handleCheckout}
            disabled={checkingOut || cartLoading}
            className="btn-primary w-full"
          >
            {checkingOut ? 'Loading…' : 'Continue to checkout'}
          </button>
          <Link to="/catalog" className="block text-center text-sm text-neutral-400 hover:text-white mt-4">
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
    <div className={`bg-neutral-900 border border-neutral-800 rounded-lg p-4 flex gap-4 ${
      !item.stillPurchasable ? 'opacity-60' : ''
    }`}>
      <Link to={`/products/${item.productId}`} className="flex-shrink-0">
        {item.primaryImageUrl ? (
          <img
            src={item.primaryImageUrl}
            alt={`${item.productBrand} ${item.productModel}`}
            className="w-24 h-24 object-cover rounded bg-neutral-800"
          />
        ) : (
          <div className="w-24 h-24 bg-neutral-800 rounded flex items-center justify-center text-neutral-600 text-xs">
            No image
          </div>
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <p className="text-xs uppercase tracking-wider text-neutral-500">{item.productBrand}</p>
        <Link to={`/products/${item.productId}`} className="font-semibold hover:underline block truncate">
          {item.productModel}
        </Link>
        <p className="text-sm text-neutral-400">
          {item.productColorway} · {item.sizeLabel}
        </p>

        {!item.stillPurchasable && (
          <p className="text-xs text-amber-400 mt-1">
            No longer available — please remove
          </p>
        )}

        <div className="mt-3 flex items-center gap-3">
          <div className="inline-flex items-center border border-neutral-800 rounded-md">
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity - 1)}
              disabled={!canDecrement || cartLoading || !item.stillPurchasable}
              className="w-9 h-9 flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-10 text-center text-sm tabular-nums">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity + 1)}
              disabled={!canIncrement || cartLoading || !item.stillPurchasable}
              className="w-9 h-9 flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={cartLoading}
            className="text-xs text-neutral-500 hover:text-white underline disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <p className="font-semibold">{formatPeso(item.lineTotal)}</p>
        <p className="text-xs text-neutral-500 mt-1">
          {formatPeso(item.unitPrice)} each
        </p>
      </div>
    </div>
  );
}
