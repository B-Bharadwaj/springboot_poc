import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { getSession } from '../auth.js';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFoundPage() {
  const loggedIn = !!getSession();
  return (
    <main className="center-page">
      <Card>
        <EmptyState icon={Compass} title="Page not found"
          action={loggedIn
            ? <Link to="/" className="btn">Go to the dashboard</Link>
            : <Link to="/overview" className="btn">Go to the overview</Link>}>
          There is nothing at this address.
        </EmptyState>
      </Card>
    </main>
  );
}
