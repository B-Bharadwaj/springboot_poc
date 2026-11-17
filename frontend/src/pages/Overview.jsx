import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSession } from '../auth.js';
import { ArrowUp, ChevronDown, ChevronRight, CornerLeftUp, ExternalLink, Info } from 'lucide-react';
import { counts, journey, sections } from '../data/overview.js';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Input from '../components/Input.jsx';
import SessionButton from '../components/SessionButton.jsx';
import Table from '../components/Table.jsx';
import './Overview.css';

// Steps whose errors the exception handler turns into JSON.
const MIDDLE_STEPS = ['@Valid', 'Controller', 'Service'];

function rowText(item) {
  return [item.feature, item.what, ...item.where.map((w) => w.label)].join(' ').toLowerCase();
}

// A page in this app, an external page, or just a file name.
function WhereLink({ link, session }) {
  // A link to an admin page is plain text unless an ADMIN is signed in.
  if (link.adminOnly && session?.role !== 'ADMIN') return <span className="ov-plain">{link.label}: Admin only</span>;
  // Placing orders is for users, so an ADMIN gets plain text.
  if (link.userOnly && session?.role === 'ADMIN') return <span className="ov-plain">{link.label}: Users only</span>;
  if (link.to) {
    // Visitors see a label; only public screens are links for them.
    if (!session && !link.public) return <span className="ov-plain">{link.label}</span>;
    return <Link to={link.to} className="btn btn-secondary btn-sm">{link.label}</Link>;
  }
  if (link.href) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className="ov-external">
        {link.label} <ExternalLink size={14} aria-label="opens in a new tab" />
      </a>
    );
  }
  return <span className="ov-note">{link.note}</span>;
}

export default function Overview() {
  const session = getSession();
  const [open, setOpen] = useState(() => Object.fromEntries(sections.map((s) => [s.id, true])));
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();

  function setAll(value) {
    setOpen(Object.fromEntries(sections.map((s) => [s.id, value])));
  }

  return (
    <div className="ov" id="top">
      <section className="ov-hero" aria-labelledby="ov-title">
        <p className="ov-eyebrow">Order POC · Spring Boot 4 and React</p>
        <h1 id="ov-title">What is implemented in this project</h1>
        <p className="ov-lead">A guided map of every backend feature in this order-management POC, and where to see each one working.</p>
        {!session && (
          <p className="ov-signin-note">
            <Info size={18} aria-hidden="true" />
            <span>Sign in to try the live screens. Until then, the places to see each feature are listed as plain labels.</span>
          </p>
        )}
      </section>

      <section aria-labelledby="ov-glance-title">
        <h2 id="ov-glance-title" className="ov-label">At a glance</h2>
        <dl className="ov-glance">
          {counts.map((c) => (
            <Card className="ov-counter" key={c.label}>
              <dd>{c.value}</dd>
              <dt>{c.label}</dt>
            </Card>
          ))}
        </dl>
      </section>

      <Card as="nav" className="ov-block" aria-labelledby="contents-title">
        <h2 id="contents-title">Contents</h2>
        <ol className="ov-toc">
          {sections.map((s) => (
            <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
          ))}
        </ol>
      </Card>

      <Card as="section" className="ov-block" id="journey" aria-labelledby="journey-title">
        <h2 id="journey-title">Request journey</h2>
        <ol className="ov-journey">
          {journey.map((step) => (
            <li key={step} className={MIDDLE_STEPS.includes(step) ? 'ov-step ov-step-middle' : 'ov-step'}>
              <span>{step}</span>
              <ChevronRight className="ov-arrow" size={16} aria-hidden="true" />
            </li>
          ))}
        </ol>
        <p className="ov-handler">
          <CornerLeftUp size={16} aria-hidden="true" />
          Exception handler (@RestControllerAdvice): errors from @Valid, the controller and the service become the error JSON
        </p>
      </Card>

      <div className="ov-tools">
        <Input id="ov-filter" label="Filter rows" value={filter} placeholder="e.g. JWT"
          onChange={(e) => setFilter(e.target.value)} />
        <Button variant="secondary" onClick={() => setAll(true)}>Expand all</Button>
        <Button variant="secondary" onClick={() => setAll(false)}>Collapse all</Button>
      </div>

      {sections.map((section, i) => {
        const rows = section.items.filter((item) => !query || rowText(item).includes(query));
        const future = section.id === 'not-implemented';
        return (
          <details
            key={section.id}
            id={section.id}
            className={future ? 'card ov-section ov-future' : 'card ov-section'}
            open={open[section.id]}
            onToggle={(e) => {
              const isOpen = e.currentTarget.open;
              setOpen((o) => (o[section.id] === isOpen ? o : { ...o, [section.id]: isOpen }));
            }}
          >
            <summary>
              <span className="ov-number" aria-hidden="true">{i + 1}</span>
              <span className="ov-heading">
                <h2>{section.title} {future && <Badge>Future work</Badge>}</h2>
                <span className="ov-summary">{section.summary}</span>
              </span>
              <ChevronDown className="ov-chevron" size={18} aria-hidden="true" />
            </summary>
            <div className="ov-body">
              {rows.length === 0 ? (
                <p className="ov-empty">No matching rows</p>
              ) : (
                <Table cards>
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>What it does</th>
                      <th>Where to see it</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => (
                      <tr key={item.feature}>
                        <td className="ov-feature">{item.feature}</td>
                        <td data-label="What it does">{item.what}</td>
                        <td className="ov-where" data-label="Where to see it">
                          <span>{item.where.map((link) => <WhereLink key={link.label} link={link} session={session} />)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
              <a href="#top" className="ov-top"><ArrowUp size={14} aria-hidden="true" /> Back to top</a>
            </div>
          </details>
        );
      })}

      <Card as="section" className="ov-cta" aria-labelledby="ov-cta-title">
        <h2 id="ov-cta-title">{session ? 'Back to the live app' : 'Try it yourself'}</h2>
        <p className="muted">
          {session ? 'Pick up where you left off.' : 'Register a user, place an order and watch it move from PLACED to DELIVERED.'}
        </p>
        <div className="ov-cta-actions">
          <SessionButton />
          <a href="#top" className="ov-top"><ArrowUp size={14} aria-hidden="true" /> Back to top</a>
        </div>
      </Card>
    </div>
  );
}
