import { useState, useEffect } from 'react';
import { hymnsApi, type AdminHymn } from '../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export default function ArchivedHymnsView({
  onHymnRestored,
}: {
  onHymnRestored?: () => void;
}) {
  const { accessToken } = useAuth();
  const { t } = useLanguage();

  const [archivedHymns, setArchivedHymns] = useState<AdminHymn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadArchivedHymns() {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await hymnsApi.listArchivedHymns(accessToken, {
        limit: 100,
      });

      setArchivedHymns(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load archived hymns from server.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadArchivedHymns();
  }, [accessToken]);

  async function handleRestore(hymnId: string) {
    if (!accessToken || restoringId || deletingId) return;

    setRestoringId(hymnId);
    setError('');
    setActionSuccess('');

    try {
      await hymnsApi.restoreHymn(accessToken, hymnId);
      setActionSuccess('Hymn successfully restored.');
      await loadArchivedHymns();
      onHymnRestored?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore hymn.');
    } finally {
      setRestoringId(null);
    }
  }

  async function handlePermanentDelete(hymn: AdminHymn) {
    if (!accessToken || restoringId || deletingId) return;

    const confirmed = window.confirm(
      `PERMANENTLY DELETE THIS HYMN?\n\n` +
        `Title: ${hymn.title}\n` +
        `Language: ${hymn.languageName}\n\n` +
        `This will permanently remove the archived hymn from the database. ` +
        `This action cannot be undone, and the hymn cannot be restored.\n\n` +
        `Are you absolutely sure?`,
    );

    if (!confirmed) return;

    setDeletingId(hymn.hymnId);
    setError('');
    setActionSuccess('');

    try {
      await hymnsApi.permanentlyDeleteHymn(accessToken, hymn.hymnId);

      setActionSuccess('Hymn permanently deleted.');
      await loadArchivedHymns();
      onHymnRestored?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to permanently delete hymn.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('archivedHymns')}</h2>
          <p>
            View soft-deleted hymns, review their deletion reasons, restore
            them, or permanently delete them.
          </p>
        </div>
      </div>

      {actionSuccess && (
        <p
          className="form-hint"
          style={{
            color: 'var(--success, #10b981)',
            fontWeight: 600,
          }}
        >
          {actionSuccess}
        </p>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Archived Collection</h2>
            <p>{archivedHymns.length} archived hymns</p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>{t('hymnTitle')}</th>
                <th>{t('language')}</th>
                <th>Revision</th>
                <th>Deletion Reason</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>Loading archived hymns from server...</td>
                </tr>
              ) : archivedHymns.length > 0 ? (
                archivedHymns.map((hymn) => {
                  const isRestoring = restoringId === hymn.hymnId;
                  const isDeleting = deletingId === hymn.hymnId;
                  const actionInProgress =
                    restoringId !== null || deletingId !== null;

                  return (
                    <tr key={hymn.hymnId}>
                      <td>
                        <strong>{hymn.title}</strong>
                      </td>

                      <td>{hymn.languageName}</td>

                      <td>v{hymn.revisionNumber}</td>

                      <td>
                        <em>
                          {(hymn as any).deletionReason ||
                            'No reason specified'}
                        </em>
                      </td>

                      <td>
                        <div
                          style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            className="primary-button"
                            style={{
                              fontSize: '0.82rem',
                              padding: '4px 12px',
                            }}
                            disabled={actionInProgress}
                            onClick={() => handleRestore(hymn.hymnId)}
                          >
                            {isRestoring ? 'Restoring...' : 'Restore'}
                          </button>

                          <button
                            type="button"
                            className="danger-button"
                            style={{
                              fontSize: '0.82rem',
                              padding: '4px 12px',
                            }}
                            disabled={actionInProgress}
                            onClick={() => handlePermanentDelete(hymn)}
                          >
                            {isDeleting ? 'Deleting...' : 'Permanently Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5}>No archived hymns found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
