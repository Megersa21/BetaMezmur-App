import { useState, useEffect, type FormEvent } from 'react';
import {
  settingsApi,
  type UserSettings,
} from '../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export default function SettingsView() {
  const { accessToken, user } = useAuth();
  const { interfaceLanguage, setInterfaceLanguage, t } = useLanguage();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedLanguage, setSelectedLanguage] = useState(interfaceLanguage);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const data = await settingsApi.getSettings(accessToken!);
        if (cancelled) return;

        setSettings(data);
        setSelectedLanguage((data.interfaceLanguage as 'en' | 'am' | 'om') || interfaceLanguage);
        setEmailNotifications(data.emailNotifications);
        setPushNotifications(data.pushNotifications);
        setTheme(data.theme || 'light');
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load settings from server.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const updated = await settingsApi.updateSettings(accessToken, {
        interfaceLanguage: selectedLanguage,
        emailNotifications,
        pushNotifications,
        theme,
      });

      setSettings(updated);
      setInterfaceLanguage(selectedLanguage as 'en' | 'am' | 'om');
      setSuccess('Settings successfully saved to the server.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('settings')}</h2>
          <p>Manage your account preferences, notification settings, and system configuration.</p>
        </div>
      </div>

      <div className="content-card" style={{ maxWidth: '700px' }}>
        {loading ? (
          <p className="form-hint">Loading your settings from the server...</p>
        ) : (
          <form onSubmit={handleSubmit} className="category-form">
            <div className="section-heading" style={{ marginBottom: '16px' }}>
              <div>
                <h3>Account Information</h3>
                <p>Logged in as {user?.fullName} ({user?.email})</p>
              </div>
            </div>

            <div className="hymn-field">
              <label htmlFor="settings-language">Interface Language</label>
              <select
                id="settings-language"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as 'en' | 'am' | 'om')}
              >
                <option value="en">English</option>
                <option value="am">አማርኛ (Amharic)</option>
                <option value="om">Afaan Oromoo</option>
              </select>
              <p className="form-hint">Controls the language used throughout the administration panel.</p>
            </div>

            <div className="hymn-field">
              <label htmlFor="settings-theme">Theme</label>
              <select
                id="settings-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            <div style={{ marginTop: '20px', marginBottom: '20px' }}>
              <div className="section-heading" style={{ marginBottom: '12px' }}>
                <div>
                  <h3>Notification Preferences</h3>
                  <p>Choose which notifications you wish to receive.</p>
                </div>
              </div>

              <label className="permission-checkbox" style={{ marginBottom: '12px' }}>
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                />
                <span>Email notifications for hymn submission reviews and approvals</span>
              </label>

              <label className="permission-checkbox">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                />
                <span>In-app push notifications for content changes</span>
              </label>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}
            {success && <p className="form-hint" style={{ color: 'var(--success, #10b981)', fontWeight: 600 }}>{success}</p>}
            {settings?.updatedAt && (
              <p className="form-hint" style={{ fontSize: '0.8rem' }}>
                Last saved: {new Date(settings.updatedAt).toLocaleString()}
              </p>
            )}

            <div className="form-actions" style={{ marginTop: '24px' }}>
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
