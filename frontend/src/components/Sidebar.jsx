import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { getSession } from '../auth.js';
import { NAV } from '../nav.js';
import Brand from './Brand.jsx';

// Left navigation; on small screens it slides in as a drawer.
export default function Sidebar({ open, onClose }) {
  const isAdmin = getSession()?.role === 'ADMIN';
  return (
    <aside className={open ? 'sidebar open' : 'sidebar'} id="sidebar">
      <Brand />
      <button type="button" className="btn btn-ghost btn-icon btn-sm sidebar-close"
        aria-label="Close menu" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>

      <div className="nav-label" id="nav-label">Menu</div>
      <nav className="nav" aria-labelledby="nav-label">
        {NAV.filter((item) => (isAdmin ? !item.userOnly : !item.adminOnly)).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <strong>Demo frontend</strong>
        For the Spring Boot order API on port 8081.
      </div>
    </aside>
  );
}
