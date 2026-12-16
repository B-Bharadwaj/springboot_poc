import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Minus, PackageSearch, Plus, ShoppingCart, Trash2, WifiOff } from 'lucide-react';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import { cart, cartTotal, cartUnits, useCart } from '../cart.js';
import { formatDate, formatPrice } from '../format.js';
import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FieldError from '../components/FieldError.jsx';
import OrderItems from '../components/OrderItems.jsx';
import OrderProgress from '../components/OrderProgress.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProductTile, { tileColours } from '../components/ProductTile.jsx';
import Skeleton from '../components/Skeleton.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StockBadge from '../components/StockBadge.jsx';
import { useToast } from '../components/Toast.jsx';

// A whole number of 1 or more, else null.
function parseQty(text) {
  const n = Number(text);
  return text.trim() !== '' && Number.isInteger(n) && n >= 1 ? n : null;
}

export default function OrderPage() {
  const toast = useToast();
  // Where focus goes after a removal: a product id, or 'list'.
  const focusAfter = useRef(null);
  // null means the first load has not finished.
  const [products, setProducts] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [find, setFind] = useState('');
  // The shared cart from the shop; typed but uncommitted quantities in drafts.
  const lines = useCart();
  const [drafts, setDrafts] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(null);

  async function loadProducts() {
    try {
      const list = await api('/api/products');
      setProducts(list);
      refreshCart(list);
      setLoadError('');
    } catch (err) {
      setLoadError(bannerMessage(err));
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // Current name and price for each line; products that are gone leave the cart.
  function refreshCart(list) {
    const byId = new Map(list.map((p) => [p.id, p]));
    const current = cart.lines();
    current.filter((l) => !byId.has(l.productId))
      .forEach((l) => toast.info(`Removed ${l.name}: it is no longer available`));
    cart.replace(current.filter((l) => byId.has(l.productId))
      .map((l) => ({ ...l, name: byId.get(l.productId).name, price: byId.get(l.productId).price })));
  }

  // After a removal, focus the next line, or the product list when the cart is empty.
  useEffect(() => {
    const target = focusAfter.current;
    if (target === null) return;
    focusAfter.current = null;
    const el = document.getElementById(target === 'list' ? 'find' : `qty-${target}`);
    if (el) el.focus();
  }, [lines]);

  // Adding a product twice raises its quantity instead.
  function addProduct(product) {
    setPlaced(null);
    setErrors({});
    cart.add(product);
  }

  function setDraft(productId, text) {
    setDrafts((d) => {
      const next = { ...d };
      if (text === null) delete next[productId];
      else next[productId] = text;
      return next;
    });
  }

  // The typed quantity if valid, else the saved one.
  const qtyOf = (line) => parseQty(drafts[line.productId] ?? '') ?? line.quantity;

  // Minus on a quantity of 1 removes the line.
  function step(line, delta) {
    const n = qtyOf(line) + delta;
    setDraft(line.productId, null);
    if (n < 1) removeLine(line, { toasted: true, focus: true });
    else cart.setQuantity(line.productId, n);
  }

  function removeLine(line, { toasted = false, focus = false } = {}) {
    const index = lines.findIndex((l) => l.productId === line.productId);
    const rest = lines.filter((l) => l.productId !== line.productId);
    if (focus) focusAfter.current = rest.length ? rest[Math.min(index, rest.length - 1)].productId : 'list';
    setDraft(line.productId, null);
    cart.remove(line.productId);
    setErrors({});
    if (toasted) toast.info(`Removed ${line.name} from your order`);
  }

  // On blur or Enter: 0 removes the line; empty or invalid restores the saved quantity.
  function commit(line, focus) {
    const draft = drafts[line.productId];
    if (draft === undefined) return;
    if (draft.trim() !== '' && Number(draft) === 0) {
      removeLine(line, { toasted: true, focus });
      return;
    }
    const n = parseQty(draft);
    if (n) cart.setQuantity(line.productId, n);
    setDraft(line.productId, null);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');
    const body = {
      items: lines.map((l) => ({ productId: l.productId, quantity: qtyOf(l) })),
    };
    try {
      const order = await api('/api/orders', { method: 'POST', body });
      setPlaced(order);
      setDrafts({});
      cart.clear();
      loadProducts();
    } catch (err) {
      if (hasFieldErrors(err)) {
        setErrors(fieldErrorMap(err));
      } else {
        // 409 (not enough stock) lands here with the backend's message.
        setMessage(bannerMessage(err));
        if (err.status === 404) loadProducts();
      }
    } finally {
      setBusy(false);
    }
  }

  const colours = tileColours(products || []);
  // Filtering the already loaded list happens in the browser.
  const shown = (products || []).filter((p) => p.name.toLowerCase().includes(find.trim().toLowerCase()));
  const counted = lines.map((l) => ({ ...l, quantity: qtyOf(l) }));
  const total = cartTotal(counted);
  const units = cartUnits(counted);

  return (
    <>
      <PageHeader title="Place order" subtitle="Your cart from the shop: check it, add more, then place the order." />

      <div className="order-layout">
        <Card as="section" className="picker" aria-labelledby="picker-title">
          <div className="section-head">
            <h2 id="picker-title">Products</h2>
            <div className="field picker-find">
              <label className="sr-only" htmlFor="find">Find a product in this list</label>
              <input id="find" className="input" type="search" placeholder="Find in this list" value={find}
                onChange={(e) => setFind(e.target.value)} />
            </div>
          </div>

          {loadError && products && <Alert type="error" onClose={() => setLoadError('')}>{loadError}</Alert>}

          {!products && loadError && (
            <EmptyState icon={WifiOff} title="Products could not be loaded"
              action={<Button onClick={loadProducts}>Try again</Button>}>
              {loadError}
            </EmptyState>
          )}

          {!products && !loadError && (
            <ul className="pick-list" aria-busy="true">
              {[1, 2, 3, 4].map((n) => (
                <li className="pick" key={n}>
                  <Skeleton width={40} height={40} radius={10} />
                  <span className="pick-main"><Skeleton width="60%" /></span>
                  <Skeleton width={72} height={32} radius={10} />
                </li>
              ))}
            </ul>
          )}

          {products && shown.length === 0 && (
            <EmptyState icon={PackageSearch} title={products.length === 0 ? 'No products yet' : 'Nothing matches'}>
              {products.length === 0 ? 'An ADMIN can add products on the Products page.' : 'Try a shorter word.'}
            </EmptyState>
          )}

          {shown.length > 0 && (
            <ul className="pick-list">
              {shown.map((p) => {
                const line = lines.find((l) => l.productId === p.id);
                return (
                  <li className="pick" key={p.id}>
                    <ProductTile colour={colours.get(p.id)} name={p.name} />
                    <div className="pick-main">
                      <div className="product-name">{p.name}</div>
                      <div className="pick-meta">
                        <span className="num">{formatPrice(p.price)}</span>
                        <StockBadge product={p} />
                      </div>
                    </div>
                    {line && <span className="badge badge-accent">{qtyOf(line)} in order</span>}
                    <Button variant="secondary" size="sm" aria-label={`Add ${p.name} to the order`}
                      onClick={() => addProduct(p)}>
                      <Plus size={14} aria-hidden="true" /> Add
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {placed ? (
          <Card as="section" className="cart placed" aria-labelledby="placed-title">
            <div className="placed-head">
              <span className="placed-icon"><CircleCheck size={26} aria-hidden="true" /></span>
              <div>
                <h2 id="placed-title" role="status">Order placed. Order ID {placed.id}, your order no {placed.orderNumber}</h2>
                <p className="muted">{formatDate(placed.createdAt)} · for {placed.userName}</p>
              </div>
              <StatusBadge status={placed.status} />
            </div>
            <OrderProgress status={placed.status} />
            <OrderItems items={placed.items} />
            <div className="form-actions">
              <Link to="/orders" className="btn btn-secondary">View orders</Link>
              <Button onClick={() => setPlaced(null)}>New order</Button>
            </div>
          </Card>
        ) : (
          <Card as="form" className="cart" onSubmit={submit} noValidate aria-labelledby="cart-title">
            <div className="section-head">
              <h2 id="cart-title">Your order</h2>
              <span className="muted">{units} {units === 1 ? 'unit' : 'units'}</span>
            </div>

            {lines.length === 0 && (
              <EmptyState icon={ShoppingCart} title="The order is empty">
                Add products from the list.
              </EmptyState>
            )}

            <ul className="cart-lines">
              {lines.map((line, i) => {
                const quantity = qtyOf(line);
                return (
                  <li className="cart-line" key={line.productId}>
                    <ProductTile colour={colours.get(line.productId) ?? line.productId} name={line.name} size={36} />
                    <div className="cart-line-main">
                      <div className="product-name">{line.name}</div>
                      <div className="pick-meta"><span className="num">{formatPrice(line.price)} each</span></div>
                    </div>
                    <div className="stepper">
                      <button type="button" aria-label={`Decrease quantity of ${line.name}`}
                        onClick={() => step(line, -1)}>
                        <Minus size={14} aria-hidden="true" />
                      </button>
                      <label className="sr-only" htmlFor={`qty-${line.productId}`}>Quantity of {line.name}</label>
                      <input id={`qty-${line.productId}`} type="number" step="1" value={drafts[line.productId] ?? String(line.quantity)}
                        aria-invalid={errors[`items[${i}].quantity`] ? 'true' : undefined}
                        onChange={(e) => setDraft(line.productId, e.target.value)}
                        onBlur={() => commit(line, false)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(line, true); } }} />
                      <button type="button" aria-label={`Increase quantity of ${line.name}`}
                        onClick={() => step(line, 1)}>
                        <Plus size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <span className="cart-line-total num">{formatPrice(line.price * quantity)}</span>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm btn-ghost-danger"
                      aria-label={`Remove ${line.name}`} onClick={() => removeLine(line, { focus: true })}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                    <div className="cart-line-notes">
                      <FieldError message={errors[`items[${i}].quantity`]} />
                      <FieldError message={errors[`items[${i}].productId`]} />
                    </div>
                  </li>
                );
              })}
            </ul>

            {lines.length > 0 && (
              <div className="cart-total">
                <span>Total</span>
                <strong className="num">{formatPrice(total)}</strong>
              </div>
            )}
            {message && <Alert type="error" onClose={() => setMessage('')}>{message}</Alert>}
            <Button type="submit" block loading={busy} disabled={lines.length === 0}>{busy ? 'Placing order…' : 'Place order'}</Button>
          </Card>
        )}
      </div>
    </>
  );
}
