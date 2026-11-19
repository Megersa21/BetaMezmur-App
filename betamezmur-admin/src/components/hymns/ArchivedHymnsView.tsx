import { useState, useEffect } from 'react';
import {
  hymnsApi,
  type AdminHymn,
} from '../../services/api';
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

  async function loadArchivedHymns() {
    if (!accessToken) return;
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
    if (!accessToken) return;
    setRestoringId(hymnId);
    setError('');
    setActionSuccess('');

    try {
      await hymnsApi.restoreHymn(accessToken, hymnId);
      setActionSuccess('Hymn successfully restored.');
      await loadArchivedHymns();
      onHymnRestored?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to restore hymn.',
      );
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('archivedHymns')}</h2>
          <p>View soft-deleted hymns, review their deletion reasons, and restore them when needed.</p>
        </div>
      </div>

      {actionSuccess && (
        <p className="form-hint" style={{ color: 'var(--success, #10b981)', fontWeight: 600 }}>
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
                archivedHymns.map((hymn) => (
                  <tr key={hymn.hymnId}>
                    <td>
                      <strong>{hymn.title}</strong>
                    </td>
                    <td>{hymn.languageName}</td>
                    <td>v{hymn.revisionNumber}</td>
                    <td>
                      <em>{(hymn as any).deletionReason || 'No reason specified'}</em>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="primary-button"
                        style={{ fontSize: '0.82rem', padding: '4px 12px' }}
                        disabled={restoringId === hymn.hymnId}
                        onClick={() => handleRestore(hymn.hymnId)}
                      >
                        {restoringId === hymn.hymnId ? 'Restoring...' : 'Restore'}
                      </button>
                    </td>
                  </tr>
                ))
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
