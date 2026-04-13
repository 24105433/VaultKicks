import { create } from 'zustand';
import { orders as seedOrders } from '../data/orders.js';

const deepClone = (x) => JSON.parse(JSON.stringify(x));

function nextOrderNumber() {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const n = String(Math.floor(Math.random() * 9000) + 1000);
  return `VK-${ymd}-${n}`;
}

const sequence = [
  'PENDING_PAYMENT',
  'PAID',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
];

function canTransition(from, to) {
  if (to === 'CANCELLED') {
    return ['PENDING_PAYMENT', 'PAID', 'PACKED'].includes(from);
  }
  const fi = sequence.indexOf(from);
  const ti = sequence.indexOf(to);
  if (fi < 0 || ti < 0) return false;
  return ti === fi + 1;
}

export const useOrderStore = create((set, get) => ({
  orders: deepClone(seedOrders),

  placeOrder: ({
    cartItems,
    addressId,
    userId,
    subtotal,
    shippingFee,
    discount,
    total,
  }) => {
    const id = `ord-${Date.now()}`;
    const order = {
      id,
      orderNumber: nextOrderNumber(),
      userId,
      status: 'PENDING_PAYMENT',
      paymentStatus: 'PENDING',
      paymentProvider: 'MOCK',
      paymentReference: null,
      placedAt: new Date().toISOString(),
      addressId,
      items: deepClone(cartItems),
      subtotal,
      shippingFee,
      discount,
      total,
      shipment: null,
    };
    set((s) => ({ orders: [order, ...s.orders] }));
    return id;
  },

  cancelOrder: (orderId) => {
    set((s) => ({
      orders: s.orders.map((o) =>
        o.id === orderId &&
        ['PENDING_PAYMENT', 'PAID', 'PACKED'].includes(o.status)
          ? { ...o, status: 'CANCELLED', paymentStatus: 'FAILED' }
          : o
      ),
    }));
  },

  updateOrderStatus: (orderId, newStatus) => {
    const o = get().orders.find((x) => x.id === orderId);
    if (!o) return false;
    if (!canTransition(o.status, newStatus)) return false;
    set((s) => ({
      orders: s.orders.map((x) => {
        if (x.id !== orderId) return x;
        const next = { ...x, status: newStatus };
        if (newStatus === 'PAID' && x.status === 'PENDING_PAYMENT') {
          next.paymentStatus = 'SUCCESS';
          next.paymentReference =
            x.paymentReference || `MOCK-ADMIN-${Date.now()}`;
        }
        return next;
      }),
    }));
    return true;
  },

  markPaidFromPayment: (orderId, reference) => {
    set((s) => ({
      orders: s.orders.map((x) =>
        x.id === orderId
          ? {
              ...x,
              status: 'PAID',
              paymentStatus: 'SUCCESS',
              paymentReference: reference || `MOCK-${Date.now()}`,
            }
          : x
      ),
    }));
  },

  setPaymentFailed: (orderId) => {
    set((s) => ({
      orders: s.orders.map((x) =>
        x.id === orderId ? { ...x, paymentStatus: 'FAILED' } : x
      ),
    }));
  },

  setPaymentPending: (orderId) => {
    set((s) => ({
      orders: s.orders.map((x) =>
        x.id === orderId ? { ...x, paymentStatus: 'PENDING' } : x
      ),
    }));
  },

  updateShipment: (orderId, shipmentData) => {
    set((s) => ({
      orders: s.orders.map((x) =>
        x.id === orderId
          ? {
              ...x,
              status: 'SHIPPED',
              shipment: { ...shipmentData },
            }
          : x
      ),
    }));
  },

  getOrderById: (id) => get().orders.find((o) => o.id === id),

  getOrdersByUser: (userId) =>
    get()
      .orders.filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt)),

  getAllOrders: () =>
    [...get().orders].sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt)),
}));
