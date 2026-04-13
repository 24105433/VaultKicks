import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore.js';
import { useCartStore } from '../../stores/cartStore.js';
import { useProductStore } from '../../stores/productStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { formatPrice } from '../../utils/formatters.js';

export function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const items = useCartStore((s) =>
    isAuthenticated ? s.items : s.guestItems
  );
  const {
    setPromoCode,
    promoCode,
    subtotal,
    shippingFee,
    discountAmount,
    total,
    updateQty,
    removeItem,
  } = useCartStore();
  const getProduct = useProductStore((s) => s.getProductById);

  const empty = !items.length;

  const onCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Cart</h1>

      {!isAuthenticated && !empty && (
        <div className="mt-6 rounded-xl border border-vault-accent/30 bg-vault-accent/5 p-4 text-sm">
          <p className="text-vault-text">
            Sign in to save your cart and checkout.
          </p>
          <div className="mt-3 flex gap-2">
            <Link to="/login?redirect=/cart">
              <Button variant="primary">Login</Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary">Register</Button>
            </Link>
          </div>
        </div>
      )}

      {empty ? (
        <div className="mx-auto mt-16 max-w-md text-center">
          <div className="mx-auto mb-6 flex h-32 w-32 items-center justify-center rounded-full border border-dashed border-vault-border text-4xl text-vault-muted">
            🛒
          </div>
          <p className="text-vault-text-secondary">Your cart is empty.</p>
          <Link to="/catalog" className="mt-6 inline-block">
            <Button>Start Shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="space-y-4">
            {items.map((line) => {
              const p = getProduct(line.productId);
              const max =
                p?.sizeVariants.find((v) => v.id === line.sizeVariantId)
                  ?.stockOnHand ?? line.qty;
              return (
                <li
                  key={line.sizeVariantId}
                  className="flex gap-4 rounded-xl border border-vault-border bg-vault-card p-4"
                >
                  <img
                    src={line.productSnapshot.imageUrl}
                    alt=""
                    className="h-24 w-24 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase text-vault-accent">
                      {line.productSnapshot.brand}
                    </p>
                    <p className="font-medium text-vault-text line-clamp-2">
                      {line.productSnapshot.model}
                    </p>
                    <p className="text-sm text-vault-text-secondary">
                      Size {line.sizeLabel}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <div className="flex items-center rounded border border-vault-border">
                        <button
                          type="button"
                          className="px-2 py-1"
                          onClick={() =>
                            updateQty(line.sizeVariantId, line.qty - 1, max)
                          }
                        >
                          −
                        </button>
                        <span className="min-w-[2rem] text-center font-mono text-sm">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          className="px-2 py-1"
                          onClick={() =>
                            updateQty(line.sizeVariantId, line.qty + 1, max)
                          }
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-sm">
                        {formatPrice(line.unitPrice)} × {line.qty} ={' '}
                        {formatPrice(line.unitPrice * line.qty)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(line.sizeVariantId)}
                        className="text-vault-danger hover:underline text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="lg:sticky lg:top-24 h-fit space-y-4 rounded-xl border border-vault-border bg-vault-card p-5">
            <h2 className="font-display text-xl tracking-wide">Order summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-vault-text-secondary">Subtotal</span>
                <span className="font-mono">{formatPrice(subtotal())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-vault-text-secondary">Shipping</span>
                <span className="font-mono">
                  {shippingFee() === 0 ? 'FREE' : formatPrice(shippingFee())}
                </span>
              </div>
              <div>
                <label className="text-xs text-vault-muted">Promo code</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Try VAULT10"
                    className="flex-1 rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm focus:border-vault-accent focus:outline-none"
                  />
                </div>
              </div>
              {discountAmount() > 0 && (
                <div className="flex justify-between text-vault-success">
                  <span>Discount</span>
                  <span className="font-mono">−{formatPrice(discountAmount())}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-vault-border pt-3 text-base font-semibold">
                <span>Total</span>
                <span className="font-mono text-vault-accent">
                  {formatPrice(total())}
                </span>
              </div>
            </div>
            <Button className="w-full" onClick={onCheckout}>
              Proceed to Checkout
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
