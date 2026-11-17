import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE = 'a[href], button:not(:disabled), input, select, textarea';

// Dialog or right-side drawer; Escape or an outside click closes it.
export default function Modal({ title, onClose, footer, drawer = false, children }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  // Always the latest onClose, without re-adding the listener.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    // Focus moves into the dialog and returns on close.
    const previous = document.activeElement;
    (drawer ? dialog : dialog.querySelector('input, select, textarea') || dialog).focus();

    // On the document, so it works wherever the focus is.
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      // Tab stays inside the dialog.
      const items = dialog.querySelectorAll(FOCUSABLE);
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active) || (e.shiftKey && active === first) || (!e.shiftKey && active === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (previous && previous.focus) previous.focus();
    };
  }, []);

  return (
    <div className={drawer ? 'modal-overlay drawer-overlay' : 'modal-overlay'}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={drawer ? 'modal drawer' : 'modal'} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={dialogRef}>
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
