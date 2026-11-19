import { useState, useEffect } from 'react';
import {
  notificationsApi,
  type AdminNotification,
} from '../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export default function NotificationsView({
  onUnreadCountChange,
}: {
  onUnreadCountChange?: (count: number) => void;
}) {
  const { accessToken } = useAuth();
  const { t } = useLanguage();

  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadNotifications() {
    if (!accessToken) return;
    setLoading(true);
    setError('');

    try {
      const response = await notificationsApi.listNotifications(accessToken, {
        unreadOnly,
        limit: 50,
      });

      setNotifications(response.data);
      const count = response.pagination.unreadCount ?? 0;
      setUnreadCount(count);
      onUnreadCountChange?.(count);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load notifications from the server.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
  }, [accessToken, unreadOnly]);

  async function handleMarkAsRead(id: string) {
    if (!accessToken) return;

    try {
      await notificationsApi.markAsRead(accessToken, id);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isRead: true, readAt: new Date().toISOString() } : item,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      onUnreadCountChange?.(Math.max(0, unreadCount - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as read.');
    }
  }

  async function handleMarkAllAsRead() {
    if (!accessToken) return;

    try {
      await notificationsApi.markAllAsRead(accessToken);
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true, readAt: new Date().toISOString() })),
      );
      setUnreadCount(0);
      onUnreadCountChange?.(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all as read.');
    }
  }

  function getNotificationIcon(type: string): string {
    switch (type) {
      case 'REVISION_SUBMITTED':
        return '✎';
      case 'REVISION_APPROVED':
        return '✓';
      case 'REVISION_REJECTED':
        return '✕';
      case 'HYMN_DELETED':
        return '🗑';
      case 'HYMN_RESTORED':
        return '↺';
      case 'ADMIN_INVITATION':
        return '✉';
      default:
        return 'ℹ';
    }
  }

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('notifications')}</h2>
          <p>
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`
              : 'You are all caught up! No unread notifications.'}
          </p>
        </div>

        <div className="form-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setUnreadOnly((prev) => !prev)}
          >
            {unreadOnly ? 'Show All' : 'Show Unread Only'}
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              className="primary-button"
              onClick={handleMarkAllAsRead}
            >
              Mark All as Read
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="content-card">
        {loading ? (
          <p className="form-hint">Loading notifications from server...</p>
        ) : notifications.length === 0 ? (
          <p className="empty-state">
            {unreadOnly ? 'No unread notifications.' : 'No notifications found.'}
          </p>
        ) : (
          <div className="notification-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className="approval-item"
                style={{
                  opacity: notif.isRead ? 0.75 : 1,
                  borderLeft: notif.isRead ? '3px solid transparent' : '3px solid var(--primary, #0070f3)',
                  padding: '12px 16px',
                  backgroundColor: notif.isRead ? 'inherit' : 'rgba(0, 112, 243, 0.04)',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '1.2rem' }}>{getNotificationIcon(notif.type)}</span>
                    <strong>{notif.title}</strong>
                    {!notif.isRead && (
                      <span
                        className="status"
                        style={{
                          backgroundColor: 'var(--primary, #0070f3)',
                          color: '#fff',
                          fontSize: '0.7rem',
                          padding: '2px 6px',
                          borderRadius: '10px',
                        }}
                      >
                        New
                      </span>
                    )}
                  </div>
                  <p style={{ margin: '4px 0 6px 0', fontSize: '0.92rem' }}>{notif.message}</p>
                  <small style={{ color: 'var(--text-muted, #888)' }}>
                    {new Date(notif.createdAt).toLocaleString()}
                  </small>
                </div>

                {!notif.isRead && (
                  <div className="approval-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ fontSize: '0.8rem', padding: '4px 10px' }}
                      onClick={() => handleMarkAsRead(notif.id)}
                    >
                      Mark as Read
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
