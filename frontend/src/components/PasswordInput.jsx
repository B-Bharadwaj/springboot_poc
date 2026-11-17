import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import FieldError from './FieldError.jsx';

// Password input with a show or hide button; children go under it.
export default function PasswordInput({ id, label, hint, error, children, ...rest }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label} {hint && <span className="field-hint">({hint})</span>}
      </label>
      <div className="input-wrap">
        <input id={id} className="input" type={visible ? 'text' : 'password'}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined} {...rest} />
        <button type="button" className="input-action" aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
