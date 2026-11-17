import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const ICONS = { error: CircleAlert, success: CircleCheck, info: Info };
const DURATION_MS = 5000;
const ToastContext = createContext(null);

// Pages call useToast().success('Saved') or .error('...').
export function useToast() {
  return useContext(ToastContext);
}

// Holds the list of toasts and draws them bottom right.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, text) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, type, text }]);
    setTimeout(() => dismiss(id), DURATION_MS);
  }, [dismiss]);

  const value = useMemo(() => ({
    success: (text) => show('success', text),
    error: (text) => show('error', text),
    info: (text) => show('info', text),
  }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className={`toast toast-${t.type}`}>
              <Icon size={18} aria-hidden="true" />
              <span className="alert-text">{t.text}</span>
              <button type="button" className="alert-close" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
