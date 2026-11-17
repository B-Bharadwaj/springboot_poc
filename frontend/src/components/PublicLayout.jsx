import { Outlet } from 'react-router-dom';
import Brand from './Brand.jsx';
import SessionButton from './SessionButton.jsx';
import ThemeToggle from './ThemeToggle.jsx';

// Light layout for public pages: no sidebar and no user menu.
export default function PublicLayout() {
  return (
    <div className="public">
      <header className="public-bar">
        <div className="public-bar-inner">
          <Brand to="/overview" className="brand public-brand" />
          <span className="public-tagline">Spring Boot order management, explained</span>
          <div className="public-actions">
            <ThemeToggle />
            <SessionButton className="btn btn-sm" />
          </div>
        </div>
      </header>
      <main className="public-main">
        <Outlet />
      </main>
    </div>
  );
}
