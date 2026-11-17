import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, bannerMessage, fieldErrorMap, hasFieldErrors } from '../api.js';
import { clearFlash, getSession, peekFlash, safeReturnTo, setToken } from '../auth.js';
import Alert from '../components/Alert.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Input from '../components/Input.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PasswordStrength from '../components/PasswordStrength.jsx';

const TABS = [['login', 'Sign in'], ['register', 'Register']];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  // Where to go after signing in, e.g. /order from the cart.
  const returnTo = safeReturnTo(params.get('returnTo'));
  const [tab, setTab] = useState(params.get('tab') === 'register' ? 'register' : 'login');
  const [banner, setBanner] = useState(() => {
    const flash = peekFlash();
    if (flash) return { type: 'error', text: flash };
    // Blue message passed by the cart's Checkout.
    const notice = location.state && location.state.notice;
    if (notice) return { type: 'info', text: notice };
    // Green message passed by the reset password page.
    const success = location.state && location.state.success;
    return success ? { type: 'success', text: success } : null;
  });
  const [login, setLogin] = useState({ email: '', password: '' });
  const [register, setRegister] = useState({ name: '', email: '', password: '' });
  const [loginErrors, setLoginErrors] = useState({});
  const [loginMessage, setLoginMessage] = useState('');
  const [registerErrors, setRegisterErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Removed after the first render so a reload does not show it again.
  useEffect(() => {
    clearFlash();
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null });
  }, []);

  if (getSession()) return <Navigate to={returnTo} replace />;

  function switchTab(next) {
    setTab(next);
    setBanner(null);
  }

  async function submitLogin(e) {
    e.preventDefault();
    setBusy(true);
    setLoginErrors({});
    setLoginMessage('');
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: login });
      setToken(data.token);
      navigate(returnTo, { replace: true });
    } catch (err) {
      if (err.status === 401) setLoginMessage(err.message);
      else if (hasFieldErrors(err)) setLoginErrors(fieldErrorMap(err));
      else setBanner({ type: 'error', text: bannerMessage(err) });
      setBusy(false);
    }
  }

  async function submitRegister(e) {
    e.preventDefault();
    setBusy(true);
    setRegisterErrors({});
    try {
      const user = await api('/api/auth/register', { method: 'POST', body: register });
      setRegister({ name: '', email: '', password: '' });
      setLogin({ email: user.email, password: '' });
      setTab('login');
      setBanner({ type: 'success', text: `Registered ${user.email}. Please log in.` });
    } catch (err) {
      if (hasFieldErrors(err)) setRegisterErrors(fieldErrorMap(err));
      else setBanner({ type: 'error', text: bannerMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  const isLogin = tab === 'login';

  return (
    <AuthLayout
      title={isLogin ? 'Welcome back' : 'Create your account'}
      subtitle={isLogin ? 'Sign in to manage products and orders.' : 'New accounts start with the USER role.'}
    >
      <Card className="auth-card">
        <div className="tabs" role="tablist" aria-label="Sign in or register">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" id={`tab-${key}`} className="tab"
              aria-selected={tab === key} aria-controls="auth-panel" onClick={() => switchTab(key)}>
              {label}
            </button>
          ))}
        </div>

        <div id="auth-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          <ErrorBanner banner={banner} onClose={() => setBanner(null)} />

          {isLogin ? (
            <form className="form" onSubmit={submitLogin} noValidate>
              <Input id="login-email" label="Email" type="email" autoComplete="username"
                value={login.email} error={loginErrors.email}
                onChange={(e) => setLogin({ ...login, email: e.target.value })} />
              <PasswordInput id="login-password" label="Password" autoComplete="current-password"
                value={login.password} error={loginErrors.password}
                onChange={(e) => setLogin({ ...login, password: e.target.value })} />
              <div className="form-row">
                <span />
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              {loginMessage && <Alert type="error">{loginMessage}</Alert>}
              <Button type="submit" block loading={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
            </form>
          ) : (
            <form className="form" onSubmit={submitRegister} noValidate>
              <Input id="reg-name" label="Name" autoComplete="name"
                value={register.name} error={registerErrors.name}
                onChange={(e) => setRegister({ ...register, name: e.target.value })} />
              <Input id="reg-email" label="Email" type="email" autoComplete="username"
                value={register.email} error={registerErrors.email}
                onChange={(e) => setRegister({ ...register, email: e.target.value })} />
              <PasswordInput id="reg-password" label="Password" hint="8 to 72 characters"
                autoComplete="new-password" value={register.password} error={registerErrors.password}
                onChange={(e) => setRegister({ ...register, password: e.target.value })}>
                <PasswordStrength password={register.password} />
              </PasswordInput>
              <Button type="submit" block loading={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
            </form>
          )}
        </div>
      </Card>
    </AuthLayout>
  );
}
