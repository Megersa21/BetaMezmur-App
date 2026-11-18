import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { languagesApi, type Language } from '../../services/api';
import './languageManagement.css';

const PAGE_SIZE = 20;
const FEEDBACK_DURATION = 5000;

type Feedback = {
  type: 'success' | 'error';
  message: string;
} | null;

type LanguageForm = {
  name: string;
  nativeName: string;
  code: string;
};

const emptyForm: LanguageForm = {
  name: '',
  nativeName: '',
  code: '',
};

const messages = {
  en: {
    title: 'Language Management',
    description: 'Add, edit, activate, and deactivate hymn languages.',
    add: 'Add Language',
    refresh: 'Refresh',
    name: 'Language Name',
    nativeName: 'Native Name',
    code: 'Language Code',
    status: 'Status',
    actions: 'Actions',
    active: 'Active',
    inactive: 'Inactive',
    activate: 'Activate',
    deactivate: 'Deactivate',
    edit: 'Edit',
    save: 'Save Language',
    update: 'Update Language',
    cancel: 'Cancel',
    addTitle: 'Add New Language',
    editTitle: 'Edit Language',
    empty: 'No languages found.',
    loading: 'Loading languages...',
    previous: 'Previous',
    next: 'Next',
    page: 'Page',
    of: 'of',
    created: 'Language created successfully.',
    updated: 'Language updated successfully.',
    statusUpdated: 'Language status updated successfully.',
    loadError: 'Could not load languages.',
    saveError: 'Could not save the language.',
    statusError: 'Could not update language status.',
    confirmActivate: 'Are you sure you want to activate this language?',
    confirmDeactivate:
      'Are you sure you want to deactivate this language? Existing hymns, categories, and translations will be preserved.',
    required: 'Please complete all language fields.',
  },
  am: {
    title: 'የቋንቋ አስተዳደር',
    description: 'የመዝሙር ቋንቋዎችን ይጨምሩ፣ ያርሙ፣ ያንቁ ወይም ያቦዝኑ።',
    add: 'ቋንቋ ጨምር',
    refresh: 'አድስ',
    name: 'የቋንቋ ስም',
    nativeName: 'የአፍ መፍቻ ስም',
    code: 'የቋንቋ ኮድ',
    status: 'ሁኔታ',
    actions: 'ተግባሮች',
    active: 'ንቁ',
    inactive: 'የቦዘነ',
    activate: 'አንቃ',
    deactivate: 'አቦዝን',
    edit: 'አርም',
    save: 'ቋንቋ አስቀምጥ',
    update: 'ቋንቋ አዘምን',
    cancel: 'ይቅር',
    addTitle: 'አዲስ ቋንቋ ጨምር',
    editTitle: 'ቋንቋ አርም',
    empty: 'ምንም ቋንቋ አልተገኘም።',
    loading: 'ቋንቋዎች በመጫን ላይ...',
    previous: 'ቀዳሚ',
    next: 'ቀጣይ',
    page: 'ገጽ',
    of: 'ከ',
    created: 'ቋንቋው በተሳካ ሁኔታ ተፈጥሯል።',
    updated: 'ቋንቋው በተሳካ ሁኔታ ታድሷል።',
    statusUpdated: 'የቋንቋው ሁኔታ ተቀይሯል።',
    loadError: 'ቋንቋዎችን መጫን አልተቻለም።',
    saveError: 'ቋንቋውን ማስቀመጥ አልተቻለም።',
    statusError: 'የቋንቋውን ሁኔታ ማዘመን አልተቻለም።',
    confirmActivate: 'ይህን ቋንቋ ማንቃት ይፈልጋሉ?',
    confirmDeactivate: 'ይህን ቋንቋ ማቦዘን ይፈልጋሉ? ያሉ መዝሙሮች፣ ምድቦች እና ትርጉሞች ይጠበቃሉ።',
    required: 'እባክዎ ሁሉንም የቋንቋ መረጃዎች ያስገቡ።',
  },
  om: {
    title: 'Bulchiinsa Afaanotaa',
    description:
      'Afaanota faaruu dabali, gulaali, hojii irra oolchi ykn dhaabi.',
    add: 'Afaan Dabaluu',
    refresh: 'Haaromsi',
    name: 'Maqaa Afaanii',
    nativeName: 'Maqaa Afaanichaa',
    code: 'Koodii Afaanii',
    status: 'Haala',
    actions: 'Gochaalee',
    active: 'Hojii irra jira',
    inactive: 'Hojii irra hin jiru',
    activate: 'Hojii irra oolchi',
    deactivate: 'Dhaabi',
    edit: 'Gulaali',
    save: 'Afaan Galmeessi',
    update: 'Afaan Haaromsi',
    cancel: 'Dhiisi',
    addTitle: 'Afaan Haaraa Dabaluu',
    editTitle: 'Afaan Gulaaluu',
    empty: 'Afaan hin argamne.',
    loading: 'Afaanota fe’aa jira...',
    previous: 'Kan duraa',
    next: 'Kan itti aanu',
    page: 'Fuula',
    of: 'keessaa',
    created: 'Afaan milkaa’inaan uumameera.',
    updated: 'Afaan milkaa’inaan haaromfameera.',
    statusUpdated: 'Haalli afaanichaa jijjiirameera.',
    loadError: 'Afaanota fe’uun hin danda’amne.',
    saveError: 'Afaan galmeessuun hin danda’amne.',
    statusError: 'Haala afaanichaa jijjiiruun hin danda’amne.',
    confirmActivate: 'Afaan kana hojii irra oolchuu barbaaddaa?',
    confirmDeactivate:
      'Afaan kana dhaabuu barbaaddaa? Faaruu, ramaddii fi hiikkaawwan duraan jiran ni eegamu.',
    required: 'Maaloo odeeffannoo afaanichaa guutuu galchi.',
  },
};

export default function LanguageManagement() {
  const { accessToken } = useAuth();

  // The interface language is independent of hymn content languages.
  const [interfaceLanguage, setInterfaceLanguage] = useState<
    'en' | 'am' | 'om'
  >('en');

  useEffect(() => {
    const stored = localStorage.getItem('adminLanguage');
    if (stored === 'en' || stored === 'am' || stored === 'om') {
      setInterfaceLanguage(stored);
    }
  }, []);

  const t = messages[interfaceLanguage];

  const [languages, setLanguages] = useState<Language[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState<Language | null>(null);
  const [form, setForm] = useState<LanguageForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!feedback) return;

    const timer = window.setTimeout(() => setFeedback(null), FEEDBACK_DURATION);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    let cancelled = false;

    async function loadLanguages() {
      if (!accessToken) {
        setLanguages([]);
        setLoading(false);
        setFeedback({
          type: 'error',
          message: t.loadError,
        });
        return;
      }

      setLoading(true);

      try {
        const response = await languagesApi.listAllLanguages(accessToken, {
          page,
          limit: PAGE_SIZE,
        });

        if (cancelled) return;

        setLanguages(response.data);
        setTotalPages(response.pagination.totalPages);
      } catch {
        if (cancelled) return;

        setFeedback({
          type: 'error',
          message: t.loadError,
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadLanguages();

    return () => {
      cancelled = true;
    };
  }, [accessToken, page, refreshKey]);

  function openAddModal() {
    setEditingLanguage(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(language: Language) {
    setEditingLanguage(language);
    setForm({
      name: language.name,
      nativeName: language.nativeName,
      code: language.code,
    });
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessToken || saving) return;

    const name = form.name.trim();
    const nativeName = form.nativeName.trim();
    const code = form.code.trim().toLowerCase();

    if (!name || !nativeName || !code) {
      setFeedback({ type: 'error', message: t.required });
      return;
    }

    setSaving(true);

    try {
      if (editingLanguage) {
        await languagesApi.updateLanguage(accessToken, editingLanguage.id, {
          name,
          nativeName,
          code,
        });

        setFeedback({ type: 'success', message: t.updated });
      } else {
        await languagesApi.createLanguage(accessToken, {
          name,
          nativeName,
          code,
        });

        setFeedback({ type: 'success', message: t.created });
        setPage(1);
      }

      setModalOpen(false);
      setRefreshKey((value) => value + 1);
    } catch {
      setFeedback({ type: 'error', message: t.saveError });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(language: Language) {
    if (!accessToken || busyId) return;

    const confirmation = language.isActive
      ? window.confirm(t.confirmDeactivate)
      : window.confirm(t.confirmActivate);

    if (!confirmation) return;

    setBusyId(language.id);

    try {
      await languagesApi.updateLanguageStatus(
        accessToken,
        language.id,
        !language.isActive,
      );

      setFeedback({ type: 'success', message: t.statusUpdated });
      setRefreshKey((value) => value + 1);
    } catch {
      setFeedback({ type: 'error', message: t.statusError });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="language-management-page">
      <header className="language-management-header">
        <div>
          <h1>{t.title}</h1>
          <p>{t.description}</p>
        </div>

        <div className="language-management-header-actions">
          <button
            type="button"
            className="language-refresh-button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
          >
            {t.refresh}
          </button>

          <button type="button" onClick={openAddModal}>
            + {t.add}
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`language-feedback language-feedback-${feedback.type}`}
          role="status"
        >
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="language-loading">{t.loading}</div>
      ) : languages.length === 0 ? (
        <div className="language-empty-state">
          <h2>{t.empty}</h2>
        </div>
      ) : (
        <>
          <div className="language-table-container">
            <table className="language-management-table">
              <thead>
                <tr>
                  <th>{t.name}</th>
                  <th>{t.nativeName}</th>
                  <th>{t.code}</th>
                  <th>{t.status}</th>
                  <th>{t.actions}</th>
                </tr>
              </thead>

              <tbody>
                {languages.map((language) => (
                  <tr key={language.id}>
                    <td data-label={t.name}>
                      <strong>{language.name}</strong>
                    </td>

                    <td data-label={t.nativeName}>{language.nativeName}</td>

                    <td data-label={t.code}>
                      <span className="language-code">{language.code}</span>
                    </td>

                    <td data-label={t.status}>
                      <span
                        className={`language-status-badge ${
                          language.isActive
                            ? 'language-status-active'
                            : 'language-status-inactive'
                        }`}
                      >
                        {language.isActive ? t.active : t.inactive}
                      </span>
                    </td>

                    <td data-label={t.actions}>
                      <div className="language-row-actions">
                        <button
                          type="button"
                          className="language-edit-button"
                          onClick={() => openEditModal(language)}
                          disabled={busyId === language.id}
                        >
                          {t.edit}
                        </button>

                        <button
                          type="button"
                          className={
                            language.isActive
                              ? 'language-deactivate-button'
                              : 'language-activate-button'
                          }
                          onClick={() => void handleStatusChange(language)}
                          disabled={busyId !== null}
                        >
                          {busyId === language.id
                            ? '...'
                            : language.isActive
                              ? t.deactivate
                              : t.activate}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="language-pagination">
            <span>
              {t.page} {page} {t.of} {totalPages}
            </span>

            <div>
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1 || loading}
              >
                {t.previous}
              </button>

              <button
                type="button"
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
                disabled={page >= totalPages || loading}
              >
                {t.next}
              </button>
            </div>
          </div>
        </>
      )}

      {modalOpen && (
        <div
          className="language-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <form className="language-modal" onSubmit={handleSave}>
            <div className="language-modal-header">
              <div>
                <h2>{editingLanguage ? t.editTitle : t.addTitle}</h2>
              </div>

              <button
                type="button"
                className="language-modal-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="language-modal-body">
              <label htmlFor="language-name">{t.name}</label>
              <input
                id="language-name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                minLength={2}
                maxLength={100}
                required
              />

              <label htmlFor="language-native-name">{t.nativeName}</label>
              <input
                id="language-native-name"
                value={form.nativeName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    nativeName: event.target.value,
                  }))
                }
                minLength={2}
                maxLength={100}
                required
              />

              <label htmlFor="language-code">{t.code}</label>
              <input
                id="language-code"
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code: event.target.value
                      .toLowerCase()
                      .replace(/[^a-z]/g, ''),
                  }))
                }
                minLength={2}
                maxLength={10}
                pattern="[a-z]{2,10}"
                required
              />
            </div>

            <div className="language-modal-footer">
              <button
                type="button"
                className="language-cancel-button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                {t.cancel}
              </button>

              <button type="submit" disabled={saving}>
                {saving ? '...' : editingLanguage ? t.update : t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
