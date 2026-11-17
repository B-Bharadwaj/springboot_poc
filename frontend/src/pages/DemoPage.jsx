import { useState } from 'react';
import { Play } from 'lucide-react';
import { api, bannerMessage } from '../api.js';
import { getSession } from '../auth.js';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import PageHeader from '../components/PageHeader.jsx';

const TIMED = [
  { key: 'slow', label: 'Slow', how: 'Lazy loading: one query for the orders, then more for each order.' },
  { key: 'fast', label: 'Fast', how: 'Join fetch: the orders and their items in one query.' },
];

const ERROR_DEMOS = [
  {
    key: 'delete',
    label: 'Delete product 999999',
    about: 'A product that does not exist.',
    expect: (isAdmin) => (isAdmin ? '404, because you are an ADMIN' : '403, because you are a USER'),
    run: () => api('/api/products/999999', { method: 'DELETE' }),
  },
  {
    key: 'sort',
    label: 'Page with an invalid sort',
    about: 'Asks for orders sorted by a field that does not exist.',
    expect: () => '400',
    run: () => api('/api/orders/page?sort=nonsense'),
  },
  {
    key: 'noToken',
    label: 'Call orders with no token',
    about: 'Sends the request without the login header; products are public, orders are not.',
    expect: () => '401, and you stay logged in',
    // auth: false sends no header and skips the logout-on-401 rule.
    run: () => api('/api/orders/page', { auth: false }),
  },
];

// Amber for 4xx, red for 5xx or no connection, green for success.
function toneOf(status) {
  if (status >= 200 && status < 300) return 'success';
  return status >= 400 && status < 500 ? 'warning' : 'danger';
}

export default function DemoPage() {
  const isAdmin = getSession()?.role === 'ADMIN';
  const [timings, setTimings] = useState({});
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(null);

  async function timeCall(which) {
    setBusy(which);
    const start = performance.now();
    try {
      const orders = await api(`/api/orders/${which}`);
      const ms = performance.now() - start;
      setTimings((t) => ({ ...t, [which]: { count: orders.length, ms } }));
    } catch (err) {
      setTimings((t) => ({ ...t, [which]: { status: err.status, error: bannerMessage(err) } }));
    } finally {
      setBusy(null);
    }
  }

  async function runDemo(demo) {
    setBusy(demo.key);
    try {
      await demo.run();
      setResults((r) => ({ ...r, [demo.key]: { status: 200, text: 'Succeeded, no error' } }));
    } catch (err) {
      setResults((r) => ({ ...r, [demo.key]: { status: err.status, text: bannerMessage(err) } }));
    } finally {
      setBusy(null);
    }
  }

  // Both bars share one scale: the longest time is full width.
  const longest = Math.max(...TIMED.map((t) => timings[t.key]?.ms || 0));
  const { slow, fast } = timings;
  const ratio = slow?.ms && fast?.ms ? slow.ms / fast.ms : null;

  return (
    <>
      <PageHeader title="Demo tools" subtitle="Buttons that show how the backend behaves, including when things go wrong." />

      <Card as="section" className="demo" aria-labelledby="timing-title">
        <div className="section-head">
          <div>
            <h2 id="timing-title">Slow vs fast</h2>
            <p className="muted">The same orders, loaded two ways. Compare the time, and the SQL in the backend log.</p>
          </div>
          <Badge tone="accent">ADMIN only</Badge>
        </div>

        <div className="timing">
          {TIMED.map(({ key, label, how }) => {
            const t = timings[key];
            return (
              <div className="timing-row" key={key}>
                <div className="timing-name">
                  <strong>{label}</strong>
                  <span className="muted">{how}</span>
                </div>
                <div className="timing-bar" title={t?.ms ? `${label}: ${t.ms.toFixed(1)} ms` : undefined}>
                  {t?.ms && <span style={{ width: `${Math.max(2, (t.ms / longest) * 100)}%` }} />}
                </div>
                <div className="timing-value" role="status">
                  {!t && <span className="muted">Not run yet</span>}
                  {t?.ms && <><strong className="num">{t.ms.toFixed(1)} ms</strong> <span className="muted">· {t.count} orders</span></>}
                  {t?.error && <><Badge tone={toneOf(t.status)}>{t.status || 'No connection'}</Badge> {t.error}</>}
                </div>
                <Button variant="secondary" size="sm" disabled={busy !== null} loading={busy === key}
                  aria-label={`Run ${key}`} onClick={() => timeCall(key)}>
                  {busy !== key && <Play size={14} aria-hidden="true" />} Run
                </Button>
              </div>
            );
          })}
        </div>
        {ratio && (
          <p className="timing-summary" role="status">
            {ratio >= 1
              ? `Fast took ${(100 / ratio).toFixed(0)}% of the slow time (${ratio.toFixed(1)}× quicker).`
              : 'This time slow was not slower. With few orders the difference is small; run both again.'}
          </p>
        )}
      </Card>

      <Card as="section" className="demo" aria-labelledby="errors-title">
        <div className="section-head">
          <div>
            <h2 id="errors-title">Error demos</h2>
            <p className="muted">Each button makes one call that fails on purpose.</p>
          </div>
        </div>
        <ul className="demo-list">
          {ERROR_DEMOS.map((demo) => {
            const result = results[demo.key];
            return (
              <li className="demo-row" key={demo.key}>
                <div className="demo-main">
                  <strong>{demo.label}</strong>
                  <span className="muted">{demo.about} Expect {demo.expect(isAdmin)}.</span>
                  {result && (
                    <span className="demo-result" role="status">
                      <Badge tone={toneOf(result.status)}>{result.status || 'No connection'}</Badge> {result.text}
                    </span>
                  )}
                </div>
                <Button variant="secondary" size="sm" disabled={busy !== null} loading={busy === demo.key}
                  aria-label={`Run: ${demo.label}`} onClick={() => runDemo(demo)}>
                  {busy !== demo.key && <Play size={14} aria-hidden="true" />} Run
                </Button>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
