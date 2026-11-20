import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '../../auth/AuthContext';
import {
  auditLogsApi,
  type AuditAction,
  type AuditLog,
  type AuditLogFilters,
} from '../../services/api';

import './AuditLogsView.css';

const PAGE_SIZE = 20;

const ACTION_OPTIONS: { value: AuditAction; label: string }[] = [
  { value: 'USER_APPROVED', label: 'User Approved' },
  { value: 'USER_ROLE_CHANGED', label: 'User Role Changed' },
  { value: 'USER_SUSPENDED', label: 'User Suspended' },
  { value: 'USER_REACTIVATED', label: 'User Reactivated' },
  { value: 'USER_DELETED', label: 'User Deleted' },
];

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatAction(action: AuditAction): string {
  return (
    ACTION_OPTIONS.find((option) => option.value === action)?.label ?? action
  );
}

function getActionClass(action: AuditAction): string {
  switch (action) {
    case 'USER_APPROVED':
      return 'audit-badge--approved';
    case 'USER_ROLE_CHANGED':
      return 'audit-badge--role-changed';
    case 'USER_SUSPENDED':
      return 'audit-badge--suspended';
    case 'USER_REACTIVATED':
      return 'audit-badge--reactivated';
    case 'USER_DELETED':
      return 'audit-badge--deleted';
    default:
      return 'audit-badge--default';
  }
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
    setError('');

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
      <div className="audit-message">
        You do not have permission to view audit logs.
      </div>
    );
  }

  return (
    <div className="audit-logs-page">
      <header className="audit-page-heading">
        <h2 className="audit-page-title">Audit Logs</h2>
        <p className="audit-page-description">
          Review important user-management activities performed by
          administrators.
        </p>
      </header>

      <section className="audit-collection-card">
        <div className="audit-collection-heading">
          <div>
            <h3 className="audit-collection-title">Audit Log Collection</h3>
            <p className="audit-collection-count">
              {loading
                ? 'Loading audit events...'
                : `${pagination.total} audit ${
                    pagination.total === 1 ? 'event' : 'events'
                  }`}
            </p>
          </div>

          <button
            type="button"
            className="audit-button audit-button--secondary"
            onClick={() => void loadLogs()}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <div className="audit-filter-panel">
          <div className="audit-field audit-field--search">
            <label htmlFor="audit-search" className="audit-label">
              Search
            </label>
            <input
              id="audit-search"
              type="search"
              className="audit-input"
              placeholder="Search actor or target..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleApplyFilters();
              }}
            />
          </div>

          <div className="audit-field">
            <label htmlFor="audit-action" className="audit-label">
              Action
            </label>
            <select
              id="audit-action"
              className="audit-input audit-select"
              value={actionInput}
              onChange={(event) => setActionInput(event.target.value)}
            >
              <option value="">All actions</option>
              {ACTION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-field">
            <label htmlFor="audit-from" className="audit-label">
              From date
            </label>
            <input
              id="audit-from"
              type="date"
              className="audit-input"
              value={fromInput}
              onChange={(event) => setFromInput(event.target.value)}
            />
          </div>

          <div className="audit-field">
            <label htmlFor="audit-to" className="audit-label">
              To date
            </label>
            <input
              id="audit-to"
              type="date"
              className="audit-input"
              value={toInput}
              onChange={(event) => setToInput(event.target.value)}
            />
          </div>

          <div className="audit-filter-actions">
            <button
              type="button"
              className="audit-button audit-button--primary"
              onClick={handleApplyFilters}
            >
              Apply Filters
            </button>

            <button
              type="button"
              className="audit-button audit-button--secondary"
              onClick={handleResetFilters}
            >
              Reset
            </button>
          </div>
        </div>

        {error && (
          <div className="audit-error" role="alert">
            {error}
          </div>
        )}

        <div className="audit-table-wrapper">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Action</th>
                <th>Administrator</th>
                <th>Target User</th>
                <th>IP Address</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="audit-table-message">
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="audit-table-message">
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
                      <td>{formatDate(log.createdAt)}</td>

                      <td>
                        <span
                          className={`audit-badge ${getActionClass(log.action)}`}
                        >
                          {formatAction(log.action)}
                        </span>
                      </td>

                      <td>
                        <strong>{log.actorName}</strong>
                        <div className="audit-muted">{log.actorEmail}</div>
                        <div className="audit-muted">Role: {log.actorRole}</div>
                      </td>

                      <td>
                        <strong>{log.targetName}</strong>
                        <div className="audit-muted">{log.targetEmail}</div>
                      </td>

                      <td>{log.ipAddress || '—'}</td>

                      <td>
                        <button
                          type="button"
                          className="audit-details-button"
                          onClick={() =>
                            setExpandedLogId(expanded ? null : log.id)
                          }
                          aria-expanded={expanded}
                        >
                          {expanded ? 'Hide' : 'View'}
                        </button>

                        {expanded && (
                          <div className="audit-details-panel">
                            <strong>Event details</strong>
                            <pre className="audit-details-json">
                              {formatDetails(log.details)}
                            </pre>

                            <strong>User agent</strong>
                            <p className="audit-user-agent">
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

        <div className="audit-pagination">
          <span className="audit-pagination-info">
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
            <div className="audit-pagination-buttons">
              {hasPreviousPage && (
                <button
                  type="button"
                  className="audit-button audit-button--secondary"
                  disabled={loading}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  Previous
                </button>
              )}

              <span className="audit-page-number">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              {hasNextPage && (
                <button
                  type="button"
                  className="audit-button audit-button--secondary"
                  disabled={loading}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
