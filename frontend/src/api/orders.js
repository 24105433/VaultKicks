import { api } from './client.js';

export function getOrder(orderId) {
  return api.get(`/orders/${orderId}`);
}

export function listOrders({ page = 0, size = 20 } = {}) {
  return api.get('/orders', { query: { page, size } });
}

export function cancelOrder(orderId) {
  return api.post(`/orders/${orderId}/cancel`, {});
}
