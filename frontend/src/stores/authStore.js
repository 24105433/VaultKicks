import { create } from 'zustand';
import * as authApi from '../api/auth.js';
import { useCartStore } from './cartStore.js';

/**
 * Auth store. Single source of truth for current user and authentication state.
 *
 * State machine:
 *   bootstrapping → (authenticated | unauthenticated)
 *   authenticated → unauthenticated (on logout or 401)
 *   unauthenticated → authenticated (on login or register)
 */
export const useAuthStore = create((set, get) => ({
  // 'bootstrapping' before first /me call resolves; then 'authenticated' or 'unauthenticated'
  status: 'bootstrapping',
  user: null,

  /** Called once at app mount. Resolves auth state from session cookie. */
  bootstrap: async () => {
    try {
      const user = await authApi.getMe();
      set({ status: 'authenticated', user });
    } catch (e) {
      // 401 means not logged in — expected, not an error to surface.
      set({ status: 'unauthenticated', user: null });
    }
  },

  login: async (email, password) => {
    await authApi.login(email, password);
    // Login endpoint doesn't return user info, so fetch /me right after.
    const user = await authApi.getMe();
    set({ status: 'authenticated', user });
    return user;
  },

  register: async (form) => {
    await authApi.register(form);
    // Backend does NOT auto-login on register — explicitly log in afterward.
    await authApi.login(form.email, form.password);
    const user = await authApi.getMe();
    set({ status: 'authenticated', user });
    return user;
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      set({ status: 'unauthenticated', user: null });
      useCartStore.getState().reset();
    }
  },

  refreshUser: async () => {
    try {
      const user = await authApi.getMe();
      set({ user });
    } catch {
      // silent — caller already saw the success
    }
  },

  isAdmin: () => get().user?.role === 'ADMIN',
}));
