import { create } from 'zustand';

let nid = 0;

export const useToastStore = create((set) => ({
  toasts: [],
  addToast: (message, type = 'info') => {
    const id = ++nid;
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    return id;
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function toast(message, type) {
  useToastStore.getState().addToast(message, type);
}
