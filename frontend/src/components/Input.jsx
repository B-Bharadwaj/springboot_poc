import FieldError from './FieldError.jsx';

// Labelled input with an optional hint and an error underneath.
export default function Input({ id, label, hint, error, children, ...rest }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label} {hint && <span className="field-hint">({hint})</span>}
      </label>
      <input id={id} className="input" aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
