import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Input from '../components/Input.jsx';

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
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email. If it has an account, we send a link that works for 15 minutes."
      footer={<Link to="/login"><ArrowLeft size={16} aria-hidden="true" /> Back to sign in</Link>}
    >
      <Card className="auth-card">
        <ErrorBanner banner={banner} onClose={() => setBanner(null)} />
        <form className="form" onSubmit={submit} noValidate>
          <Input id="fp-email" label="Email" type="email" autoComplete="username"
            value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" block loading={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
        </form>
      </Card>
    </AuthLayout>
  );
}
