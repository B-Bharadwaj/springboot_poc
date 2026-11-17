import { useSyncExternalStore } from 'react';

const KEY = 'cart';
const listeners = new Set();

// Keeps only well-formed lines {productId, name, price, quantity}.
function validLines(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.filter((l) => l && Number.isInteger(l.productId) && l.productId > 0 && !seen.has(l.productId)
    && typeof l.name === 'string' && typeof l.price === 'number' && Number.isFinite(l.price)
    && Number.isInteger(l.quantity) && l.quantity >= 1 && seen.add(l.productId))
    .map(({ productId, name, price, quantity }) => ({ productId, name, price, quantity }));
}

function load() {
  try {
    return validLines(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return [];
  }
}

let lines = load();

function save(next) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage blocked: the cart still works until the page closes.
  }
  listeners.forEach((fn) => fn());
}

// Another tab changed the cart: pick up its copy.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  lines = load();
  listeners.forEach((fn) => fn());
});

export const cart = {
  lines: () => lines,
  // Adding a product already in the cart raises its quantity.
  add(product) {
    const line = lines.find((l) => l.productId === product.id);
    if (line) cart.setQuantity(product.id, line.quantity + 1);
    else save([...lines, { productId: product.id, name: product.name, price: product.price, quantity: 1 }]);
  },
  // Never below 1; removing is a separate action.
  setQuantity(productId, quantity) {
    save(lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, quantity) } : l)));
  },
  remove(productId) {
    save(lines.filter((l) => l.productId !== productId));
  },
  replace(next) {
    save(validLines(next));
  },
  clear() {
    save([]);
  },
};

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Current cart lines; the component re-renders when they change.
export function useCart() {
  return useSyncExternalStore(subscribe, () => lines);
}

export function cartUnits(list) {
  return list.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartTotal(list) {
  return list.reduce((sum, l) => sum + l.price * l.quantity, 0);
}
