import { api } from './client.js';

export function initiateCheckout(idempotencyKey, addressId) {
  return api.post(
    '/checkout/initiate',
    { addressId },
    {
      headers: { 'Idempotency-Key': idempotencyKey },
    },
  );
}

export function payOrder(orderId) {
  return api.post(`/checkout/${orderId}/pay`, {});
}
