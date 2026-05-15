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
 * POST /api/checkout/initiate — creates PENDING_PAYMENT order (clears cart server-side).
 * Sends a fresh Idempotency-Key on each call.
 */
export function initiateCheckout({ addressId }) {
  const idempotencyKey = newIdempotencyKey();
  return api.post(
    '/checkout/initiate',
    { addressId },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
}

export function payOrder(orderId) {
  return api.post(`/checkout/${orderId}/pay`, {});
}
