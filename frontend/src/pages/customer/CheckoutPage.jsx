import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore.js';
import { useCartStore } from '../../stores/cartStore.js';
import { useOrderStore } from '../../stores/orderStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { formatPrice } from '../../utils/formatters.js';
import { delay } from '../../utils/delay.js';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuthStore();
  const {
    getLineItemsForOrder,
    subtotal,
    shippingFee,
    discountAmount,
    total,
    clear,
  } = useCartStore();
  const placeOrder = useOrderStore((s) => s.placeOrder);

  const [step, setStep] = useState(1);
  const [selectedAddrId, setSelectedAddrId] = useState(
    () => currentUser?.addresses?.find((a) => a.isDefault)?.id || ''
  );
  const [showNewAddr, setShowNewAddr] = useState(false);
  const addAddress = useAuthStore((s) => s.addAddress);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      label: '',
      recipientName: '',
      phone: '',
      street: '',
      barangay: '',
      city: '',
      province: '',
      zipCode: '',
      isDefault: false,
    },
  });

  const lines = getLineItemsForOrder();
  const addr = currentUser?.addresses?.find((a) => a.id === selectedAddrId);

  const onNewAddress = handleSubmit((data) => {
    addAddress(data);
    const u = useAuthStore.getState().currentUser;
    const last = u?.addresses?.[u.addresses.length - 1];
    if (last) setSelectedAddrId(last.id);
    setShowNewAddr(false);
    reset();
  });

  const onPlaceOrder = async () => {
    await delay(400);
    const orderId = placeOrder({
      cartItems: lines,
      addressId: selectedAddrId,
      userId: currentUser.id,
      subtotal: subtotal(),
      shippingFee: shippingFee(),
      discount: discountAmount(),
      total: total(),
    });
    clear();
    navigate('/checkout/payment', { state: { orderId } });
  };

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-vault-text-secondary">Your cart is empty.</p>
        <Button className="mt-4" onClick={() => navigate('/catalog')}>
          Shop catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Checkout</h1>

      <div className="mt-6 flex items-center justify-center gap-2 text-sm">
        {['Address', 'Review', 'Payment'].map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${
                step > i + 1
                  ? 'border-vault-success bg-vault-success/20 text-vault-success'
                  : step === i + 1
                    ? 'border-vault-accent bg-vault-accent text-vault-bg'
                    : 'border-vault-border text-vault-muted'
              }`}
            >
              {i + 1}
            </span>
            <span
              className={
                step === i + 1 ? 'text-vault-text' : 'text-vault-text-secondary'
              }
            >
              {label}
            </span>
            {i < 2 && <span className="text-vault-muted px-1">→</span>}
          </div>
        ))}
      </div>

      <div className="relative mt-10 min-h-[320px] overflow-hidden">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="font-display text-2xl tracking-wide">
                Step 1 — Shipping address
              </h2>
              <div className="mt-4 space-y-3">
                {currentUser?.addresses?.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAddrId(a.id)}
                    className={`w-full rounded-xl border p-4 text-left text-sm transition-colors ${
                      selectedAddrId === a.id
                        ? 'border-vault-accent bg-vault-accent/5'
                        : 'border-vault-border bg-vault-card hover:border-vault-accent/40'
                    }`}
                  >
                    <span className="font-semibold text-vault-text">{a.label}</span>
                    {a.isDefault && (
                      <span className="ml-2 text-xs text-vault-accent">Default</span>
                    )}
                    <p className="mt-1 text-vault-text-secondary">
                      {a.recipientName} · {a.phone}
                    </p>
                    <p className="text-vault-text-secondary">
                      {a.street}, {a.barangay}, {a.city}, {a.province} {a.zipCode}
                    </p>
                  </button>
                ))}
              </div>
              {!showNewAddr ? (
                <button
                  type="button"
                  onClick={() => setShowNewAddr(true)}
                  className="mt-4 text-sm font-medium text-vault-accent hover:underline"
                >
                  + Add New Address
                </button>
              ) : (
                <form
                  onSubmit={onNewAddress}
                  className="mt-4 space-y-3 rounded-xl border border-vault-border bg-vault-card p-4"
                >
                  {[
                    ['label', 'Label'],
                    ['recipientName', 'Recipient name'],
                    ['phone', 'Phone'],
                    ['street', 'Street'],
                    ['barangay', 'Barangay'],
                    ['city', 'City'],
                    ['province', 'Province'],
                    ['zipCode', 'ZIP code'],
                  ].map(([name, ph]) => (
                    <input
                      key={name}
                      {...register(name, { required: true })}
                      placeholder={ph}
                      className="w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
                    />
                  ))}
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" {...register('isDefault')} />
                    Set as default
                  </label>
                  <div className="flex gap-2">
                    <Button type="submit">Save address</Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setShowNewAddr(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
              <div className="mt-8">
                <Button
                  disabled={!selectedAddrId}
                  onClick={() => setStep(2)}
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="font-display text-2xl tracking-wide">
                Step 2 — Order review
              </h2>
              <ul className="mt-4 space-y-3">
                {lines.map((l) => (
                  <li
                    key={l.sizeVariantId}
                    className="flex gap-3 rounded-lg border border-vault-border p-3"
                  >
                    <img
                      src={l.productSnapshot.imageUrl}
                      alt=""
                      className="h-16 w-16 rounded object-cover"
                    />
                    <div className="text-sm">
                      <p className="font-medium">{l.productSnapshot.model}</p>
                      <p className="text-vault-text-secondary">
                        {l.sizeLabel} × {l.qty}
                      </p>
                      <p className="font-mono">{formatPrice(l.unitPrice * l.qty)}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {addr && (
                <div className="mt-6 rounded-lg border border-vault-border bg-vault-bg-secondary p-4 text-sm">
                  <p className="font-semibold">Ship to</p>
                  <p className="mt-1 text-vault-text-secondary">
                    {addr.recipientName}, {addr.phone}
                  </p>
                  <p className="text-vault-text-secondary">
                    {addr.street}, {addr.barangay}, {addr.city}
                  </p>
                </div>
              )}
              <div className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatPrice(subtotal())}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono">
                    {shippingFee() === 0 ? 'FREE' : formatPrice(shippingFee())}
                  </span>
                </div>
                {discountAmount() > 0 && (
                  <div className="flex justify-between text-vault-success">
                    <span>Discount</span>
                    <span>−{formatPrice(discountAmount())}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span className="font-mono text-vault-accent">
                    {formatPrice(total())}
                  </span>
                </div>
              </div>
              <p className="mt-4 text-xs text-vault-warning">
                Your items will be reserved for 10 minutes once payment begins.
              </p>
              <div className="mt-6 flex gap-2">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={onPlaceOrder}>Place Order & Pay</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
