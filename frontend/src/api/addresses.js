import { api } from './client.js';

export function listAddresses() {
  return api.get('/addresses');
}

export function createAddress(payload) {
  return api.post('/addresses', payload);
}

export function updateAddress(id, payload) {
  return api.put(`/addresses/${id}`, payload);
}

export function deleteAddress(id) {
  return api.delete(`/addresses/${id}`);
}

export function setDefaultAddress(id) {
  return api.post(`/addresses/${id}/set-default`, {});
}
