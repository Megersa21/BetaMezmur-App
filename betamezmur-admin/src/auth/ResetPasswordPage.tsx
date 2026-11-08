import { useState, type FormEvent } from 'react';
import { authApi } from '../services/api';
import '../styles/login.css';

type ResetPasswordPageProps = {
  token: string;
  onBackToLogin: () => void;
};

export default function ResetPasswordPage({
  token,
  onBackToLogin,
}: ResetPasswordPageProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password cannot exceed 72 bytes.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await authApi.resetPassword(token, password);
      setMessage(
        'Your password has been reset successfully. You can now sign in.',
      );
      setPassword('');
      setConfirmPassword('');
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reset your password. The link may have expired.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <a className="login-brand" href="/" aria-label="BetaMezmur home">
          <span className="login-brand-icon">B</span>
          <span>BetaMezmur</span>
        </a>
      </header>

      <main className="login-main">
        <section className="login-card">
          <div className="login-emblem" aria-hidden="true" />

          <p className="login-subtitle">BetaMezmur Admin Portal</p>
          <h1>Reset your password</h1>
          <p className="login-description">
            Choose a new secure password for your administrator account.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your new password"
                autoComplete="new-password"
                minLength={8}
                required
                disabled={isSubmitting || Boolean(message)}
              />
            </div>

            <div className="login-field">
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your new password"
                autoComplete="new-password"
                required
                disabled={isSubmitting || Boolean(message)}
              />
            </div>

            <label className="login-security-note">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
                disabled={isSubmitting || Boolean(message)}
              />
              Show passwords
            </label>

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

            {!message && (
              <button
                type="submit"
                className="login-submit"
                disabled={
                  isSubmitting || !password || !confirmPassword || !token
                }
              >
                {isSubmitting ? 'Resetting...' : 'Reset password'}
              </button>
            )}

            {message && (
              <button
                type="button"
                className="login-submit"
                onClick={onBackToLogin}
              >
                Back to login
              </button>
            )}

            {!token && (
              <div className="login-error" role="alert">
                Password reset token is missing. Please request a new reset
                link.
              </div>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}
