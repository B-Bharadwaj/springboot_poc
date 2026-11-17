import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut } from 'lucide-react';
import { clearToken } from '../auth.js';
import { RoleBadge } from './Badge.jsx';

// Avatar button with a dropdown: who is logged in, and Logout.
export default function UserMenu({ session }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  // While open: a click outside or Escape closes the menu.
  useEffect(() => {
    if (!open) return undefined;
    const onMouseDown = (e) => !rootRef.current.contains(e.target) && setOpen(false);
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current.focus();
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function logout() {
    clearToken();
    navigate('/login', { replace: true });
  }

  return (
    <div className="user-menu" ref={rootRef}>
      <button type="button" className="user-button" ref={buttonRef} aria-haspopup="menu"
        aria-expanded={open} aria-label={`Account menu for ${session.email}`} onClick={() => setOpen(!open)}>
        <span className="avatar" aria-hidden="true">{session.email.charAt(0)}</span>
        <span className="user-email">{session.email}</span>
        <RoleBadge role={session.role} />
        <ChevronDown className="chevron" size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <small>Signed in as</small>
            <span className="menu-email">{session.email}</span>
            <RoleBadge role={session.role} />
          </div>
          <button type="button" className="menu-item" role="menuitem" onClick={logout}>
            <LogOut size={16} aria-hidden="true" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
