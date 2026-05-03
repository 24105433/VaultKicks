import { api } from './client.js';

export function getOrder(orderId) {
  return api.get(`/orders/${orderId}`);
}
