import { useEffect, useState, type FormEvent } from 'react';
import type { UserRole } from '@latshop/shared';
import messages from '@latshop/shared/locales/fr.json';
import './app.css';

type ApiState = 'checking' | 'online' | 'offline';
type AuthStep = 'telephone' | 'code' | 'session';

interface AuthUser {
  id: string;
  telephone: string;
  roles: UserRole[];
}

interface ApiErrorResponse {
  error?: { message?: string };
  message?: string;
}

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000').replace(/\/$/, '');
const apiHealthUrl = `${apiBaseUrl}/api/v1/health/live`;

const readErrorMessage = (body: ApiErrorResponse): string =>
  body.error?.message ?? body.message ?? messages['auth.error'];

const userFacingError = (error: unknown): string =>
  error instanceof Error && !(error instanceof TypeError) ? error.message : messages['auth.error'];

const App = () => {
  const [apiState, setApiState] = useState<ApiState>('checking');
  const [step, setStep] = useState<AuthStep>('telephone');
  const [telephone, setTelephone] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiHealthUrl, { signal: controller.signal })
      .then((response) => setApiState(response.ok ? 'online' : 'offline'))
      .catch(() => setApiState('offline'));

    return () => controller.abort();
  }, []);

  const sendCode = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone }),
      });
      const result = (await response.json()) as ApiErrorResponse;
      if (!response.ok) throw new Error(readErrorMessage(result));
      setStep('code');
      setNotice(result.message ?? '');
    } catch (requestError) {
      setError(userFacingError(requestError));
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone, code }),
      });
      const result = (await response.json()) as ApiErrorResponse & {
        token?: string;
        user?: AuthUser;
      };
      if (!response.ok || !result.token || !result.user) {
        throw new Error(readErrorMessage(result));
      }

      setToken(result.token);
      setUser(result.user);
      setStep('session');
      setNotice(messages['auth.loggedIn']);
    } catch (requestError) {
      setError(userFacingError(requestError));
    } finally {
      setBusy(false);
    }
  };

  const resetAuth = (): void => {
    setStep('telephone');
    setCode('');
    setToken(null);
    setUser(null);
    setNotice('');
    setError('');
  };

  const apiStatus = {
    checking: messages['app.apiChecking'],
    online: messages['app.apiOnline'],
    offline: messages['app.apiOffline'],
  }[apiState];

  return (
    <main className="welcome-card">
      <div className="brand-mark" aria-hidden="true">TL</div>
      <p className="eyebrow">{messages['app.location']}</p>
      <h1>{messages['app.name']}</h1>
      <p className="tagline">{messages['app.tagline']}</p>

      <section className="auth-panel" aria-labelledby="auth-title">
        <h2 id="auth-title">{step === 'session' ? messages['auth.loggedIn'] : messages['auth.title']}</h2>
        {step === 'telephone' && (
          <form className="auth-form" onSubmit={sendCode}>
            <p className="form-description">{messages['auth.description']}</p>
            <label htmlFor="telephone">{messages['auth.telephone']}</label>
            <input
              autoComplete="tel"
              id="telephone"
              inputMode="tel"
              onChange={(event) => setTelephone(event.target.value)}
              placeholder={messages['auth.telephonePlaceholder']}
              required
              type="tel"
              value={telephone}
            />
            <button disabled={busy} type="submit">
              {busy ? messages['auth.loading'] : messages['auth.sendCode']}
            </button>
            <p className="helper-text">{messages['auth.devHint']}</p>
          </form>
        )}

        {step === 'code' && (
          <form className="auth-form" onSubmit={verifyCode}>
            <label htmlFor="otp-code">{messages['auth.code']}</label>
            <input
              autoComplete="one-time-code"
              id="otp-code"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={messages['auth.codePlaceholder']}
              required
              type="text"
              value={code}
            />
            <button disabled={busy || code.length !== 6} type="submit">
              {busy ? messages['auth.loading'] : messages['auth.verifyCode']}
            </button>
            <button className="text-button" onClick={resetAuth} type="button">
              {messages['auth.changePhone']}
            </button>
          </form>
        )}

        {step === 'session' && user && token && (
          <div className="session-summary">
            <p>{messages['auth.account']}: <strong>{user.telephone}</strong></p>
            <p>
              {messages['auth.roles']}: <strong>
                {user.roles.map((role) => messages[`role.${role}` as keyof typeof messages]).join(', ')}
              </strong>
            </p>
            <button className="text-button" onClick={resetAuth} type="button">
              {messages['auth.logout']}
            </button>
          </div>
        )}

        <p className="notice" aria-live="polite">{notice}</p>
        <p className="error-message" aria-live="assertive">{error}</p>
      </section>

      <div className="api-status" aria-live="polite">
        <span className={`status-dot status-dot--${apiState}`} />
        <span>{messages['app.apiStatus']}: {apiStatus}</span>
      </div>
    </main>
  );
};

export default App;
