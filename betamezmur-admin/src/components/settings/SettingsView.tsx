import { useState, useEffect, type FormEvent } from 'react';
import { settingsApi, type UserSettings } from '../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

type SettingsViewProps = {
  onThemeChange: (theme: 'light' | 'dark') => void;
};

export default function SettingsView({ onThemeChange }: SettingsViewProps) {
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
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const data = await settingsApi.getSettings(accessToken!);
        if (cancelled) return;

        setSettings(data);
        setSelectedLanguage(
          (data.interfaceLanguage as 'en' | 'am' | 'om') || interfaceLanguage,
        );
        setEmailNotifications(data.emailNotifications);
        setPushNotifications(data.pushNotifications);

        const savedTheme = data.theme === 'dark' ? 'dark' : 'light';
        setTheme(savedTheme);
        onThemeChange(savedTheme);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('settingsLoadError'));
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

      const savedTheme = updated.theme === 'dark' ? 'dark' : 'light';
      setTheme(savedTheme);
      onThemeChange(savedTheme);

      setSuccess(t('settingsSaved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settingsSaveError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('settings')}</h2>
          <p>{t('settingsDescription')}</p>
        </div>
      </div>

      <div className="content-card" style={{ maxWidth: '700px' }}>
        {loading ? (
          <p className="form-hint">{t('loadingSettings')}</p>
        ) : (
          <form onSubmit={handleSubmit} className="category-form">
            <div className="section-heading" style={{ marginBottom: '16px' }}>
              <div>
                <h3>{t('accountInformation')}</h3>
                <p>
                  {t('loggedInAs')} {user?.fullName} ({user?.email})
                </p>
              </div>
            </div>

            <div className="hymn-field">
              <label htmlFor="settings-language">
                {t('interfaceLanguage')}
              </label>
              <select
                id="settings-language"
                value={selectedLanguage}
                onChange={(e) =>
                  setSelectedLanguage(e.target.value as 'en' | 'am' | 'om')
                }
              >
                <option value="en">English</option>
                <option value="am">አማርኛ (Amharic)</option>
                <option value="om">Afaan Oromoo</option>
              </select>
              <p className="form-hint">{t('interfaceLanguageDescription')}</p>
            </div>

            <div className="hymn-field">
              <label htmlFor="settings-theme">{t('theme')}</label>
              <select
                id="settings-theme"
                value={theme}
                onChange={(e) => {
                  const nextTheme =
                    e.target.value === 'dark' ? 'dark' : 'light';
                  setTheme(nextTheme);
                  onThemeChange(nextTheme);
                }}
              >
                <option value="light">{t('light')}</option>
                <option value="dark">{t('dark')}</option>
              </select>
            </div>

            <div
              className="settings-notification-options"
              style={{ marginTop: '20px', marginBottom: '20px' }}
            >
              <div className="section-heading" style={{ marginBottom: '12px' }}>
                <div>
                  <h3>{t('notificationPreferences')}</h3>
                  <p>{t('notificationPreferencesDescription')}</p>
                </div>
              </div>

              <label
                className="permission-checkbox"
                style={{ marginBottom: '12px' }}
              >
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                />
                <span>{t('emailNotificationsDescription')}</span>
              </label>

              <label className="permission-checkbox">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                />
                <span>{t('pushNotificationsDescription')}</span>
              </label>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p
                className="form-hint"
                style={{
                  color: 'var(--success, #10b981)',
                  fontWeight: 600,
                }}
                role="status"
              >
                {success}
              </p>
            )}

            {settings?.updatedAt && (
              <p className="form-hint" style={{ fontSize: '0.8rem' }}>
                {t('lastSaved')}:{' '}
                {new Date(settings.updatedAt).toLocaleString(
                  interfaceLanguage === 'am'
                    ? 'am-ET'
                    : interfaceLanguage === 'om'
                      ? 'om-ET'
                      : 'en-US',
                )}
              </p>
            )}

            <div className="form-actions" style={{ marginTop: '24px' }}>
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? t('saving') : t('saveSettings')}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
