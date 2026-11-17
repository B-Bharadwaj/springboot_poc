import { CircleAlert } from 'lucide-react';

// Small red text under an input; renders nothing without a message.
export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <div className="field-error" id={id}>
      <CircleAlert size={14} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
