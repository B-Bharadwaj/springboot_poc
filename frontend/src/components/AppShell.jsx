import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import TopBar from './TopBar.jsx';

// Sidebar, top bar and the current page.
export default function AppShell({ session }) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // The drawer closes after a link is followed.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Escape closes the drawer too.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && (
        <button type="button" className="sidebar-backdrop" aria-label="Close menu" tabIndex={-1}
          onClick={() => setMenuOpen(false)} />
      )}
      <div className="shell-main">
        <TopBar session={session} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
