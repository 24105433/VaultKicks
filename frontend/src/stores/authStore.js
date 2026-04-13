import { create } from 'zustand';
import { users as seedUsers } from '../data/users.js';
import { addresses as seedAddresses } from '../data/addresses.js';
import { useCartStore } from './cartStore.js';

const deepClone = (x) => JSON.parse(JSON.stringify(x));

function attachAddresses(user) {
  const addrs = seedAddresses
    .filter((a) => a.userId === user.id)
    .map((a) => deepClone(a));
  return { ...deepClone(user), addresses: addrs, password: undefined };
}

export const useAuthStore = create((set, get) => ({
  userPool: deepClone(seedUsers),
  currentUser: null,
  isAuthenticated: false,

  login: (email, password) => {
    const pool = get().userPool;
    const found = pool.find(
      (u) =>
        u.email.toLowerCase() === String(email).toLowerCase() &&
        u.password === password
    );
    if (!found) return false;
    const withAddr = attachAddresses(found);
    set({ currentUser: withAddr, isAuthenticated: true });
    useCartStore.getState().mergeGuestCart();
    return true;
  },

  logout: () => {
    set({ currentUser: null, isAuthenticated: false });
    useCartStore.getState().clear();
  },

  register: (payload) => {
    const id = `user-reg-${Date.now()}`;
    const user = {
      id,
      email: payload.email,
      password: payload.password,
      role: 'CUSTOMER',
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ userPool: [...s.userPool, user] }));
    const { password: _pw, ...safe } = user;
    const withAddr = { ...deepClone(safe), addresses: [] };
    set({ currentUser: withAddr, isAuthenticated: true });
    useCartStore.getState().mergeGuestCart();
  },

  updateProfile: (data) => {
    const u = get().currentUser;
    if (!u) return;
    const next = {
      ...u,
      firstName: data.firstName ?? u.firstName,
      lastName: data.lastName ?? u.lastName,
      phone: data.phone ?? u.phone,
    };
    set((s) => ({
      currentUser: next,
      userPool: s.userPool.map((x) =>
        x.id === u.id
          ? {
              ...x,
              firstName: next.firstName,
              lastName: next.lastName,
              phone: next.phone,
            }
          : x
      ),
    }));
  },

  addAddress: (address) => {
    const u = get().currentUser;
    if (!u) return;
    const id = `addr-${Date.now()}`;
    const next = { ...address, id, userId: u.id };
    let list = u.addresses.map((a) => ({ ...a }));
    if (next.isDefault) {
      list = list.map((a) => ({ ...a, isDefault: false }));
    }
    set({ currentUser: { ...u, addresses: [...list, next] } });
  },

  updateAddress: (id, data) => {
    const u = get().currentUser;
    if (!u) return;
    let list = u.addresses.map((a) => (a.id === id ? { ...a, ...data } : a));
    if (data.isDefault) {
      list = list.map((a) => ({ ...a, isDefault: a.id === id }));
    }
    set({ currentUser: { ...u, addresses: list } });
  },

  deleteAddress: (id) => {
    const u = get().currentUser;
    if (!u) return;
    const filtered = u.addresses.filter((a) => a.id !== id);
    if (filtered.length && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    set({ currentUser: { ...u, addresses: filtered } });
  },
}));
