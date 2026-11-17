import { Link } from 'react-router-dom';
import { ArrowRight, LogIn } from 'lucide-react';
import { getSession } from '../auth.js';

// "Sign in" without a valid session, otherwise "Open the app".
export default function SessionButton({ className = 'btn' }) {
  if (getSession()) {
    return <Link to="/" className={className}>Open the app <ArrowRight size={16} aria-hidden="true" /></Link>;
  }
  return <Link to="/login" className={className}><LogIn size={16} aria-hidden="true" /> Sign in</Link>;
}
