import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, LogIn, PackageSearch, Search, Settings2, ShoppingCart, SlidersHorizontal, UserPlus, WifiOff, X } from 'lucide-react';
import { api, bannerMessage } from '../api.js';
import { getSession } from '../auth.js';
import { cart, cartUnits, useCart } from '../cart.js';
import { formatPrice } from '../format.js';
import { ALL, SORTS, filterText, sortProducts, urlFor } from '../productQuery.js';
import Brand from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CartDrawer from '../components/CartDrawer.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Input from '../components/Input.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProductTile, { tileColours } from '../components/ProductTile.jsx';
import Skeleton from '../components/Skeleton.jsx';
import StockBadge from '../components/StockBadge.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useToast } from '../components/Toast.jsx';
import UserMenu from '../components/UserMenu.jsx';

// Public product catalogue with a cart; no login needed to browse.
export default function ShopPage() {
  const toast = useToast();
  const session = getSession();
  const isAdmin = session?.role === 'ADMIN';
  const lines = useCart();
  const units = cartUnits(lines);
  const [cartOpen, setCartOpen] = useState(false);
  // null means the first load has not finished.
  const [products, setProducts] = useState(null);
  const [filter, setFilter] = useState(ALL);
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('default');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  // Counts requests, so an older response never replaces a newer one.
  const latest = useRef(0);

  async function load(nextFilter) {
    const mine = ++latest.current;
    setBusy(true);
    try {
      const list = await api(urlFor(nextFilter));
      if (mine !== latest.current) return;
      setProducts(list);
      setFilter(nextFilter);
      setLoadError('');
    } catch (err) {
      if (mine === latest.current) setLoadError(bannerMessage(err));
    } finally {
      if (mine === latest.current) setBusy(false);
    }
  }

  useEffect(() => {
    load(ALL);
  }, []);

  function clearFilter() {
    setSearch('');
    setMaxPrice('');
    setSort('default');
    load(ALL);
  }

  function addToCart(product) {
    cart.add(product);
    toast.success(`Added ${product.name} to your cart`);
  }

  const colours = tileColours(products || []);
  const filtered = filter.type !== 'all';
  const shown = products ? sortProducts(products, sort) : null;

  return (
    <div className="public shop">
      <header className="public-bar">
        <div className="public-bar-inner">
          <Brand to="/shop" className="brand public-brand" />
          <span className="shop-title">Shop</span>
          <div className="public-actions">
            {!isAdmin && (
              <button type="button" className="btn btn-secondary btn-sm cart-button"
                aria-label={`Open cart, ${units} ${units === 1 ? 'item' : 'items'}`} onClick={() => setCartOpen(true)}>
                <ShoppingCart size={16} aria-hidden="true" />
                <span className="cart-count" aria-hidden="true">{units}</span>
              </button>
            )}
            <ThemeToggle />
            {session ? (
              <>
                <Link to="/" className="btn btn-secondary btn-sm" aria-label="Dashboard">
                  <LayoutDashboard size={16} aria-hidden="true" /><span className="shop-hide-sm">Dashboard</span>
                </Link>
                <UserMenu session={session} />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm" aria-label="Sign in">
                  <LogIn size={16} aria-hidden="true" /><span className="shop-hide-sm">Sign in</span>
                </Link>
                <Link to="/login?tab=register" className="btn btn-sm" aria-label="Register">
                  <UserPlus size={16} aria-hidden="true" /><span className="shop-hide-sm">Register</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="public-main">
        <PageHeader title="Products"
          subtitle={products ? `${products.length} ${products.length === 1 ? 'product' : 'products'}` : 'Loading…'}>
          {isAdmin && (
            <Link to="/products" className="btn"><Settings2 size={18} aria-hidden="true" /> Manage products</Link>
          )}
        </PageHeader>

        <Card className="toolbar">
          <form className="toolbar-form" onSubmit={(e) => {
            e.preventDefault();
            const value = search.trim();
            setSearch(value);
            load(value ? { type: 'search', value } : ALL);
          }}>
            <Input id="shop-search" label="Search by name" value={search}
              placeholder="Search by name (any part, any case)" onChange={(e) => setSearch(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={busy}>
              <Search size={16} aria-hidden="true" /> Search
            </Button>
          </form>
          <form className="toolbar-form" onSubmit={(e) => { e.preventDefault(); load(maxPrice === '' ? ALL : { type: 'cheap', value: maxPrice }); }}>
            <Input id="shop-max-price" label="Up to" type="number" step="0.01" value={maxPrice}
              className="input no-spinner" onWheel={(e) => e.currentTarget.blur()}
              placeholder="Up to price" onChange={(e) => setMaxPrice(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={busy}>
              <SlidersHorizontal size={16} aria-hidden="true" /> Filter
            </Button>
          </form>
          {filtered && (
            <div className="toolbar-active">
              <span className="badge badge-accent">{filterText(filter)}</span>
              <Button variant="ghost" size="sm" disabled={busy} onClick={clearFilter}>
                <X size={14} aria-hidden="true" /> Clear filter
              </Button>
            </div>
          )}
        </Card>

        {products && products.length > 0 && (
          <div className="sort-bar">
            <label htmlFor="shop-sort" className="field-label">Sort by</label>
            <select id="shop-sort" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        )}

        {loadError && (
          <Card>
            <EmptyState icon={WifiOff} title="Products could not be loaded"
              action={<Button onClick={() => load(filter)}>Try again</Button>}>
              {loadError}
            </EmptyState>
          </Card>
        )}

        {!loadError && products && products.length === 0 && (
          <Card>
            <EmptyState icon={PackageSearch} title={filtered ? 'No products match your search' : 'No products yet'}
              action={filtered && <Button variant="secondary" onClick={clearFilter}>Clear</Button>}>
              {filtered ? 'Try a shorter name or a higher price.' : 'Please check back soon.'}
            </EmptyState>
          </Card>
        )}

        {!loadError && !products && (
          <ul className="shop-grid" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li className="card shop-card" key={n}>
                <Skeleton width={56} height={56} radius={12} />
                <Skeleton width="70%" />
                <Skeleton width="90%" />
                <Skeleton width="100%" height={40} radius={10} />
              </li>
            ))}
          </ul>
        )}

        {!loadError && shown && shown.length > 0 && (
          <ul className="shop-grid">
            {shown.map((p) => {
              const out = p.availability === 'OUT_OF_STOCK';
              return (
                <li className="card shop-card" key={p.id}>
                  <ProductTile colour={colours.get(p.id)} name={p.name} size={56} />
                  <div className="shop-card-body">
                    <h2 className="product-name">{p.name}</h2>
                    {p.description && <p className="product-desc">{p.description}</p>}
                  </div>
                  <div className={isAdmin ? 'shop-card-meta shop-card-meta-admin' : 'shop-card-meta'}>
                    <span className="shop-price num">{formatPrice(p.price)}</span>
                    <span className="stock-cell">
                      {isAdmin && <span className="num">{p.quantity} units</span>}
                      <StockBadge product={p} />
                    </span>
                  </div>
                  {!isAdmin && (
                    <Button block disabled={out} aria-label={`Add ${p.name} to cart`} onClick={() => addToCart(p)}>
                      <ShoppingCart size={16} aria-hidden="true" /> Add to cart
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {cartOpen && <CartDrawer colours={colours} onClose={() => setCartOpen(false)} />}
    </div>
  );
}
