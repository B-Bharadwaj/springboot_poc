import { Pause, Play } from 'lucide-react';
import { REFRESH_SECONDS } from '../useLiveRefresh.js';

// Pulsing "Live" dot and pause button only while polling; plain text when idle.
export default function LiveIndicator({ polling, paused, inProgress, orders, onToggle }) {
  // Nothing is shown before the first load.
  if (!orders) return null;

  if (!inProgress) {
    const allDelivered = orders.length > 0 && orders.every((o) => o.status === 'DELIVERED');
    return (
      <div className="live">
        <span>{allDelivered ? 'All orders delivered' : 'No orders in progress'}</span>
      </div>
    );
  }

  return (
    <div className={paused ? 'live live-paused' : 'live'}>
      <span className="live-dot" aria-hidden="true" />
      <span>
        <strong>{polling ? 'Live' : 'Paused'}</strong>
        {polling ? `, auto-refreshing every ${REFRESH_SECONDS} s` : ', auto-refresh is off'}
      </span>
      <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-pressed={paused}
        aria-label={paused ? 'Resume auto-refresh' : 'Pause auto-refresh'} onClick={onToggle}>
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      </button>
    </div>
  );
}
