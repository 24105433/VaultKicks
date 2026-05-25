import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';
import { listAddresses } from '../api/addresses.js';
import { initiateCheckout, payOrder, quoteShipping } from '../api/checkout.js';
import { getOrder } from '../api/orders.js';
import { formatPeso } from '../utils/formatters.js';
import PaymentMethodSelector from '../components/checkout/PaymentMethodSelector.jsx';

/** Normalized province string; must match backend ShippingFeeCalculator Cebu check. */
const CEBU_PROVINCE_NORMALIZED = 'cebu';

function isCebuProvince(addr) {
  if (!addr?.province) return false;
  return addr.province.trim().toLowerCase() === CEBU_PROVINCE_NORMALIZED;
}

function num(v) {
  if (v === null || v === undefined) return 0;
  return typeof v === 'number' ? v : Number(v);
}

function shippingLineLabel(fee) {
  return num(fee) === 0 ? 'Free' : formatPeso(fee);
}

function shippingCaption(tier, city) {
  if (tier === 'FREE_CITY') {
    return `Same-day delivery to ${city || 'your city'}`;
  }
  if (tier === 'FREE_THRESHOLD') {
    return 'Free shipping on orders ₱5,000 and up';
  }
  if (tier === 'FLAT_RATE') {
    return 'Flat rate for areas outside our free-shipping zone';
  }
  return '';
}

function CheckoutErrorBanner({ message, onDismiss }) {
  return (
    <div className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 flex items-start justify-between gap-3">
      <div className="text-sm text-danger flex-1 min-w-0">{message}</div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-danger hover:text-danger/80 p-1 rounded flex-shrink-0"
        aria-label="Dismiss"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
          <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
        </svg>
      </button>
    </div>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === 'buynow';
  const buyNowVariantIdRaw = searchParams.get('variantId');
  const buyNowVariantId =
    buyNowVariantIdRaw != null && buyNowVariantIdRaw.trim() !== ''
      ? buyNowVariantIdRaw.trim()
      : null;

  const resumeOrderId = searchParams.get('orderId');
  const [resumeLoading, setResumeLoading] = useState(() => Boolean(resumeOrderId));

  const authStatus = useAuthStore((s) => s.status);
  const cartLoaded = useCartStore((s) => s.loaded);
  const cartLoading = useCartStore((s) => s.loading);
  const items = useCartStore((s) => s.items);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const loadCart = useCartStore((s) => s.load);

  const buyNowCartLine = useMemo(() => {
    if (!isBuyNowMode || !buyNowVariantId) return null;
    return items.find((i) => i.sizeVariantId === buyNowVariantId) ?? null;
  }, [isBuyNowMode, buyNowVariantId, items]);

  const expressCheckoutActive =
    isBuyNowMode && buyNowVariantId != null && buyNowCartLine != null;

  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [banner, setBanner] = useState(null);
  const [placing, setPlacing] = useState(false);
  /** Set as soon as initiate succeeds — keeps client on /checkout after cart sync clears items. */
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [orderSnapshot, setOrderSnapshot] = useState(null);
  const [checkoutTotal, setCheckoutTotal] = useState(null);
  const [shippingQuote, setShippingQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  /** null | 'unsupported_region' | string */
  const [quoteError, setQuoteError] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [paymentFormValid, setPaymentFormValid] = useState(false);
  const quoteRequestIdRef = useRef(0);

  const buyNowNotFound =
    isBuyNowMode &&
    !activeOrderId &&
    cartLoaded &&
    !addressesLoading &&
    (buyNowVariantId == null || buyNowCartLine == null);

  const loadAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const list = await listAddresses();
      setAddresses(list);
      if (list.length > 0) {
        const def = list.find((a) => a.isDefault);
        let chosenId;
        if (def && isCebuProvince(def)) {
          chosenId = def.id;
        } else {
          const firstCebu = list.find(isCebuProvince);
          chosenId = firstCebu ? firstCebu.id : list[0].id;
        }
        setSelectedAddressId(chosenId);
      } else {
        setSelectedAddressId(null);
      }
    } catch {
      setBanner({ key: 'addr-load', content: 'Could not load shipping addresses. Please try again.' });
      setAddresses([]);
      setSelectedAddressId(null);
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    loadAddresses();
  }, [authStatus, loadAddresses]);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId],
  );

  useEffect(() => {
    if (!resumeOrderId || authStatus !== 'authenticated') {
      setResumeLoading(false);
      return;
    }
    let cancelled = false;
    setResumeLoading(true);
    getOrder(resumeOrderId)
      .then((o) => {
        if (cancelled) return;
        if (o.status === 'PAID') {
          navigate(`/checkout/success/${resumeOrderId}`, { replace: true });
          return;
        }
        if (o.status === 'FAILED') {
          navigate(`/checkout/failed/${resumeOrderId}`, { replace: true });
          return;
        }
        if (o.status === 'EXPIRED' || o.status === 'CANCELLED') {
          navigate(`/checkout/expired/${resumeOrderId}`, { replace: true });
          return;
        }
        if (o.status === 'PENDING_PAYMENT') {
          setActiveOrderId(o.id);
          setCheckoutTotal(Number(o.totalAmount));
          setOrderSnapshot(o);
          const next = new URLSearchParams(searchParams);
          next.delete('orderId');
          const qs = next.toString();
          navigate({ pathname: '/checkout', search: qs ? `?${qs}` : '' }, { replace: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBanner({
            key: 'resume-order',
            content: 'Could not load that order. Try again from your orders list.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setResumeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resumeOrderId, authStatus, navigate, searchParams]);

  useEffect(() => {
    const addressId = selectedAddress?.id;
    if (!addressId || authStatus !== 'authenticated' || !cartLoaded || activeOrderId) return;
    const hasLines =
      expressCheckoutActive ? buyNowCartLine != null : items.length > 0;
    if (!hasLines) return;

    const myRequest = ++quoteRequestIdRef.current;
    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError(null);
    setShippingQuote(null);

    quoteShipping({ addressId })
      .then((result) => {
        if (cancelled || myRequest !== quoteRequestIdRef.current) return;
        setShippingQuote(result);
        setQuoteLoading(false);
        setQuoteError(null);
      })
      .catch((err) => {
        if (cancelled || myRequest !== quoteRequestIdRef.current) return;
        setShippingQuote(null);
        setQuoteLoading(false);
        if (err.errorCode === 'UNSUPPORTED_SHIPPING_REGION') {
          setQuoteError('unsupported_region');
        } else {
          setQuoteError(err.message || 'Could not calculate shipping. Please try another address.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedAddress?.id,
    authStatus,
    cartLoaded,
    activeOrderId,
    expressCheckoutActive,
    buyNowCartLine,
    items.length,
  ]);

  useEffect(() => {
    if (!activeOrderId || items.length > 0) return;
    let cancelled = false;
    getOrder(activeOrderId)
      .then((o) => {
        if (!cancelled) setOrderSnapshot(o);
      })
      .catch(() => {
        if (!cancelled) setOrderSnapshot(null);
      });
    return () => { cancelled = true; };
  }, [activeOrderId, items.length]);

  const summaryLines = useMemo(() => {
    if (expressCheckoutActive && buyNowCartLine) {
      return [{
        key: buyNowCartLine.id,
        brand: buyNowCartLine.productBrand,
        model: buyNowCartLine.productModel,
        colorway: buyNowCartLine.productColorway,
        size: buyNowCartLine.sizeLabel,
        quantity: buyNowCartLine.quantity,
        lineTotal: buyNowCartLine.lineTotal,
      }];
    }
    if (items.length > 0) {
      return items.map((item) => ({
        key: item.id,
        brand: item.productBrand,
        model: item.productModel,
        colorway: item.productColorway,
        size: item.sizeLabel,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      }));
    }
    const oItems = orderSnapshot?.items;
    if (!oItems) return [];
    return oItems.map((it) => ({
      key: it.id,
      brand: it.productBrand,
      model: it.productModel,
      colorway: it.productColorway,
      size: it.sizeLabel,
      quantity: it.quantity,
      lineTotal: it.lineTotal,
    }));
  }, [expressCheckoutActive, buyNowCartLine, items, orderSnapshot]);

  const merchandiseSubtotal = useMemo(() => {
    if (expressCheckoutActive && buyNowCartLine) {
      return buyNowCartLine.lineTotal;
    }
    if (items.length > 0) return totalPrice;
    if (orderSnapshot?.subtotalAmount != null) return Number(orderSnapshot.subtotalAmount);
    return totalPrice;
  }, [expressCheckoutActive, buyNowCartLine, items.length, totalPrice, orderSnapshot]);

  const orderPayTotal = useMemo(() => {
    if (activeOrderId) {
      if (checkoutTotal != null) return Number(checkoutTotal);
      if (orderSnapshot?.totalAmount != null) return Number(orderSnapshot.totalAmount);
      return null;
    }
    if (shippingQuote != null) return Number(shippingQuote.total);
    return null;
  }, [activeOrderId, checkoutTotal, orderSnapshot, shippingQuote]);

  const mapApiErrorToBanner = (e) => {
    if (!e || typeof e !== 'object') {
      return 'Something went wrong. Please try again.';
    }
    const status = e.status;
    const code = e.errorCode;
    if (status === 401) {
      let path = '/checkout';
      if (isBuyNowMode) {
        const qs = new URLSearchParams({ mode: 'buynow' });
        if (buyNowVariantId) qs.set('variantId', buyNowVariantId);
        path = `/checkout?${qs.toString()}`;
      }
      navigate(`/login?redirect=${encodeURIComponent(path)}`, { replace: true });
      return null;
    }
    if (status === 400 && code === 'VALIDATION_FAILED') {
      return 'Please review your cart and address.';
    }
    if (status === 404) {
      const path = typeof e.raw?.path === 'string' ? e.raw.path : '';
      if (path.includes('/checkout/initiate')) {
        return 'Selected address could not be used. Please pick another.';
      }
      return 'Something went wrong. Please try again.';
    }
    if (status === 409 && code === 'INSUFFICIENT_STOCK') {
      return (
        <span>
          One or more items are no longer in stock. Return to{' '}
          <Link to={isBuyNowMode ? '/' : '/cart'} className="font-medium underline">
            {isBuyNowMode ? 'catalog' : 'cart'}
          </Link>
          .
        </span>
      );
    }
    if (status === 409 && code === 'ORDER_NOT_PAYABLE') {
      return 'Order is no longer payable. Please start over.';
    }
    if (status === 400 && code === 'EMPTY_CART') {
      return (
        <span>
          Your cart is empty.{' '}
          <Link to="/cart" className="font-medium underline">Back to cart</Link>
        </span>
      );
    }
    if (status === 0 || status >= 500) {
      return 'Something went wrong. Please try again.';
    }
    return e.message || 'Something went wrong. Please try again.';
  };

  const runPayStep = async (orderId, method) => {
    const pay = await payOrder(orderId, method);
    if (pay.paymentStatus === 'FAILED') {
      setBanner({
        key: `pay-fail-${Date.now()}`,
        content: 'Payment failed. Please try again or use a different method.',
      });
      return false;
    }
    if (pay.orderStatus === 'PAID' && pay.paymentStatus === 'AUTHORIZED') {
      await loadCart();
      setActiveOrderId(null);
      setOrderSnapshot(null);
      setCheckoutTotal(null);
      navigate(`/orders/${orderId}?placed=true`, { replace: false });
      return true;
    }
    setBanner({
      key: `pay-state-${Date.now()}`,
      content: 'Something went wrong. Please try again.',
    });
    return false;
  };

  const handlePlaceOrder = async () => {
    if (placing) return;
    setBanner(null);

    if (activeOrderId) {
      setPlacing(true);
      try {
        await runPayStep(activeOrderId, paymentMethod);
      } catch (e) {
        const msg = mapApiErrorToBanner(e);
        if (msg) setBanner({ key: `err-${Date.now()}`, content: msg });
      } finally {
        setPlacing(false);
      }
      return;
    }

    if (!selectedAddressId || addresses.length === 0) return;

    setPlacing(true);
    let newOrderId = null;
    try {
      const initBody = { addressId: selectedAddressId };
      if (expressCheckoutActive && buyNowCartLine && buyNowVariantId) {
        initBody.items = [{
          variantId: buyNowVariantId,
          quantity: buyNowCartLine.quantity,
        }];
      }
      const init = await initiateCheckout(initBody);
      newOrderId = init.orderId;
      setActiveOrderId(init.orderId);
      setCheckoutTotal(Number(init.totalAmount));
      await loadCart();
      await runPayStep(init.orderId, paymentMethod);
    } catch (e) {
      if (!newOrderId) {
        setActiveOrderId(null);
        setOrderSnapshot(null);
        setCheckoutTotal(null);
      }
      if (e && typeof e === 'object' && e.errorCode === 'UNSUPPORTED_SHIPPING_REGION') {
        setQuoteError('unsupported_region');
      }
      const msg = mapApiErrorToBanner(e);
      if (msg) setBanner({ key: `err-${Date.now()}`, content: msg });
    } finally {
      setPlacing(false);
    }
  };

  if (authStatus !== 'authenticated') {
    return <p className="text-ink-soft">Loading…</p>;
  }

  if (!cartLoaded || addressesLoading || resumeLoading) {
    return <p className="text-ink-soft">Loading checkout…</p>;
  }

  if (buyNowNotFound) {
    return (
      <div className="max-w-2xl mx-auto py-4">
        <h1 className="text-3xl font-bold mb-6 text-ink">Express checkout</h1>
        <p className="text-ink-soft mb-6">
          We couldn&apos;t find that item in your cart. Return to catalog.
        </p>
        <Link to="/" className="btn-primary inline-flex">Back to catalog</Link>
      </div>
    );
  }

  if (!isBuyNowMode && items.length === 0 && !activeOrderId) {
    return <Navigate to="/cart" replace />;
  }

  const hasAddresses = addresses.length > 0;
  const payReady = activeOrderId
    ? orderPayTotal != null
    : !quoteLoading &&
      quoteError !== 'unsupported_region' &&
      orderPayTotal != null;
  const paymentReady = paymentMethod != null && paymentFormValid;
  const canSubmit =
    !placing &&
    !cartLoading &&
    (hasAddresses || activeOrderId) &&
    (summaryLines.length > 0 || (activeOrderId && orderPayTotal != null)) &&
    payReady &&
    paymentReady;

  return (
    <div className="max-w-2xl mx-auto py-4">
      <h1 className="text-3xl font-bold mb-6 text-ink">
        {expressCheckoutActive ? 'Buy Now — Express checkout' : 'Checkout'}
      </h1>

      {banner && (
        <CheckoutErrorBanner
          message={banner.content}
          onDismiss={() => setBanner(null)}
        />
      )}

      {activeOrderId && items.length === 0 && !isBuyNowMode && (
        <p className="text-sm text-ink-soft mb-4">
          Your cart was cleared for this order. Complete payment below, or{' '}
          <Link to="/orders" className="text-teal hover:underline">view your orders</Link>.
        </p>
      )}

      <section className="bg-white border border-cream-border rounded-lg p-6 mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-semibold text-lg text-ink">Order summary</h2>
          {!isBuyNowMode && (
            <Link to="/cart" className="text-sm text-teal hover:text-teal-dark hover:underline font-medium">
              Edit cart
            </Link>
          )}
        </div>
        {summaryLines.length === 0 ? (
          <p className="text-sm text-ink-soft">Loading line items…</p>
        ) : (
          <ul className="space-y-4 mb-4">
            {summaryLines.map((line) => (
              <li key={line.key} className="flex justify-between gap-4 text-sm border-b border-cream-border pb-4 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-xs uppercase text-ink-soft">{line.brand}</p>
                  <p className="font-medium text-ink">{line.model}</p>
                  <p className="text-ink-soft">
                    {line.colorway} · Size {line.size} · Qty {line.quantity}
                  </p>
                </div>
                <p className="font-semibold text-ink flex-shrink-0">{formatPeso(line.lineTotal)}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-2 text-sm border-t border-cream-border pt-4">
          <div className="flex justify-between">
            <span className="text-ink-soft">Subtotal</span>
            <span className="text-ink">{formatPeso(merchandiseSubtotal)}</span>
          </div>
          <div className="flex justify-between items-start gap-2">
            <span className="text-ink-soft flex-shrink-0">Shipping</span>
            <div className="text-right">
              {activeOrderId ? (
                orderSnapshot?.shippingFee != null ? (
                  <span className="text-ink">{shippingLineLabel(orderSnapshot.shippingFee)}</span>
                ) : (
                  <span className="text-ink-soft">…</span>
                )
              ) : quoteLoading ? (
                <span className="text-ink-soft">Calculating…</span>
              ) : quoteError === 'unsupported_region' ? (
                <span className="text-danger text-sm">Not available</span>
              ) : shippingQuote ? (
                <>
                  <span className="text-ink">{shippingLineLabel(shippingQuote.shippingFee)}</span>
                  <p className="text-xs text-ink-faint mt-0.5 max-w-[14rem] ml-auto">
                    {shippingCaption(shippingQuote.tier, shippingQuote.city)}
                  </p>
                </>
              ) : (
                <span className="text-ink-soft">—</span>
              )}
            </div>
          </div>
          <div className="flex justify-between font-semibold text-ink pt-2">
            <span>Total</span>
            <span>
              {activeOrderId
                ? (orderPayTotal != null ? formatPeso(orderPayTotal) : '…')
                : quoteLoading || orderPayTotal == null
                  ? '…'
                  : formatPeso(orderPayTotal)}
            </span>
          </div>
        </div>
      </section>

      <section className="bg-white border border-cream-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold text-lg mb-4 text-ink">Shipping address</h2>
        {!hasAddresses ? (
          <div>
            <p className="text-sm text-ink-soft mb-4">
              Add a shipping address before checking out.
            </p>
            <Link
              to={isBuyNowMode ? '/profile?reason=checkout&checkoutMode=buynow#saved-addresses' : '/profile#saved-addresses'}
              className="btn-secondary inline-flex"
            >
              Add address in profile
            </Link>
          </div>
        ) : (
          <>
            {quoteError === 'unsupported_region' && (
              <div className="mb-4 bg-danger-soft border border-danger/30 rounded-lg px-4 py-3 text-sm text-danger">
                VaultKicks currently only ships within Cebu Province. Please choose a Cebu address below, or add one
                in your profile.
              </div>
            )}
            {quoteError != null && quoteError !== 'unsupported_region' && (
              <div className="mb-4 bg-danger-soft border border-danger/30 rounded-lg px-4 py-3 text-sm text-danger">
                {quoteError}
              </div>
            )}
            <fieldset className="space-y-3">
              <legend className="sr-only">Choose shipping address</legend>
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={`flex gap-3 p-3 rounded-md border cursor-pointer ${
                    selectedAddressId === a.id ? 'border-teal bg-cream-dark' : 'border-cream-border'
                  } ${!isCebuProvince(a) ? 'opacity-60' : ''}`}
                >
                  <input
                    type="radio"
                    name="checkout-address"
                    value={a.id}
                    className="mt-1"
                    checked={selectedAddressId === a.id}
                    onChange={() => setSelectedAddressId(a.id)}
                  />
                  <div className="text-sm text-ink">
                    <p className="font-medium">{a.recipientName}</p>
                    <p className="text-ink-soft">{a.phone}</p>
                    <p>
                      {a.addressLine1}
                      {a.addressLine2 ? `, ${a.addressLine2}` : ''}
                    </p>
                    <p>
                      {a.city}, {a.province} {a.zipCode}
                    </p>
                    {!isCebuProvince(a) && (
                      <p className="text-xs text-danger mt-1">
                        Unsupported region — VaultKicks ships within Cebu only
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </section>

      {(hasAddresses || activeOrderId) && (
        <>
          <section className="bg-white border border-cream-border rounded-lg p-6 mb-6">
            <h2 className="font-semibold text-lg mb-4 text-ink">Payment method</h2>
            <PaymentMethodSelector
              value={paymentMethod}
              onChange={setPaymentMethod}
              onValidityChange={setPaymentFormValid}
            />
          </section>
          <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={!canSubmit}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {placing
            ? 'Processing…'
            : activeOrderId
              ? `Retry payment — ${orderPayTotal != null ? formatPeso(orderPayTotal) : '…'}`
              : quoteLoading || orderPayTotal == null
                ? 'Calculating…'
                : `Place Order — ${formatPeso(orderPayTotal)}`}
        </button>
        </>
      )}

      <Link
        to={isBuyNowMode ? '/' : '/cart'}
        className="block text-center text-sm text-ink-soft hover:text-ink mt-6"
      >
        {isBuyNowMode ? '← Back to catalog' : '← Back to cart'}
      </Link>
    </div>
  );
}
