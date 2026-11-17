import { Link, useLocation } from 'react-router-dom';
import { LogIn, Menu } from 'lucide-react';
import { currentNav } from '../nav.js';
import ThemeToggle from './ThemeToggle.jsx';
import UserMenu from './UserMenu.jsx';

// Sticky bar: menu button (small screens), page name, theme, user.
export default function TopBar({ session, menuOpen, onMenu }) {
  const { pathname } = useLocation();
  const current = currentNav(pathname);

  return (
    <header className="topbar">
      <button type="button" className="btn btn-ghost btn-icon menu-button" aria-label="Open menu"
        aria-controls="sidebar" aria-expanded={menuOpen} onClick={onMenu}>
        <Menu size={20} aria-hidden="true" />
      </button>
      <div className="crumb">
        <span>Order POC</span>
        {current && <><span aria-hidden="true">/</span><strong>{current.label}</strong></>}
      </div>
      <div className="topbar-actions">
        <ThemeToggle />
        {/* No session on public pages when logged out. */}
        {session ? <UserMenu session={session} /> : (
          <Link to="/login" className="btn btn-sm">
            <LogIn size={16} aria-hidden="true" />
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
