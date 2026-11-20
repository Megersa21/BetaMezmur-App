import { useState, type FormEvent } from 'react';
import { useAuth } from './AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import '../styles/login.css';

export default function LoginPage({
  onForgotPassword,
}: {
  onForgotPassword: () => void;
}) {
  const { login } = useAuth();
  const { interfaceLanguage, setInterfaceLanguage } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const text = {
    en: {
      subtitle: 'Admin Portal',
      heading: 'Welcome back',
      description: 'Sign in to manage your BetaMezmur content.',
      email: 'Email address',
      password: 'Password',
      emailPlaceholder: 'Enter your email',
      passwordPlaceholder: 'Enter your password',
      remember: 'Secure administrator access',
      signIn: 'Sign in',
      signingIn: 'Signing in...',
      show: 'Show password',
      hide: 'Hide password',
      forgotPassword: 'Forgot password?',
      footer: 'BetaMezmur Admin Portal',
    },
    am: {
      subtitle: 'የአስተዳዳሪ መግቢያ',
      heading: 'እንኳን ደህና መጡ',
      description: 'የቤተ መዝሙር ይዘቶችን ለማስተዳደር ይግቡ።',
      email: 'ኢሜይል አድራሻ',
      password: 'የይለፍ ቃል',
      emailPlaceholder: 'ኢሜይልዎን ያስገቡ',
      passwordPlaceholder: 'የይለፍ ቃልዎን ያስገቡ',
      remember: 'የአስተዳዳሪ ደህንነቱ የተጠበቀ መግቢያ',
      signIn: 'ግባ',
      signingIn: 'በመግባት ላይ...',
      show: 'የይለፍ ቃል አሳይ',
      hide: 'የይለፍ ቃል ደብቅ',
      forgotPassword: 'የይለፍ ቃል ረሱ?',
      footer: 'ቤተ መዝሙር የአስተዳዳሪ መግቢያ',
    },
    om: {
      subtitle: 'Balbala Bulchiinsaa',
      heading: 'Baga nagaan deebitan',
      description: 'Qabiyyee BetaMezmur bulchuuf seenaa.',
      email: 'Teessoo imeelii',
      password: 'Jecha icciitii',
      emailPlaceholder: 'Imeelii keessan galchaa',
      passwordPlaceholder: 'Jecha icciitii keessan galchaa',
      remember: 'Seensa bulchiinsaa nageenya qabu',
      signIn: 'Seeni',
      signingIn: 'Seenaa jira...',
      show: 'Jecha icciitii agarsiisi',
      hide: 'Jecha icciitii dhoksi',
      forgotPassword: 'Jecha icciitii dagattanii?',
      footer: 'Balbala Bulchiinsaa BetaMezmur',
    },
  };

  const labels = text[interfaceLanguage];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <a className="login-brand" href="/" aria-label="BetaMezmur home">
          <span className="login-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 5.5C6.5 4.5 9.5 5.2 12 7.2V20C9.5 18 6.5 17.3 3 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 5.5C17.5 4.5 14.5 5.2 12 7.2V20C14.5 18 17.5 17.3 21 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>BetaMezmur</span>
        </a>

        <label className="login-language">
          <span className="sr-only">Interface language</span>
          <select
            value={interfaceLanguage}
            onChange={(event) =>
              setInterfaceLanguage(event.target.value as 'en' | 'am' | 'om')
            }
            aria-label="Interface language"
          >
            <option value="en">English</option>
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
          </select>
        </label>
      </header>

      <main className="login-main">
        <section className="login-card">
          <div className="login-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 5.5C6.5 4.5 9.5 5.2 12 7.2V20C9.5 18 6.5 17.3 3 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 5.5C17.5 4.5 14.5 5.2 12 7.2V20C14.5 18 17.5 17.3 21 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p className="login-subtitle">{labels.subtitle}</p>
          <h1>{labels.heading}</h1>
          <p className="login-description">{labels.description}</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="admin-email">{labels.email}</label>

              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder={labels.emailPlaceholder}
                autoComplete="username"
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="login-field">
              <label htmlFor="admin-password">{labels.password}</label>

              <div className="login-password-wrapper">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                  placeholder={labels.passwordPlaceholder}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? labels.hide : labels.show}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <button
                type="button"
                className="login-forgot-password"
                onClick={onForgotPassword}
              >
                {labels.forgotPassword}
              </button>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <div className="login-security-note">
              <span aria-hidden="true">◆</span>
              <span>{labels.remember}</span>
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={isSubmitting || !email.trim() || !password}
            >
              {isSubmitting ? labels.signingIn : labels.signIn}
            </button>

            <p className="login-register-link">
              Don't have an account? <a href="/register">Register here</a>
            </p>
          </form>
        </section>
      </main>

      <footer className="login-footer">{labels.footer}</footer>
    </div>
  );
}
