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

// === Colorways (F10b) ===

export function listColorways(productId) {
  return api.get(`/admin/products/${productId}/colorways`);
}

export function createColorway(productId, payload) {
  return api.post(`/admin/products/${productId}/colorways`, payload);
}

export function updateColorway(productId, colorwayId, payload) {
  return api.patch(`/admin/products/${productId}/colorways/${colorwayId}`, payload);
}

// === Verification (used in F7b but exposed here) ===

export function verifyProduct(id, notes) {
  return api.post(`/admin/products/${id}/verify`, { notes: notes || '' });
}

export function rejectProduct(id, notes) {
  return api.post(`/admin/products/${id}/reject`, { notes });
}

// === Size variants (colorway-scoped, F10b) ===

export function upsertSizeVariant(productId, colorwayId, payload) {
  return api.post(`/admin/products/${productId}/colorways/${colorwayId}/variants`, payload);
}

export function deactivateSizeVariant(productId, colorwayId, variantId) {
  return api.delete(`/admin/products/${productId}/colorways/${colorwayId}/variants/${variantId}`);
}

// === Images (colorway-scoped, F10b) ===

export function addImage(productId, colorwayId, payload) {
  return api.post(`/admin/products/${productId}/colorways/${colorwayId}/images`, payload);
}

export function removeImage(productId, colorwayId, imageId) {
  return api.delete(`/admin/products/${productId}/colorways/${colorwayId}/images/${imageId}`);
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
