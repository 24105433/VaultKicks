import { api } from './client.js';

export function getCart() {
  return api.get('/cart');
}

export function addCartItem(sizeVariantId, quantity) {
  return api.post('/cart/items', { sizeVariantId, quantity });
}

export function updateCartItem(itemId, quantity) {
  return api.put(`/cart/items/${itemId}`, { quantity });
}

export function removeCartItem(itemId) {
  return api.delete(`/cart/items/${itemId}`);
}

export function clearCart() {
  return api.delete('/cart');
}
