import { api } from './client.js';

// === Products ===

export function listAdminProducts({ page = 0, size = 20 } = {}) {
  return api.get('/admin/products', { query: { page, size } });
}

export function getAdminProduct(id) {
  return api.get(`/admin/products/${id}`);
}

export function createAdminProduct(payload) {
  return api.post('/admin/products', payload);
}

export function updateAdminProduct(id, payload) {
  return api.put(`/admin/products/${id}`, payload);
}

export function deactivateAdminProduct(id) {
  return api.delete(`/admin/products/${id}`);
}

// === Verification (used in F7b but exposed here) ===

export function verifyProduct(id, notes) {
  return api.post(`/admin/products/${id}/verify`, { notes: notes || '' });
}

export function rejectProduct(id, notes) {
  return api.post(`/admin/products/${id}/reject`, { notes });
}

// === Size variants (used in F7b) ===

export function upsertSizeVariant(productId, payload) {
  return api.post(`/admin/products/${productId}/size-variants`, payload);
}

export function deactivateSizeVariant(productId, variantId) {
  return api.delete(`/admin/products/${productId}/size-variants/${variantId}`);
}

// === Images (used in F7b) ===

export function addImage(productId, payload) {
  return api.post(`/admin/products/${productId}/images`, payload);
}

export function removeImage(productId, imageId) {
  return api.delete(`/admin/products/${productId}/images/${imageId}`);
}

// === Admin Orders ===

export function listAdminOrders({ page = 0, size = 20, status, email, orderIdPrefix } = {}) {
  const query = { page, size };
  if (status) query.status = status;
  if (email) query.email = email;
  if (orderIdPrefix) query.orderIdPrefix = orderIdPrefix;
  return api.get('/admin/orders', { query });
}

export function getAdminOrder(orderId) {
  return api.get(`/admin/orders/${orderId}`);
}
