const STORAGE_KEY = 'vk:checkout';

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Read existing in-progress checkout key, or generate and persist a new one. */
export function ensureCheckoutKey() {
  const current = readStorage();
  if (current?.idempotencyKey) return current.idempotencyKey;
  const idempotencyKey = generateUUID();
  writeStorage({ idempotencyKey, orderId: null });
  return idempotencyKey;
}

export function setOrderId(orderId) {
  const current = readStorage();
  if (!current) return;
  writeStorage({ ...current, orderId });
}

export function getCurrentCheckout() {
  return readStorage();
}

export function endCheckout() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
