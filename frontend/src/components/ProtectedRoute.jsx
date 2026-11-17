import { Navigate, useLocation } from 'react-router-dom';
import { clearToken, getSession, getToken, setFlash } from '../auth.js';
import AppShell from './AppShell.jsx';

// Shows the page inside the app shell; visitors go to the shop or to /login.
export default function ProtectedRoute() {
  const { pathname, search } = useLocation();
  const session = getSession();
  if (!session) {
    // The home page of a visitor is the public shop.
    if (pathname === '/') {
      if (getToken()) clearToken();
      return <Navigate to="/shop" replace />;
    }
    if (getToken()) {
      clearToken();
      setFlash('Session expired, please log in again');
    }
    return <Navigate to={`/login?returnTo=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <AppShell session={session} />;
}
