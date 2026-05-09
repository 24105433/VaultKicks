import { api } from './client.js';

export function getBrands() {
  return api.get('/admin/brands');
}

export function createBrand({ name }) {
  return api.post('/admin/brands', { name });
}
