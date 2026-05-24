import { api } from './client.js';

function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * POST /api/checkout/initiate — creates PENDING_PAYMENT order.
 * Without `items`: uses saved cart server-side and clears it after initiate.
 * With `items`: express checkout from those lines only; saved cart is unchanged.
 * Sends a fresh Idempotency-Key on each call.
 */
export function initiateCheckout({ addressId, items }) {
  const idempotencyKey = newIdempotencyKey();
  const body = { addressId };
  if (items != null && items.length > 0) {
    body.items = items;
  }
  return api.post(
    '/checkout/initiate',
    body,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
}

export function payOrder(orderId, paymentMethod = 'CREDIT_CARD') {
  return api.post(`/checkout/${orderId}/pay`, { paymentMethod });
}

/** POST /api/checkout/quote-shipping — shipping quote for cart subtotal + address. */
export function quoteShipping({ addressId }) {
  return api.post('/checkout/quote-shipping', { addressId });
}
