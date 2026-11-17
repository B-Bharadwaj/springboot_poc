import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Package, ShieldCheck, Store } from 'lucide-react';
import Brand from './Brand.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const STATUSES = ['PLACED', 'SHIPPED', 'DELIVERED'];

const POINTS = [
  [ShieldCheck, 'JWT login with USER and ADMIN roles'],
  [Package, 'Products with stock checked on every order'],
  [ClipboardList, 'Paged, sortable order history'],
];

// Split screen: branded panel on the left, the form on the right.
export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <Brand to="/overview" className="auth-brand" />
        <div className="auth-pitch">
          <p className="auth-headline">Orders, stock and roles in one small API.</p>
          <p className="auth-sub">A Spring Boot order-management backend, with this React app as its demo.</p>
        </div>
        <ul className="status-track" aria-label="Order statuses">
          {STATUSES.map((status) => <li key={status}><span>{status}</span></li>)}
        </ul>
        <ul className="auth-points">
          {POINTS.map(([Icon, text]) => (
            <li key={text}><Icon aria-hidden="true" />{text}</li>
          ))}
        </ul>
        <Link to="/overview" className="auth-aside-link">
          Take a tour <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </aside>

      <main className="auth-main">
        <div className="auth-top"><ThemeToggle /></div>
        <div className="auth-body">
          <div className="auth-head">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {children}
          {footer && <div className="auth-foot">{footer}</div>}
          {/* Secondary link: the public tour, readable before signing in. */}
          <div className="auth-explore">
            <Link to="/shop"><Store size={16} aria-hidden="true" /> Continue shopping</Link>
            {/* Phones only: the side panel with "Take a tour" is hidden there. */}
            <Link to="/overview" className="auth-tour-sm">Take a tour <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
    </div>
  );
}
