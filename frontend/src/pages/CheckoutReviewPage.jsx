import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../stores/cartStore.js';
import { useAuthStore } from '../stores/authStore.js';
import * as addressesApi from '../api/addresses.js';
import { initiateCheckout } from '../api/checkout.js';
import { ensureCheckoutKey, setOrderId } from '../utils/idempotency.js';
import { formatPeso } from '../utils/formatters.js';
import AddressSelectorModal from '../components/checkout/AddressSelectorModal.jsx';

export default function CheckoutReviewPage() {
  const authStatus = useAuthStore((s) => s.status);
  const cartLoaded = useCartStore((s) => s.loaded);
  const items = useCartStore((s) => s.items);
  const totalItemCount = useCartStore((s) => s.totalItemCount);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const navigate = useNavigate();

  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [stockProblems, setStockProblems] = useState({});
  const [genericError, setGenericError] = useState(null);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    if (cartLoaded && items.length === 0) {
      navigate('/cart', { replace: true });
    }
  }, [cartLoaded, items.length, navigate]);

  useEffect(() => {
    ensureCheckoutKey();
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    let cancelled = false;
    setLoadingAddresses(true);
    addressesApi
      .listAddresses()
      .then((list) => {
        if (cancelled) return;
        if (list.length === 0) {
          navigate('/profile?reason=checkout', { replace: true });
          return;
        }
        const def = list.find((a) => a.isDefault) || list[0];
        setSelectedAddress(def);
        setLoadingAddresses(false);
      })
      .catch(() => {
        if (cancelled) return;
        setGenericError('Could not load shipping addresses.');
        setLoadingAddresses(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, navigate]);

  const handleAddressSelected = (address) => {
    setSelectedAddress(address);
    setSelectorOpen(false);
  };

  const handlePay = async () => {
    if (!selectedAddress || paying) return;
    setPaying(true);
    setStockProblems({});
    setGenericError(null);
    const key = ensureCheckoutKey();
    try {
      const response = await initiateCheckout(key, selectedAddress.id);
      setOrderId(response.orderId);
      navigate(`/checkout/payment/${response.orderId}`);
    } catch (e) {
      const problems = e.raw?.problems;
      if (e.errorCode === 'INSUFFICIENT_STOCK' && Array.isArray(problems)) {
        const map = {};
        for (const p of problems) {
          map[p.sizeVariantId] = `Only ${p.available} left (you have ${p.requested}).`;
        }
        setStockProblems(map);
        setGenericError(
          'Some items in your cart are out of stock. Please return to your cart and adjust quantities.',
        );
      } else if (e.errorCode === 'EMPTY_CART') {
        setGenericError('Your cart is empty.');
      } else if (e.status === 404) {
        setGenericError('Selected address not found. Please choose another.');
      } else {
        setGenericError(e.message || 'Could not start checkout. Please try again.');
      }
      setPaying(false);
    }
  };

  if (authStatus !== 'authenticated' || !cartLoaded || loadingAddresses || !selectedAddress) {
    return <p className="text-ink-soft">Loading…</p>;
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-ink">Review your order</h1>
      <p className="text-sm text-ink-soft mb-8">
        {totalItemCount} item{totalItemCount === 1 ? '' : 's'}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-cream-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-ink">Delivering to {selectedAddress.recipientName}</h2>
              <button
                type="button"
                onClick={() => setSelectorOpen(true)}
                className="text-sm text-ink-soft hover:text-ink"
              >
                Change
              </button>
            </div>
            <p className="text-sm text-ink">
              {selectedAddress.recipientName} · {selectedAddress.phone}
            </p>
            <p className="text-sm text-ink">
              {selectedAddress.addressLine1}
              {selectedAddress.addressLine2 ? `, ${selectedAddress.addressLine2}` : ''}
            </p>
            <p className="text-sm text-ink">
              {selectedAddress.city}, {selectedAddress.province} {selectedAddress.zipCode}
            </p>
            <p className="text-sm text-ink-soft">{selectedAddress.country}</p>
          </div>

          <div className="bg-white border border-cream-border rounded-lg p-6">
            <h2 className="font-semibold mb-4 text-ink">Items</h2>
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex gap-3 ${stockProblems[item.sizeVariantId] ? 'opacity-90' : ''}`}
                >
                  {item.primaryImageUrl ? (
                    <img
                      src={item.primaryImageUrl}
                      alt=""
                      className="w-16 h-16 object-cover rounded bg-cream flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-cream rounded flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs uppercase tracking-wider text-ink-soft">{item.productBrand}</p>
                    <p className="font-medium text-sm truncate text-ink">{item.productModel}</p>
                    <p className="text-xs text-ink-soft">
                      {item.productColorway} · {item.sizeLabel} · Qty {item.quantity}
                    </p>
                    {stockProblems[item.sizeVariantId] && (
                      <p className="text-xs text-danger mt-1">{stockProblems[item.sizeVariantId]}</p>
                    )}
                  </div>
                  <p className="font-semibold text-sm flex-shrink-0 text-ink">{formatPeso(item.lineTotal)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 h-fit">
          <div className="bg-white border border-cream-border rounded-lg p-6">
            <h2 className="font-semibold mb-4 text-ink">Order summary</h2>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-ink-soft">Subtotal</span>
                <span className="text-ink">{formatPeso(totalPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Shipping</span>
                <span className="text-ink-soft">Free (MVP)</span>
              </div>
            </div>
            <div className="border-t border-cream-border pt-3 mb-6">
              <div className="flex justify-between font-semibold text-ink">
                <span>Total</span>
                <span className="text-lg">{formatPeso(totalPrice)}</span>
              </div>
            </div>

            {genericError && (
              <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-3 py-2 mb-4">
                {genericError}
              </p>
            )}

            <button type="button" onClick={handlePay} disabled={paying} className="btn-primary w-full">
              {paying ? 'Starting checkout…' : `Pay ${formatPeso(totalPrice)}`}
            </button>
            <p className="text-xs text-ink-soft text-center mt-3">
              Mock payment for capstone purposes. No real charges are made.
            </p>
            <Link
              to="/cart"
              className="block text-center text-sm text-ink-soft hover:text-ink mt-4"
            >
              ← Back to cart
            </Link>
          </div>
        </div>
      </div>

      <AddressSelectorModal
        open={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        currentSelectedId={selectedAddress?.id}
        onSelect={handleAddressSelected}
      />
    </div>
  );
}
