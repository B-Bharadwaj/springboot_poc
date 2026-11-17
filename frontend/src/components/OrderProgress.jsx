import { Check } from 'lucide-react';

const STEPS = [['PLACED', 'Placed'], ['SHIPPED', 'Shipped'], ['DELIVERED', 'Delivered']];

// Three steps, filled up to the order's status; no dates exist.
export default function OrderProgress({ status }) {
  // -1 for an old status such as NEW: no step is filled.
  const current = STEPS.findIndex(([key]) => key === status);
  return (
    <ol className="progress" aria-label={`Order progress: ${current < 0 ? status : STEPS[current][1]}`}>
      {STEPS.map(([key, label], i) => (
        <li key={key} className={i <= current ? 'progress-step done' : 'progress-step'}
          aria-current={i === current ? 'step' : undefined}>
          <span className="progress-dot" aria-hidden="true">
            {i <= current ? <Check size={12} strokeWidth={3} /> : i + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}
