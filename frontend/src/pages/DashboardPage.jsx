import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Package, ShoppingCart, TriangleAlert, WifiOff } from 'lucide-react';
import { api, bannerMessage } from '../api.js';
import { getSession } from '../auth.js';
import { formatDate, formatPrice, orderTotal } from '../format.js';
import useLiveRefresh, { hasInProgress } from '../useLiveRefresh.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LiveIndicator from '../components/LiveIndicator.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Skeleton from '../components/Skeleton.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const RECENT_URL = '/api/orders/page?page=0&size=5&sort=createdAt,desc';

// Loads one URL; returns {data, error, reload, refresh}.
function useLoad(url) {
  const [state, setState] = useState({ data: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ data: null, error: '' });
    api(url)
      .then((data) => active && setState({ data, error: '' }))
      .catch((err) => active && setState({ data: null, error: bannerMessage(err) }));
    return () => {
      active = false;
    };
  }, [url, attempt]);

  // Background refresh: keeps what is shown until new data arrives.
  async function refresh() {
    const data = await api(url);
    setState({ data, error: '' });
  }

  return { ...state, reload: () => setAttempt((n) => n + 1), refresh };
}

// One headline number with a label and a line of explanation.
function StatCard({ icon: Icon, tone = 'accent', label, value, note, error, to, linkLabel }) {
  return (
    <Card className="stat">
      <div className="stat-top">
        <span className={`stat-icon stat-icon-${tone}`}><Icon size={20} aria-hidden="true" /></span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">
        {error ? '–' : value ?? <Skeleton width={72} height={36} />}
      </div>
      <p className={error ? 'stat-note stat-error' : 'stat-note'}>{error || note}</p>
      <Link to={to} className="stat-link">{linkLabel} <ArrowRight size={14} aria-hidden="true" /></Link>
    </Card>
  );
}

export default function DashboardPage() {
  const session = getSession();
  const isAdmin = session?.role === 'ADMIN';
  const products = useLoad('/api/products');
  const orders = useLoad(RECENT_URL);
  const inProgress = hasInProgress(orders.data?.content);
  const live = useLiveRefresh(orders.refresh, inProgress, orders.data);

  // Counted in the browser from the two list responses.
  const productCount = products.data ? products.data.length : null;
  const lowCount = isAdmin && products.data ? products.data.filter((p) => p.availability === 'LOW_STOCK').length : null;
  const orderCount = orders.data ? orders.data.totalElements : null;
  const recent = orders.data ? orders.data.content : null;

  return (
    <>
      <PageHeader title="Dashboard"
        subtitle={isAdmin ? 'You are an ADMIN, so orders from every user are counted.' : 'Products in the shop and your own orders.'}>
        <LiveIndicator polling={live.polling} paused={live.paused} inProgress={inProgress}
          orders={orders.data?.content} onToggle={live.toggle} />
        {!isAdmin && <Link to="/order" className="btn"><ShoppingCart size={18} aria-hidden="true" /> Place order</Link>}
      </PageHeader>

      <div className="stats">
        <StatCard icon={Package} label="Products" value={productCount} error={products.error}
          note="In the catalogue" to="/products" linkLabel="View products" />
        {isAdmin && (
          <StatCard icon={TriangleAlert} tone={lowCount ? 'warning' : 'success'} label="Low stock" value={lowCount}
            error={products.error} note="Marked LOW_STOCK by the backend"
            to="/products" linkLabel="Check stock" />
        )}
        <StatCard icon={ClipboardList} label={isAdmin ? 'All orders' : 'Your orders'} value={orderCount}
          error={orders.error} note={isAdmin ? 'Placed by anyone' : 'Placed by you'}
          to="/orders" linkLabel="View orders" />
      </div>

      <Card as="section" aria-labelledby="recent-title">
        <div className="section-head">
          <div>
            <h2 id="recent-title">Recent orders</h2>
            <p className="muted">The five newest{isAdmin ? ', from every user' : ' of yours'}.</p>
          </div>
          <Link to="/orders" className="btn btn-secondary btn-sm">All orders</Link>
        </div>

        {orders.error && (
          <EmptyState icon={WifiOff} title="Orders could not be loaded"
            action={<Button onClick={orders.reload}>Try again</Button>}>
            {orders.error}
          </EmptyState>
        )}

        {!recent && !orders.error && (
          <ul className="recent" aria-busy="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <li className="recent-row" key={n}>
                <Skeleton width={48} />
                <Skeleton width="40%" />
                <Skeleton width={72} height={20} radius={999} />
                <Skeleton width={64} />
              </li>
            ))}
          </ul>
        )}

        {recent && recent.length === 0 && (
          isAdmin ? (
            <EmptyState icon={ClipboardList} title="No orders have been placed yet" />
          ) : (
            <EmptyState icon={ClipboardList} title="No orders yet"
              action={<Link to="/order" className="btn">Place your first order</Link>}>
              Place your first order and it will show up here.
            </EmptyState>
          )
        )}

        {recent && recent.length > 0 && (
          <ul className="recent">
            {recent.map((order) => (
              <li className="recent-row" key={order.id}>
                <span className="recent-id">Order ID {order.id}</span>
                <span className="recent-main">
                  <span className="product-name">{order.userName}</span>
                  <span className="recent-meta">
                    Order no {order.orderNumber} · {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                  </span>
                </span>
                <StatusBadge status={order.status} />
                <span className="recent-total num">{formatPrice(orderTotal(order.items))}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
