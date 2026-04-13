import { create } from 'zustand';
import { useAuthStore } from './authStore.js';

export const useCartStore = create((set, get) => ({
  items: [],
  guestItems: [],
  promoCode: '',
  bumpTs: 0,

  _activeList: () => {
    const auth = useAuthStore.getState().isAuthenticated;
    return auth ? get().items : get().guestItems;
  },

  _setActive: (updater) => {
    const auth = useAuthStore.getState().isAuthenticated;
    if (auth) {
      set((s) => ({ items: typeof updater === 'function' ? updater(s.items) : updater }));
    } else {
      set((s) => ({
        guestItems: typeof updater === 'function' ? updater(s.guestItems) : updater,
      }));
    }
  },

  setPromoCode: (code) => set({ promoCode: String(code || '').trim().toUpperCase() }),

  addItem: (product, sizeVariant, qty) => {
    if (!sizeVariant.available || sizeVariant.stockOnHand < 1) return;
    const unitPrice = sizeVariant.priceOverride ?? product.basePrice;
    const key = sizeVariant.id;
    const max = sizeVariant.stockOnHand;
    const item = {
      productId: product.id,
      sizeVariantId: key,
      sizeLabel: sizeVariant.sizeLabel,
      qty: Math.min(qty, max),
      unitPrice,
      productSnapshot: {
        brand: product.brand,
        model: product.model,
        imageUrl: product.images?.[0]?.imageUrl,
      },
    };
    get()._setActive((list) => {
      const i = list.findIndex((x) => x.sizeVariantId === key);
      if (i >= 0) {
        const nextQty = Math.min(list[i].qty + qty, max);
        const copy = [...list];
        copy[i] = { ...copy[i], qty: nextQty };
        return copy;
      }
      return [...list, item];
    });
    set({ bumpTs: Date.now() });
  },

  removeItem: (sizeVariantId) => {
    get()._setActive((list) => list.filter((x) => x.sizeVariantId !== sizeVariantId));
  },

  updateQty: (sizeVariantId, qty, maxStock) => {
    if (qty < 1) {
      get().removeItem(sizeVariantId);
      return;
    }
    const q = Math.min(qty, maxStock);
    get()._setActive((list) =>
      list.map((x) => (x.sizeVariantId === sizeVariantId ? { ...x, qty: q } : x))
    );
  },

  mergeGuestCart: () => {
    const guest = get().guestItems;
    if (!guest.length) return;
    set((s) => {
      const merged = [...s.items];
      for (const g of guest) {
        const i = merged.findIndex((x) => x.sizeVariantId === g.sizeVariantId);
        if (i >= 0) {
          merged[i] = { ...merged[i], qty: merged[i].qty + g.qty };
        } else {
          merged.push(g);
        }
      }
      return { items: merged, guestItems: [] };
    });
  },

  clear: () => set({ items: [], guestItems: [], promoCode: '' }),

  subtotal: () => {
    const list = get()._activeList();
    return list.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  },

  shippingFee: () => {
    const sub = get().subtotal();
    return sub > 5000 ? 0 : 150;
  },

  discountAmount: () => {
    const sub = get().subtotal();
    if (get().promoCode === 'VAULT10') {
      return Math.round(sub * 0.1);
    }
    return 0;
  },

  total: () => {
    const sub = get().subtotal();
    const ship = get().shippingFee();
    const disc = get().discountAmount();
    return Math.max(0, sub + ship - disc);
  },

  itemCount: () => {
    const list = get()._activeList();
    return list.reduce((n, i) => n + i.qty, 0);
  },

  getLineItemsForOrder: () => get()._activeList().map((x) => ({ ...x })),
}));
