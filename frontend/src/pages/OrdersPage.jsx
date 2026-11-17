import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, WifiOff } from 'lucide-react';
import { api, bannerMessage } from '../api.js';
import { getSession } from '../auth.js';
import { formatDate, formatPrice, orderTotal } from '../format.js';
import useLiveRefresh, { hasInProgress } from '../useLiveRefresh.js';
import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LiveIndicator from '../components/LiveIndicator.jsx';
import OrderItems from '../components/OrderItems.jsx';
import OrderProgress from '../components/OrderProgress.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Skeleton from '../components/Skeleton.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Table from '../components/Table.jsx';

export default function OrdersPage() {
  const isAdmin = getSession()?.role === 'ADMIN';
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [sort, setSort] = useState('createdAt,desc');
  // null means the first load has not finished.
  const [data, setData] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // sort stays plain text, e.g. createdAt,desc.
  const url = `/api/orders/page?page=${page}&size=${size}&sort=${sort}`;
  const urlRef = useRef(url);
  urlRef.current = url;

  // Background refresh: no loading state, and errors are ignored.
  const inProgress = hasInProgress(data?.content);
  const live = useLiveRefresh(async () => {
    const result = await api(url);
    // Dropped if the page, size or sort changed meanwhile.
    if (urlRef.current !== url) return;
    setData(result);
    setError('');
  }, inProgress, data);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(url)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError('');
      })
      .catch((err) => active && setError(bannerMessage(err)))
      .finally(() => active && setLoading(false));
    // Ignores a late response after the controls changed again.
    return () => {
      active = false;
    };
  }, [page, size, sort, attempt]);

  const totalPages = data ? data.totalPages : 0;
  const totalOrders = data ? data.totalElements : 0;

  return (
    <>
      <PageHeader title={isAdmin ? 'All orders' : 'Orders'}
        subtitle={isAdmin ? 'Orders placed by users' : 'Only the orders you placed.'}>
        <LiveIndicator polling={live.polling} paused={live.paused} inProgress={inProgress}
          orders={data?.content} onToggle={live.toggle} />
        {!isAdmin && <Link to="/order" className="btn">Place order</Link>}
      </PageHeader>

      <Card className="toolbar">
        <div className="field">
          <label className="field-label" htmlFor="sort">Sort</label>
          <select id="sort" className="input" value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }}>
            <option value="createdAt,desc">Newest first</option>
            <option value="createdAt,asc">Oldest first</option>
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="size">Rows per page</label>
          <select id="size" className="input" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}>
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
        <p className="toolbar-note muted" role="status">
          {data ? `${totalOrders} ${totalOrders === 1 ? 'order' : 'orders'}` : 'Loading…'}
        </p>
      </Card>

      {error && data && <Alert type="error" onClose={() => setError('')}>{error}</Alert>}

      {!data && error && (
        <Card>
          <EmptyState icon={WifiOff} title="Orders could not be loaded"
            action={<Button onClick={() => setAttempt(attempt + 1)}>Try again</Button>}>
            {error}
          </EmptyState>
        </Card>
      )}

      {data && data.content.length === 0 && (
        <Card>
          {isAdmin ? (
            <EmptyState icon={ClipboardList} title="No orders have been placed yet" />
          ) : (
            <EmptyState icon={ClipboardList} title="No orders yet"
              action={<Link to="/order" className="btn">Place your first order</Link>}>
              Place your first order and it will show up here.
            </EmptyState>
          )}
        </Card>
      )}

      {(data ? data.content.length > 0 : !error) && (
        <div className={loading && data ? 'is-loading' : undefined}>
          <Table cards aria-busy={loading}>
            <thead>
              <tr>
                <th><span className="sr-only">Show items</span></th>
                <th>Ordered by</th>
                <th>Order no</th>
                <th>Status</th>
                <th>Created</th>
                <th className="num">Items</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {!data && [1, 2, 3, 4, 5].map((n) => (
                <tr key={n}>
                  <td><Skeleton width={28} /></td>
                  <td data-label="Ordered by"><Skeleton width={120} /></td>
                  <td data-label="Order no"><Skeleton width={32} /></td>
                  <td data-label="Status"><Skeleton width={72} height={20} radius={999} /></td>
                  <td data-label="Created"><Skeleton width={140} /></td>
                  <td className="num" data-label="Items"><Skeleton width={24} /></td>
                  <td className="num" data-label="Total"><Skeleton width={64} /></td>
                </tr>
              ))}
              {data && data.content.map((order) => {
                const open = expanded === order.id;
                return (
                  <Fragment key={order.id}>
                    <tr className={open ? 'row-click row-open' : 'row-click'}
                      onClick={() => setExpanded(open ? null : order.id)}>
                      <td>
                        {/* The button makes the row usable from the keyboard. */}
                        <button type="button" className="expand" aria-expanded={open}
                          aria-controls={`order-${order.id}`}
                          aria-label={`${open ? 'Hide' : 'Show'} items of order #${order.orderNumber} by ${order.userName}`}
                          onClick={(e) => { e.stopPropagation(); setExpanded(open ? null : order.id); }}>
                          <ChevronDown size={16} aria-hidden="true" />
                        </button>
                      </td>
                      <td data-label="Ordered by">{order.userName}</td>
                      <td data-label="Order no">{order.orderNumber}</td>
                      <td data-label="Status"><StatusBadge status={order.status} /></td>
                      <td data-label="Created">{formatDate(order.createdAt)}</td>
                      <td className="num" data-label="Items">{order.items.length}</td>
                      <td className="num" data-label="Total">{formatPrice(orderTotal(order.items))}</td>
                    </tr>
                    {open && (
                      <tr className="row-detail" id={`order-${order.id}`}>
                        <td colSpan="7">
                          <OrderProgress status={order.status} />
                          <OrderItems items={order.items} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}

      {data && totalPages > 0 && (
        <nav className="pager" aria-label="Pages">
          <Button variant="secondary" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </Button>
          {/* From the loaded data, so it always matches the rows. */}
          <span className="pager-text">Page {data.page + 1} of {totalPages}</span>
          <Button variant="secondary" disabled={loading || page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
            Next <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </nav>
      )}
    </>
  );
}
