import Badge from './Badge.jsx';

const TONES = { PLACED: 'accent', SHIPPED: 'warning', DELIVERED: 'success' };

// One colour per order status; any other value stays grey.
export default function StatusBadge({ status }) {
  return <Badge tone={TONES[status]}>{status}</Badge>;
}
