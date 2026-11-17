import { useState } from 'react';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import { toNumber } from '../format.js';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import FieldError from './FieldError.jsx';
import Input from './Input.jsx';

// One form for both Add (product is null) and Edit.
export default function ProductForm({ product, onSaved, onCancel, onNotFound }) {
  const [form, setForm] = useState({
    name: product ? product.name : '',
    price: product ? String(product.price) : '',
    quantity: product ? String(product.quantity) : '',
    description: product && product.description ? product.description : '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function change(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');
    const body = {
      name: form.name,
      price: toNumber(form.price),
      quantity: toNumber(form.quantity),
      description: form.description,
    };
    try {
      const saved = product
        ? await api(`/api/products/${product.id}`, { method: 'PUT', body })
        : await api('/api/products', { method: 'POST', body });
      onSaved(saved);
    } catch (err) {
      if (hasFieldErrors(err)) setErrors(fieldErrorMap(err));
      // 404: the product is gone, so the page refreshes its list.
      else if (err.status === 404) onNotFound(err);
      else setMessage(bannerMessage(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {message && <Alert type="error">{message}</Alert>}
      <Input id="p-name" label="Name" hint="required, max 100" value={form.name}
        error={errors.name} onChange={change('name')} />
      <div className="form-cols">
        <Input id="p-price" label="Price" hint="greater than 0" type="number" step="0.01"
          className="input no-spinner" onWheel={(e) => e.currentTarget.blur()} value={form.price} error={errors.price} onChange={change('price')} />
        <Input id="p-quantity" label="Quantity" hint="0 or more" type="number" step="1"
          className="input no-spinner" onWheel={(e) => e.currentTarget.blur()} value={form.quantity} error={errors.quantity} onChange={change('quantity')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="p-description">
          Description <span className="field-hint">(max 500)</span>
        </label>
        <textarea id="p-description" className="input" rows="3" value={form.description}
          aria-invalid={errors.description ? 'true' : undefined} onChange={change('description')} />
        <FieldError message={errors.description} />
      </div>
      <div className="form-actions">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" loading={busy}>{busy ? 'Saving…' : 'Save product'}</Button>
      </div>
    </form>
  );
}
