import Alert from './Alert.jsx';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

// "Are you sure?" dialog; an error from the action shows inside it.
export default function ConfirmDialog({ title, confirmLabel, busy, error, onConfirm, onCancel, children }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={(
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} loading={busy}>{confirmLabel}</Button>
        </>
      )}
    >
      {error && <Alert type="error">{error}</Alert>}
      <p className="muted">{children}</p>
    </Modal>
  );
}
