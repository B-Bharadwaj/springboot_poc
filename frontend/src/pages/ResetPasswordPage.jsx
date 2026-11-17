import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Link2Off } from 'lucide-react';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import FieldError from '../components/FieldError.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PasswordStrength from '../components/PasswordStrength.jsx';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [form, setForm] = useState({ newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setBanner(null);
    // Checked in the browser; the backend never sees the confirmation.
    if (form.newPassword !== form.confirm) {
      setErrors({ confirm: 'Passwords do not match' });
      return;
    }
    setBusy(true);
    try {
      await api('/api/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword: form.newPassword },
        auth: false,
      });
      navigate('/login', { replace: true, state: { success: 'Password updated. Please log in.' } });
    } catch (err) {
      if (hasFieldErrors(err)) setErrors(fieldErrorMap(err));
      else setBanner({ type: 'error', text: bannerMessage(err) });
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={token ? 'The link from your email works once.' : undefined}
      footer={<Link to="/login"><ArrowLeft size={16} aria-hidden="true" /> Back to sign in</Link>}
    >
      <Card className="auth-card">
        {!token ? (
          <EmptyState icon={Link2Off} title="This reset link is invalid"
            action={<Link to="/forgot-password" className="btn">Request a new link</Link>}>
            The address has no reset token. Open the link from your email again, or ask for a new one.
          </EmptyState>
        ) : (
          <>
            <ErrorBanner banner={banner} onClose={() => setBanner(null)} />
            <form className="form" onSubmit={submit} noValidate>
              <PasswordInput id="rp-new" label="New password" hint="8 to 72 characters"
                autoComplete="new-password" value={form.newPassword} error={errors.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}>
                <PasswordStrength password={form.newPassword} />
              </PasswordInput>
              <PasswordInput id="rp-confirm" label="Confirm password" autoComplete="new-password"
                value={form.confirm} error={errors.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
              <FieldError message={errors.token} />
              <Button type="submit" block loading={busy}>{busy ? 'Updating…' : 'Update password'}</Button>
            </form>
          </>
        )}
      </Card>
    </AuthLayout>
  );
}
