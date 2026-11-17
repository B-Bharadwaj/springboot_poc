import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { getSession } from '../auth.js';
import { useToast } from './Toast.jsx';

// Shows the page only to this role; others go to the Dashboard with a toast.
export default function RequireRole({ role, message = 'That page is for admins', children }) {
  const toast = useToast();
  const allowed = getSession()?.role === role;
  useEffect(() => {
    if (!allowed) toast.info(message);
  }, [allowed]);
  return allowed ? children : <Navigate to="/" replace />;
}
