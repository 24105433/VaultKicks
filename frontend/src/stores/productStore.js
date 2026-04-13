import { create } from 'zustand';
import { products as seedProducts } from '../data/products.js';

const deepClone = (x) => JSON.parse(JSON.stringify(x));

export const useProductStore = create((set, get) => ({
  products: deepClone(seedProducts),

  getProductById: (id) => get().products.find((p) => p.id === id),

  addProduct: (product) =>
    set((s) => ({ products: [...s.products, deepClone(product)] })),

  updateProduct: (id, product) =>
    set((s) => ({
      products: s.products.map((p) => (p.id === id ? deepClone(product) : p)),
    })),

  setVerification: (id, status, extra = {}) =>
    set((s) => ({
      products: s.products.map((p) =>
        p.id === id ? { ...p, verificationStatus: status, ...extra } : p
      ),
    })),

  toggleActive: (id) =>
    set((s) => ({
      products: s.products.map((p) =>
        p.id === id ? { ...p, active: !p.active } : p
      ),
    })),
}));
