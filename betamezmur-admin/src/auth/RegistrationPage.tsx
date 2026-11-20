import { useState, type FormEvent } from 'react';
import { authApi } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import '../styles/login.css';

type RegistrationPageProps = {
  onBackToLogin: () => void;
};

export default function RegistrationPage({
  onBackToLogin,
}: RegistrationPageProps) {
  const { interfaceLanguage, setInterfaceLanguage } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const text = {
    en: {
      subtitle: 'Admin Portal',
      heading: 'Create your account',
      description: 'Register to request access to the BetaMezmur Admin Portal.',
      fullName: 'Full name',
      email: 'Email address',
      password: 'Password',
      confirmPassword: 'Confirm password',
      fullNamePlaceholder: 'Enter your full name',
      emailPlaceholder: 'Enter your email',
      passwordPlaceholder: 'Create a password',
      confirmPasswordPlaceholder: 'Enter your password again',
      register: 'Create account',
      registering: 'Creating account...',
      show: 'Show password',
      hide: 'Hide password',
      back: 'Already have an account?',
      login: 'Sign in',
      footer: 'BetaMezmur Admin Portal',
      successHeading: 'Registration submitted!',
      successDescription:
        'Your account has been created and is awaiting Super Admin approval. You will be able to sign in after your account is approved.',
      successBack: 'Back to sign in',
      passwordMismatch: 'Passwords do not match.',
      passwordLength: 'Password must contain at least 8 characters.',
    },
    am: {
      subtitle: 'የአስተዳዳሪ መግቢያ',
      heading: 'መለያ ይፍጠሩ',
      description: 'ወደ ቤተ መዝሙር አስተዳዳሪ መግቢያ ለመጠየቅ ይመዝገቡ።',
      fullName: 'ሙሉ ስም',
      email: 'ኢሜይል አድራሻ',
      password: 'የይለፍ ቃል',
      confirmPassword: 'የይለፍ ቃል ያረጋግጡ',
      fullNamePlaceholder: 'ሙሉ ስምዎን ያስገቡ',
      emailPlaceholder: 'ኢሜይልዎን ያስገቡ',
      passwordPlaceholder: 'የይለፍ ቃል ይፍጠሩ',
      confirmPasswordPlaceholder: 'የይለፍ ቃልዎን እንደገና ያስገቡ',
      register: 'መለያ ይፍጠሩ',
      registering: 'በመፍጠር ላይ...',
      show: 'የይለፍ ቃል አሳይ',
      hide: 'የይለፍ ቃል ደብቅ',
      back: 'መለያ አለዎት?',
      login: 'ይግቡ',
      footer: 'ቤተ መዝሙር የአስተዳዳሪ መግቢያ',
      successHeading: 'ምዝገባዎ ተልኳል!',
      successDescription: 'መለያዎ ተፈጥሯል። የሱፐር አስተዳዳሪ ፈቃድ እስኪሰጥ ይጠብቁ።',
      successBack: 'ወደ መግቢያ ይመለሱ',
      passwordMismatch: 'የይለፍ ቃሎች አይዛመዱም።',
      passwordLength: 'የይለፍ ቃል ቢያንስ 8 ቁምፊዎች መሆን አለበት።',
    },
    om: {
      subtitle: 'Balbala Bulchiinsaa',
      heading: 'Herrega keessan uumaa',
      description: 'BetaMezmur Admin Portal fayyadamuuf galmaa’aa.',
      fullName: 'Maqaa guutuu',
      email: 'Teessoo imeelii',
      password: 'Jecha icciitii',
      confirmPassword: 'Jecha icciitii mirkaneessaa',
      fullNamePlaceholder: 'Maqaa guutuu keessan galchaa',
      emailPlaceholder: 'Imeelii keessan galchaa',
      passwordPlaceholder: 'Jecha icciitii uumaa',
      confirmPasswordPlaceholder: 'Jecha icciitii irra deebi’anii galchaa',
      register: 'Herrega uumaa',
      registering: 'Herrega uumaa jira...',
      show: 'Jecha icciitii agarsiisi',
      hide: 'Jecha icciitii dhoksi',
      back: 'Herrega qabduu?',
      login: 'Seenaa',
      footer: 'Balbala Bulchiinsaa BetaMezmur',
      successHeading: 'Galmeen keessan ergameera!',
      successDescription:
        'Herregni keessan uumameera. Eeyyama Super Admin hanga argattanitti eegaa.',
      successBack: 'Gara seensaatti deebi’aa',
      passwordMismatch: 'Jechoonni icciitii wal hin siman.',
      passwordLength: 'Jechi icciitii yoo xiqqaate arfiilee 8 qabaachuu qaba.',
    },
  };

  const labels = text[interfaceLanguage];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError(labels.passwordMismatch);
      return;
    }

    if (password.length < 8) {
      setError(labels.passwordLength);
      return;
    }

    setIsSubmitting(true);

    try {
      await authApi.adminRegister(fullName.trim(), email.trim(), password);
      setIsSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to register. Please try again.',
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

          {isSubmitted ? (
            <div className="registration-success" role="status">
              <p className="login-subtitle">{labels.subtitle}</p>
              <h1>{labels.successHeading}</h1>
              <p className="login-description">{labels.successDescription}</p>
              <button
                type="button"
                className="login-submit"
                onClick={onBackToLogin}
              >
                {labels.successBack}
              </button>
            </div>
          ) : (
            <>
              <p className="login-subtitle">{labels.subtitle}</p>
              <h1>{labels.heading}</h1>
              <p className="login-description">{labels.description}</p>

              <form className="login-form" onSubmit={handleSubmit}>
                <div className="login-field">
                  <label htmlFor="register-full-name">{labels.fullName}</label>
                  <input
                    id="register-full-name"
                    type="text"
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value);
                      setError('');
                    }}
                    placeholder={labels.fullNamePlaceholder}
                    autoComplete="name"
                    minLength={2}
                    maxLength={150}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="register-email">{labels.email}</label>
                  <input
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError('');
                    }}
                    placeholder={labels.emailPlaceholder}
                    autoComplete="email"
                    maxLength={255}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="register-password">{labels.password}</label>
                  <div className="login-password-wrapper">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError('');
                      }}
                      placeholder={labels.passwordPlaceholder}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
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
                </div>

                <div className="login-field">
                  <label htmlFor="register-confirm-password">
                    {labels.confirmPassword}
                  </label>
                  <input
                    id="register-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError('');
                    }}
                    placeholder={labels.confirmPasswordPlaceholder}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                {error && (
                  <div className="login-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="login-submit"
                  disabled={
                    isSubmitting ||
                    !fullName.trim() ||
                    !email.trim() ||
                    !password ||
                    !confirmPassword
                  }
                >
                  {isSubmitting ? labels.registering : labels.register}
                </button>

                <p className="login-register-link">
                  {labels.back}{' '}
                  <button
                    type="button"
                    className="login-inline-link"
                    onClick={onBackToLogin}
                  >
                    {labels.login}
                  </button>
                </p>
              </form>
            </>
          )}
        </section>
      </main>

      <footer className="login-footer">{labels.footer}</footer>
    </div>
  );
}
