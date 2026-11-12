import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import EndpointList from '../components/EndpointList.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import FieldError from '../components/FieldError.jsx';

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
    <main className="container narrow">
      <h1>Reset password</h1>
      <EndpointList endpoints={[['POST', '/api/auth/reset-password']]} />

      {!token ? (
        <div className="banner banner-error" role="alert">This reset link is invalid</div>
      ) : (
        <>
          <ErrorBanner banner={banner} onClose={() => setBanner(null)} />
          <form className="card" onSubmit={submit} noValidate>
            <label htmlFor="rp-new">New password <span className="hint">(8 to 72 characters)</span></label>
            <input id="rp-new" type="password" autoComplete="new-password" value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
            <FieldError message={errors.newPassword} />

            <label htmlFor="rp-confirm">Confirm password</label>
            <input id="rp-confirm" type="password" autoComplete="new-password" value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
            <FieldError message={errors.confirm} />

            <FieldError message={errors.token} />
            <button type="submit" disabled={busy}>
              {busy ? 'Updating…' : 'Update password'}
              <span className="btn-endpoint">POST /api/auth/reset-password</span>
            </button>
          </form>
        </>
      )}
    </main>
  );
}
