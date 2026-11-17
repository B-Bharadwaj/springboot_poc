import Badge from './Badge.jsx';

// Label from the backend's availability fields; no stock rules here.
export function stockLevel(product) {
  if (product.availability === 'OUT_OF_STOCK') return { label: 'Out of stock', tone: 'danger' };
  if (product.availability === 'LOW_STOCK') {
    // Admins get quantity; users get stockLeft.
    if (product.stockLeft != null) return { label: `Only ${product.stockLeft} left`, tone: 'warning' };
    return { label: 'Low stock', tone: 'warning' };
  }
  return { label: 'In stock', tone: product.quantity != null ? 'success' : undefined };
}

// Pill for a product's availability, as the backend reported it.
export default function StockBadge({ product }) {
  const { label, tone } = stockLevel(product);
  return <Badge tone={tone}>{label}</Badge>;
}
