import { useState } from 'react';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import EndpointList from '../components/EndpointList.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import FieldError from '../components/FieldError.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setBanner(null);
    try {
      const data = await api('/api/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      // Same message for every email, as the backend sends it.
      setBanner({ type: 'success', text: data.message });
    } catch (err) {
      if (hasFieldErrors(err)) setErrors(fieldErrorMap(err));
      else setBanner({ type: 'error', text: bannerMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container narrow">
      <h1>Forgot password</h1>
      <EndpointList endpoints={[['POST', '/api/auth/forgot-password']]} />
      <ErrorBanner banner={banner} onClose={() => setBanner(null)} />

      <form className="card" onSubmit={submit} noValidate>
        <label htmlFor="fp-email">Email</label>
        <input id="fp-email" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <FieldError message={errors.email} />

        <button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send reset link'}
          <span className="btn-endpoint">POST /api/auth/forgot-password</span>
        </button>
      </form>
    </main>
  );
}
