import { Link } from 'react-router-dom';
import { Boxes } from 'lucide-react';

// Logo and name; links to the Dashboard unless another target is given.
export default function Brand({ to = '/', className = 'brand' }) {
  return (
    <Link to={to} className={className}>
      <span className="brand-mark"><Boxes size={20} aria-hidden="true" /></span>
      Order POC
    </Link>
  );
}
