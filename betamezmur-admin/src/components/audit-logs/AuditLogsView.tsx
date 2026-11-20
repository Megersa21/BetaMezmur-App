import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '../../auth/AuthContext';
import {
  auditLogsApi,
  type AuditAction,
  type AuditLog,
  type AuditLogFilters,
} from '../../services/api';

const PAGE_SIZE = 20;

const ACTION_OPTIONS: { value: AuditAction; label: string }[] = [
  { value: 'USER_APPROVED', label: 'User Approved' },
  { value: 'USER_ROLE_CHANGED', label: 'User Role Changed' },
  { value: 'USER_SUSPENDED', label: 'User Suspended' },
  { value: 'USER_REACTIVATED', label: 'User Reactivated' },
  { value: 'USER_DELETED', label: 'User Deleted' },
];

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
    width: '100%',
    color: 'var(--text-primary)',
  },
  heading: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '12px',
  },
  title: {
    margin: 0,
    fontSize: '22px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  description: {
    margin: '6px 0 0',
    color: 'var(--text-secondary)',
    fontSize: '14px',
  },
  filterPanel: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    alignItems: 'end',
    gap: '12px',
    padding: '16px',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    background: 'var(--card-background)',
  },
  field: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
    flex: '1 1 160px',
    minWidth: '140px',
  },
  label: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  input: {
    width: '100%',
    minHeight: '40px',
    padding: '8px 10px',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    background: 'var(--input-background)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    boxSizing: 'border-box' as const,
    colorScheme:
      'var(--color-scheme, light)' as React.CSSProperties['colorScheme'],
  },
  primaryButton: {
    minHeight: '40px',
    padding: '8px 18px',
    border: 'none',
    borderRadius: '8px',
    background: '#9781b4',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
  },
  secondaryButton: {
    minHeight: '40px',
    padding: '8px 16px',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    background: 'var(--card-background)',
    color: 'var(--text-primary)',
    fontWeight: 600,
    cursor: 'pointer',
  },
  tableWrapper: {
    width: '100%',
    overflowX: 'auto' as const,
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    background: 'var(--card-background)',
  },
  table: {
    width: '100%',
    minWidth: '950px',
    borderCollapse: 'collapse' as const,
    textAlign: 'left' as const,
    background: 'var(--card-background)',
  },
  th: {
    padding: '14px 12px',
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    borderBottom: '1px solid var(--border-color)',
    whiteSpace: 'nowrap' as const,
    background: 'var(--surface-background)',
  },
  td: {
    padding: '14px 12px',
    fontSize: '13px',
    color: 'var(--text-primary)',
    borderBottom: '1px solid var(--border-color)',
    verticalAlign: 'top' as const,
    background: 'var(--card-background)',
  },
  muted: {
    color: 'var(--text-secondary)',
    fontSize: '12px',
    marginTop: '4px',
  },
  badge: {
    display: 'inline-block',
    padding: '5px 9px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: 700,
    whiteSpace: 'nowrap' as const,
  },
  detailsButton: {
    padding: '5px 9px',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    background: 'var(--surface-background)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    fontSize: '12px',
  },
  detailsPanel: {
    padding: '14px',
    background: 'var(--surface-background)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    marginTop: '8px',
    fontSize: '12px',
    overflowWrap: 'anywhere' as const,
  },
  pagination: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '12px',
  },
  paginationButtons: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  message: {
    padding: '24px',
    textAlign: 'center' as const,
    color: 'var(--text-secondary)',
    fontSize: '14px',
    background: 'var(--card-background)',
  },
  error: {
    padding: '12px 16px',
    borderRadius: '8px',
    background: 'var(--error-background, #fff0f0)',
    color: 'var(--error-text, #b42318)',
    border: '1px solid var(--border-color)',
    fontSize: '13px',
  },
};

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function getActionStyle(action: AuditAction) {
  switch (action) {
    case 'USER_APPROVED':
      return {
        background: 'var(--success-background, #e8f5e9)',
        color: 'var(--success-text, #26733a)',
      };

    case 'USER_ROLE_CHANGED':
      return {
        background: 'var(--accent-background, #eee8fa)',
        color: 'var(--accent-text, #6845a0)',
      };

    case 'USER_SUSPENDED':
      return {
        background: 'var(--warning-background, #fff0e5)',
        color: 'var(--warning-text, #a64b12)',
      };

    case 'USER_REACTIVATED':
      return {
        background: 'var(--success-background, #e5f4f0)',
        color: 'var(--success-text, #16745b)',
      };

    case 'USER_DELETED':
      return {
        background: 'var(--error-background, #fdeaea)',
        color: 'var(--error-text, #b42318)',
      };

    default:
      return {
        background: 'var(--surface-background)',
        color: 'var(--text-primary)',
      };
  }
}

function formatAction(action: AuditAction): string {
  return (
    ACTION_OPTIONS.find((option) => option.value === action)?.label ?? action
  );
}

function formatDetails(details: Record<string, unknown>): string {
  return JSON.stringify(details, null, 2);
}

export default function AuditLogsView() {
  const { user, accessToken } = useAuth();

  const isGlobalAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');

  const [filters, setFilters] = useState<AuditLogFilters>({
    page: 1,
    limit: PAGE_SIZE,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    if (!accessToken || !isGlobalAdmin) {
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await auditLogsApi.listAuditLogs(accessToken, filters);

      setLogs(response.data);

      setPagination({
        page: response.pagination.page,
        limit: response.pagination.limit,
        total: response.pagination.total,
        totalPages: response.pagination.totalPages,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load audit logs. Please try again.',
      );
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [accessToken, filters, isGlobalAdmin]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleApplyFilters = () => {
    if (fromInput && toInput && fromInput > toInput) {
      setError('The end date cannot be earlier than the start date.');
      return;
    }

    setExpandedLogId(null);

    setFilters({
      page: 1,
      limit: PAGE_SIZE,
      search: searchInput.trim() || undefined,
      action: (actionInput || undefined) as AuditAction | undefined,
      from: fromInput || undefined,
      to: toInput || undefined,
    });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActionInput('');
    setFromInput('');
    setToInput('');
    setExpandedLogId(null);

    setFilters({
      page: 1,
      limit: PAGE_SIZE,
    });
  };

  const handlePageChange = (nextPage: number) => {
    if (
      loading ||
      nextPage < 1 ||
      nextPage > pagination.totalPages ||
      nextPage === pagination.page
    ) {
      return;
    }

    setExpandedLogId(null);

    setFilters((current) => ({
      ...current,
      page: nextPage,
    }));
  };

  const hasPreviousPage = pagination.page > 1;
  const hasNextPage = pagination.page < pagination.totalPages;
  const hasMultiplePages = pagination.totalPages > 1;

  if (!isGlobalAdmin) {
    return (
      <div style={styles.message}>
        You do not have permission to view audit logs.
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.heading}>
        <div>
          <h2 style={styles.title}>Audit Logs</h2>
          <p style={styles.description}>
            Review important user-management activities performed by
            administrators.
          </p>
        </div>

        <button
          type="button"
          style={styles.secondaryButton}
          onClick={() => void loadLogs()}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div style={styles.filterPanel}>
        <div style={{ ...styles.field, flex: '2 1 220px' }}>
          <label htmlFor="audit-search" style={styles.label}>
            Search
          </label>
          <input
            id="audit-search"
            type="search"
            placeholder="Search actor or target..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleApplyFilters();
            }}
            style={styles.input}
          />
        </div>

        <div style={styles.field}>
          <label htmlFor="audit-action" style={styles.label}>
            Action
          </label>
          <select
            id="audit-action"
            value={actionInput}
            onChange={(event) => setActionInput(event.target.value)}
            style={styles.input}
            className="audit-action-select"
          >
            <option value="">All actions</option>

            {ACTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label htmlFor="audit-from" style={styles.label}>
            From date
          </label>
          <input
            id="audit-from"
            type="date"
            value={fromInput}
            onChange={(event) => setFromInput(event.target.value)}
            style={styles.input}
          />
        </div>

        <div style={styles.field}>
          <label htmlFor="audit-to" style={styles.label}>
            To date
          </label>
          <input
            id="audit-to"
            type="date"
            value={toInput}
            onChange={(event) => setToInput(event.target.value)}
            style={styles.input}
          />
        </div>

        <button
          type="button"
          style={styles.primaryButton}
          onClick={handleApplyFilters}
        >
          Apply Filters
        </button>

        <button
          type="button"
          style={styles.secondaryButton}
          onClick={handleResetFilters}
        >
          Reset
        </button>
      </div>

      {error && (
        <div role="alert" style={styles.error}>
          {error}
        </div>
      )}

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Date &amp; Time</th>
              <th style={styles.th}>Action</th>
              <th style={styles.th}>Administrator</th>
              <th style={styles.th}>Target User</th>
              <th style={styles.th}>IP Address</th>
              <th style={styles.th}>Details</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={styles.message}>
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} style={styles.message}>
                  {error
                    ? 'Audit logs could not be loaded.'
                    : 'No audit logs found.'}
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const expanded = expandedLogId === log.id;

                return (
                  <tr key={log.id}>
                    <td style={styles.td}>{formatDate(log.createdAt)}</td>

                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.badge,
                          ...getActionStyle(log.action),
                        }}
                      >
                        {formatAction(log.action)}
                      </span>
                    </td>

                    <td style={styles.td}>
                      <strong>{log.actorName}</strong>
                      <div style={styles.muted}>{log.actorEmail}</div>
                      <div style={styles.muted}>Role: {log.actorRole}</div>
                    </td>

                    <td style={styles.td}>
                      <strong>{log.targetName}</strong>
                      <div style={styles.muted}>{log.targetEmail}</div>
                    </td>

                    <td style={styles.td}>{log.ipAddress || '—'}</td>

                    <td style={styles.td}>
                      <button
                        type="button"
                        style={styles.detailsButton}
                        onClick={() =>
                          setExpandedLogId(expanded ? null : log.id)
                        }
                        aria-expanded={expanded}
                      >
                        {expanded ? 'Hide' : 'View'}
                      </button>

                      {expanded && (
                        <div style={styles.detailsPanel}>
                          <strong>Event details</strong>
                          <pre
                            style={{
                              whiteSpace: 'pre-wrap',
                              fontFamily: 'inherit',
                              margin: '8px 0 12px',
                            }}
                          >
                            {formatDetails(log.details)}
                          </pre>

                          <strong>User agent</strong>
                          <p style={{ margin: '6px 0 0' }}>
                            {log.userAgent || 'Not available'}
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={styles.pagination}>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          {loading
            ? 'Loading records...'
            : pagination.total === 0
              ? 'No records'
              : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                  pagination.page * pagination.limit,
                  pagination.total,
                )} of ${pagination.total} records`}
        </span>

        {hasMultiplePages && (
          <div style={styles.paginationButtons}>
            {hasPreviousPage && (
              <button
                type="button"
                style={styles.secondaryButton}
                disabled={loading}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                Previous
              </button>
            )}

            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0 8px',
                fontSize: '13px',
                color: 'var(--text-primary)',
              }}
            >
              Page {pagination.page} of {pagination.totalPages}
            </span>

            {hasNextPage && (
              <button
                type="button"
                style={styles.secondaryButton}
                disabled={loading}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
