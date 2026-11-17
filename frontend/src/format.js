export function formatPrice(value) {
  return value == null ? '' : Number(value).toFixed(2);
}

export function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '';
}

// Empty input becomes null so the backend reports "required" instead of 0.
export function toNumber(value) {
  return value === '' || value == null ? null : Number(value);
}

// Sum of quantity x unit price over the lines of an order.
export function orderTotal(items) {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}
