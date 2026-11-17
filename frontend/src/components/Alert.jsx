import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const ICONS = { error: CircleAlert, success: CircleCheck, info: Info };

// Inline message: error (red), success (green) or info (blue).
export default function Alert({ type = 'info', children, onClose }) {
  const Icon = ICONS[type] || Info;
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span className="alert-text">{children}</span>
      {onClose && (
        <button type="button" className="alert-close" aria-label="Dismiss" onClick={onClose}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
