import { create } from 'zustand';
import * as cartApi from '../api/cart.js';

/**
 * Cart store. Source of truth for the current user's cart.
 *
 * State:
 *   loaded: boolean — true after first successful fetch (or empty fetch on logged-out)
 *   loading: boolean — a request is in flight (used for inline UI states)
 *   cartId, items, totalItemCount, totalPrice — flattened CartResponse fields
 *
 * Actions all return the response promise so callers can await + handle errors.
 * On mutation success, the full CartResponse replaces local state.
 */
const emptyCart = {
  cartId: null,
  items: [],
  totalItemCount: 0,
  totalPrice: 0,
};

function applyCart(response) {
  return {
    cartId: response?.id ?? null,
    items: response?.items ?? [],
    totalItemCount: response?.totalItemCount ?? 0,
    totalPrice: response?.totalPrice ?? 0,
  };
}

export const useCartStore = create((set) => ({
  loaded: false,
  loading: false,
  ...emptyCart,

  /** Fetch cart from server. Call on login and on bootstrap (if authenticated). */
  load: async () => {
    set({ loading: true });
    try {
      const response = await cartApi.getCart();
      set({ ...applyCart(response), loaded: true, loading: false });
    } catch (e) {
      // 401 = not authenticated. Reset to empty cart, mark loaded.
      set({ ...emptyCart, loaded: true, loading: false });
    }
  },

  /** Reset to empty (called on logout). */
  reset: () => set({ ...emptyCart, loaded: false, loading: false }),

  add: async (sizeVariantId, quantity) => {
    set({ loading: true });
    try {
      const response = await cartApi.addCartItem(sizeVariantId, quantity);
      set({ ...applyCart(response), loading: false });
      return response;
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  updateQuantity: async (itemId, quantity) => {
    set({ loading: true });
    try {
      const response = await cartApi.updateCartItem(itemId, quantity);
      set({ ...applyCart(response), loading: false });
      return response;
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  remove: async (itemId) => {
    set({ loading: true });
    try {
      const response = await cartApi.removeCartItem(itemId);
      set({ ...applyCart(response), loading: false });
      return response;
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },

  clear: async () => {
    set({ loading: true });
    try {
      const response = await cartApi.clearCart();
      set({ ...applyCart(response), loading: false });
      return response;
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },
}));
