import { useState, type FormEvent } from 'react';
import { authApi } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import '../styles/login.css';

export default function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const { interfaceLanguage } = useLanguage();

  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const labels = {
    en: {
      title: 'Forgot your password?',
      description:
        'Enter your administrator email address and we will send you a password reset link.',
      email: 'Email address',
      placeholder: 'Enter your email',
      submit: 'Send reset link',
      loading: 'Sending...',
      back: 'Back to login',
      success:
        'If an account exists with that email, a password-reset link will be sent.',
    },
    am: {
      title: 'የይለፍ ቃልዎን ረሱ?',
      description: 'የአስተዳዳሪ ኢሜይል አድራሻዎን ያስገቡ። የይለፍ ቃል ማደሻ ሊንክ እንልክልዎታለን።',
      email: 'ኢሜይል አድራሻ',
      placeholder: 'ኢሜይልዎን ያስገቡ',
      submit: 'ሊንኩን ላክ',
      loading: 'በመላክ ላይ...',
      back: 'ወደ መግቢያ ተመለስ',
      success: 'ይህ ኢሜይል ከመለያ ጋር ከተያያዘ የይለፍ ቃል ማደሻ ሊንክ ይላካል።',
    },
    om: {
      title: 'Jecha icciitii dagattanii?',
      description:
        'Teessoo imeelii bulchiinsaa keessan galchaa. Liinkii jecha icciitii haaromsu isiniif ergina.',
      email: 'Teessoo imeelii',
      placeholder: 'Imeelii keessan galchaa',
      submit: 'Liinkii ergi',
      loading: 'Ergaa jira...',
      back: 'Gara seensaatti deebi’i',
      success:
        'Yoo imeeliin kun akkaawuntii waliin walqabate, liinkiin haaromsaa ni ergama.',
    },
  };

  const text = labels[interfaceLanguage];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      await authApi.forgotPassword(email.trim());
      setMessage(text.success);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to process your request.',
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

          <p className="login-subtitle">BetaMezmur Admin Portal</p>
          <h1>{text.title}</h1>
          <p className="login-description">{text.description}</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="recovery-email">{text.email}</label>
              <input
                id="recovery-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder={text.placeholder}
                autoComplete="email"
                required
                disabled={isSubmitting || Boolean(message)}
              />
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            {message && (
              <div className="login-security-note" role="status">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={isSubmitting || !email.trim() || Boolean(message)}
            >
              {isSubmitting ? text.loading : text.submit}
            </button>

            <button
              type="button"
              className="forgot-back-button"
              onClick={onBack}
            >
              {text.back}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
