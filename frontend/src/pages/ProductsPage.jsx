import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, PackageSearch, Pencil, Plus, Search, SlidersHorizontal, Trash2, WifiOff, X } from 'lucide-react';
import { api, bannerMessage } from '../api.js';
import { getSession } from '../auth.js';
import { formatPrice } from '../format.js';
import { ALL, SORTS, filterText, sortProducts, urlFor } from '../productQuery.js';
import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Input from '../components/Input.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProductForm from '../components/ProductForm.jsx';
import ProductTile, { tileColours } from '../components/ProductTile.jsx';
import Skeleton from '../components/Skeleton.jsx';
import StockBadge from '../components/StockBadge.jsx';
import Table from '../components/Table.jsx';
import { useToast } from '../components/Toast.jsx';

// Header button: first click ascending, next click descending.
function SortHeader({ label, field, sort, onSort, className }) {
  const active = sort.startsWith(field);
  const desc = active && sort.endsWith('desc');
  const Chevron = desc ? ChevronDown : ChevronUp;
  return (
    <th className={className} aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="sort-button" onClick={() => onSort(active && !desc ? `${field}-desc` : `${field}-asc`)}>
        {label}
        <Chevron size={14} aria-hidden="true" className={active ? 'sort-chevron active' : 'sort-chevron'} />
      </button>
    </th>
  );
}

export default function ProductsPage() {
  const toast = useToast();
  const isAdmin = getSession()?.role === 'ADMIN';
  // null means the first load has not finished.
  const [products, setProducts] = useState(null);
  // Every product, so the page can say "Showing 3 of 5".
  const [total, setTotal] = useState(0);
  const [sort, setSort] = useState('default');
  // Counts requests, so an older response never replaces a newer one.
  const latest = useRef(0);
  const [filter, setFilter] = useState(ALL);
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  // The admin "Find product by ID" box.
  const [idText, setIdText] = useState('');
  const [idError, setIdError] = useState('');

  // ID filter: GET one product as a one-row list; 404 gives an empty list ("Product not found").
  async function loadOne(id) {
    try {
      return [await api(`/api/products/${id}`)];
    } catch (err) {
      if (err.status === 404) return [];
      throw err;
    }
  }

  async function load(nextFilter = filter) {
    const mine = ++latest.current;
    try {
      const [list, all] = await Promise.all([
        nextFilter.type === 'id' ? loadOne(nextFilter.value) : api(urlFor(nextFilter)),
        nextFilter.type === 'all' ? null : api('/api/products'),
      ]);
      if (mine !== latest.current) return;
      setProducts(list);
      setTotal((all || list).length);
      setFilter(nextFilter);
      setLoadError('');
    } catch (err) {
      if (mine === latest.current) setLoadError(bannerMessage(err));
    }
  }

  useEffect(() => {
    load(ALL);
  }, []);

  async function applyFilter(nextFilter) {
    // One filter at a time: the ID filter empties the other boxes, and any other filter empties the ID box.
    if (nextFilter.type === 'id') {
      setSearch('');
      setMaxPrice('');
    } else {
      setIdText('');
      setIdError('');
    }
    setBusy(true);
    await load(nextFilter);
    setBusy(false);
  }

  function clearFilter() {
    setSearch('');
    setMaxPrice('');
    setSort('default');
    applyFilter(ALL);
  }

  // Empty or invalid id: no request, the table stays as it is.
  function submitId() {
    const text = idText.trim();
    const id = Number(text);
    if (text === '' || !Number.isInteger(id) || id < 1) {
      setIdError('Enter a product ID: a whole number, 1 or more');
      return;
    }
    setIdError('');
    applyFilter({ type: 'id', value: id });
  }

  // A blank search shows everything.
  function submitSearch() {
    const value = search.trim();
    setSearch(value);
    applyFilter(value ? { type: 'search', value } : ALL);
  }

  function onSaved(saved) {
    toast.success(`Saved product #${saved.id} (${saved.name})`);
    setEditing(null);
    load();
  }

  // 404 on save or delete: say so and refresh the list.
  function onNotFound(err) {
    toast.error(bannerMessage(err));
    setEditing(null);
    setDeleting(null);
    load();
  }

  function askDelete(product) {
    setDeleteError('');
    setDeleting(product);
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api(`/api/products/${deleting.id}`, { method: 'DELETE' });
      toast.success(`Archived product #${deleting.id}`);
      setDeleting(null);
      load();
    } catch (err) {
      if (err.status === 404) onNotFound(err);
      // 403 and a failed request stay visible in the dialog.
      else setDeleteError(bannerMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const colours = tileColours(products || []);
  const filtered = filter.type !== 'all';
  const shown = products ? sortProducts(products, sort) : null;
  const count = products ? `Showing ${products.length} of ${total} ${total === 1 ? 'product' : 'products'}` : 'Loading…';

  return (
    <>
      <PageHeader title="Products" subtitle={count}>
        {isAdmin && (
          <Button onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" /> Add product
          </Button>
        )}
      </PageHeader>

      <Card className="toolbar">
        <form className="toolbar-form" onSubmit={(e) => { e.preventDefault(); submitSearch(); }}>
          <Input id="search" label="Search by name" value={search}
            placeholder="Search by name (any part, any case)" onChange={(e) => setSearch(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={busy}>
            <Search size={16} aria-hidden="true" /> Search
          </Button>
        </form>
        <form className="toolbar-form" onSubmit={(e) => { e.preventDefault(); applyFilter(maxPrice === '' ? ALL : { type: 'cheap', value: maxPrice }); }}>
          <Input id="max-price" label="Up to" type="number" step="0.01" value={maxPrice}
            className="input no-spinner" onWheel={(e) => e.currentTarget.blur()}
            placeholder="Up to price" onChange={(e) => setMaxPrice(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={busy}>
            <SlidersHorizontal size={16} aria-hidden="true" /> Filter
          </Button>
        </form>
        {isAdmin && (
          <form className="toolbar-form" onSubmit={(e) => { e.preventDefault(); submitId(); }} noValidate>
            <Input id="find-id" label="Find product by ID" type="number" step="1" min="1" value={idText}
              className="input no-spinner" onWheel={(e) => e.currentTarget.blur()} placeholder="Product ID"
              error={idError} onChange={(e) => setIdText(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={busy}>
              <Search size={16} aria-hidden="true" /> Find
            </Button>
          </form>
        )}
        {filtered && (
          <div className="toolbar-active">
            <span className="badge badge-accent">{filterText(filter)}</span>
            <Button variant="ghost" size="sm" disabled={busy} onClick={clearFilter}>
              <X size={14} aria-hidden="true" /> Clear filter
            </Button>
          </div>
        )}
      </Card>

      {loadError && products && <Alert type="error" onClose={() => setLoadError('')}>{loadError}</Alert>}

      {!products && loadError && (
        <Card>
          <EmptyState icon={WifiOff} title="Products could not be loaded"
            action={<Button onClick={() => load(ALL)}>Try again</Button>}>
            {loadError}
          </EmptyState>
        </Card>
      )}

      {products && products.length === 0 && (
        <Card>
          <EmptyState icon={PackageSearch}
            title={filter.type === 'id' ? 'Product not found' : filtered ? 'No products match your search' : 'No products yet'}
            action={filtered && <Button variant="secondary" onClick={clearFilter}>Clear</Button>}>
            {filtered
              ? filter.type === 'id' ? 'Check the ID and try again.' : 'Try a shorter name or a higher price.'
              : isAdmin ? 'Use "Add product" to create the first one.' : 'An ADMIN can add products.'}
          </EmptyState>
        </Card>
      )}

      {products && products.length > 0 && (
        <div className="sort-bar">
          <label htmlFor="sort" className="field-label">Sort by</label>
          <select id="sort" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      )}

      {(products ? products.length > 0 : !loadError) && (
        <Table cards aria-busy={!products}>
          <thead>
            <tr>
              {isAdmin && <th>ID</th>}
              <SortHeader label="Product" field="name" sort={sort} onSort={setSort} />
              <SortHeader label="Price" field="price" sort={sort} onSort={setSort} className="num" />
              <th>Stock</th>
              {isAdmin && <th className="num">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {!products && [1, 2, 3, 4, 5].map((n) => (
              <tr key={n}>
                {isAdmin && <td data-label="ID"><Skeleton width={24} /></td>}
                <td>
                  <span className="product-cell">
                    <Skeleton width={40} height={40} radius={10} />
                    <Skeleton width={160} />
                  </span>
                </td>
                <td className="num" data-label="Price"><Skeleton width={56} /></td>
                <td data-label="Stock"><Skeleton width={90} /></td>
                {isAdmin && <td data-label="Actions"><Skeleton width={120} /></td>}
              </tr>
            ))}
            {shown && shown.map((p) => (
              <tr key={p.id}>
                {/* The id is for admins only. */}
                {isAdmin && <td data-label="ID"><span className="product-id">{p.id}</span></td>}
                <td>
                  <div className="product-cell">
                    <ProductTile colour={colours.get(p.id)} name={p.name} />
                    <div>
                      <div className="product-name">{p.name}</div>
                      {p.description && <div className="product-desc">{p.description}</div>}
                    </div>
                  </div>
                </td>
                <td className="num" data-label="Price">{formatPrice(p.price)}</td>
                <td data-label="Stock">
                  <span className="stock-cell">
                    {/* Only an ADMIN response carries quantity. */}
                    {isAdmin && <span className="num">{p.quantity}</span>}
                    <StockBadge product={p} />
                  </span>
                </td>
                {isAdmin && (
                  <td className="num" data-label="Actions">
                    <span className="row-actions">
                      <Button variant="secondary" size="sm" aria-label={`${filter.type === 'id' ? 'Update' : 'Edit'} ${p.name}`} onClick={() => setEditing(p)}>
                        <Pencil size={14} aria-hidden="true" /> {filter.type === 'id' ? 'Update' : 'Edit'}
                      </Button>
                      <Button variant="ghost" size="sm" className="btn-ghost-danger"
                        aria-label={`Archive ${p.name}`} onClick={() => askDelete(p)}>
                        <Trash2 size={14} aria-hidden="true" /> Archive
                      </Button>
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Add product' : `Edit product #${editing.id}`} onClose={() => setEditing(null)}>
          <ProductForm product={editing === 'new' ? null : editing} onSaved={onSaved}
            onCancel={() => setEditing(null)} onNotFound={onNotFound} />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog title="Archive this product?" confirmLabel={busy ? 'Archiving…' : 'Archive product'}
          busy={busy} error={deleteError} onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
          {deleting.name} will be hidden from the shop and can no longer be ordered. Existing orders keep it.
        </ConfirmDialog>
      )}
    </>
  );
}
