import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
  usersApi,
  languagesApi,
  categoriesApi,
  type ManagedUser,
  type ManagedUserRole,
  type ManagedUserStatus,
  type Language,
  type AdminCategory,
  type PaginatedResponse,
} from '../../services/api';
import './UserManagement.css';

type UserAssignment = {
  role: ManagedUserRole;
  languageIds: string[];
  categoryIds: string[];
};

const PROTECTED_SUPER_ADMIN_EMAIL = 'juniorbek@21gmail.com';
const PAGE_SIZE = 20;
const FEEDBACK_DURATION = 5000;

const roleLabels: Record<ManagedUserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  LANGUAGE_ADMIN: 'Language Admin',
  MINOR_ADMIN: 'Minor Admin',
  ORDINARY_USER: 'Ordinary User',
};

const statusLabels: Record<ManagedUserStatus, string> = {
  PENDING: 'Pending',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  INACTIVE: 'Inactive',
};

// Identify the original protected account.
function isOriginalProtectedAccount(user: ManagedUser): boolean {
  return (
    user.email.trim().toLowerCase() ===
    PROTECTED_SUPER_ADMIN_EMAIL.toLowerCase()
  );
}

// Every Super Admin account is protected from role and account actions.
function isProtectedAccount(user: ManagedUser): boolean {
  return isOriginalProtectedAccount(user) || user.role === 'SUPER_ADMIN';
}

function getUserAssignment(user: ManagedUser): UserAssignment {
  const needsLanguage =
    user.role === 'LANGUAGE_ADMIN' || user.role === 'MINOR_ADMIN';

  const language = needsLanguage
    ? user.languages.find((item) => item.code === 'am' || item.code === 'om')
    : undefined;

  return {
    role: user.role,
    languageIds: language ? [language.id] : [],
    categoryIds:
      user.role === 'MINOR_ADMIN'
        ? user.categories.map((category) => category.id)
        : [],
  };
}

function sameAssignment(a: UserAssignment, b: UserAssignment): boolean {
  return (
    a.role === b.role &&
    JSON.stringify([...a.languageIds].sort()) ===
      JSON.stringify([...b.languageIds].sort()) &&
    JSON.stringify([...a.categoryIds].sort()) ===
      JSON.stringify([...b.categoryIds].sort())
  );
}

export default function UserManagement() {
  const { accessToken } = useAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, UserAssignment>
  >({});

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<
    PaginatedResponse<ManagedUser>['pagination'] | null
  >(null);

  const [loading, setLoading] = useState(true);
  const [referenceDataLoading, setReferenceDataLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [draftAssignment, setDraftAssignment] = useState<UserAssignment | null>(
    null,
  );

  const availableHymnLanguages = languages.filter(
    (language) =>
      language.isActive && (language.code === 'am' || language.code === 'om'),
  );

  // Automatically dismiss every feedback message after five seconds.
  useEffect(() => {
    if (!error && !success) return;

    const timeoutId = window.setTimeout(() => {
      setError('');
      setSuccess('');
    }, FEEDBACK_DURATION);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [error, success]);

  // Load languages and categories.
  useEffect(() => {
    if (!accessToken) {
      setReferenceDataLoading(false);
      return;
    }

    let cancelled = false;

    const loadReferenceData = async () => {
      setReferenceDataLoading(true);

      try {
        const [languageResponse, firstCategoryPage] = await Promise.all([
          languagesApi.listLanguages(),
          categoriesApi.listAdminCategories(accessToken, {
            page: 1,
            limit: 100,
          }),
        ]);

        let allCategories = [...firstCategoryPage.data];

        for (
          let currentPage = 2;
          currentPage <= firstCategoryPage.pagination.totalPages;
          currentPage += 1
        ) {
          const categoryPage = await categoriesApi.listAdminCategories(
            accessToken,
            { page: currentPage, limit: 100 },
          );

          allCategories = [...allCategories, ...categoryPage.data];
        }

        if (!cancelled) {
          setLanguages(languageResponse);
          setCategories(allCategories);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load languages and categories.',
          );
        }
      } finally {
        if (!cancelled) {
          setReferenceDataLoading(false);
        }
      }
    };

    void loadReferenceData();

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  // Load users and synchronize assignments with server data.
  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadUsers = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await usersApi.listUsers(accessToken, {
          page,
          limit: PAGE_SIZE,
          q: search.trim() || undefined,
          role:
            roleFilter === 'ALL' ? undefined : (roleFilter as ManagedUserRole),
          status:
            statusFilter === 'ALL'
              ? undefined
              : (statusFilter as ManagedUserStatus),
        });

        if (!cancelled) {
          setUsers(response.data);
          setPagination(response.pagination);

          setAssignments((current) => {
            const next = { ...current };

            response.data.forEach((user) => {
              if (!next[user.id]) {
                next[user.id] = getUserAssignment(user);
              }
            });

            return next;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load users.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [accessToken, page, search, roleFilter, statusFilter, refreshKey]);

  const refreshUsers = () => {
    setRefreshKey((current) => current + 1);
  };

  const getAssignment = (user: ManagedUser) =>
    assignments[user.id] ?? getUserAssignment(user);

  const isAssignmentChanged = (user: ManagedUser) =>
    !sameAssignment(getAssignment(user), getUserAssignment(user));

  // Super Admin accounts cannot open the role editor.
  const openRoleEditor = (user: ManagedUser) => {
    if (isProtectedAccount(user)) return;

    const current = getAssignment(user);

    setEditingUser(user);
    setDraftAssignment({
      role: current.role,
      languageIds: [...current.languageIds],
      categoryIds: [...current.categoryIds],
    });

    setError('');
  };

  const closeRoleEditor = () => {
    setEditingUser(null);
    setDraftAssignment(null);
  };

  const handleDraftRoleChange = (role: ManagedUserRole) => {
    setDraftAssignment({
      role,
      languageIds: [],
      categoryIds: [],
    });
  };

  const handleDraftLanguageChange = (languageId: string) => {
    setDraftAssignment((current) =>
      current
        ? {
            ...current,
            languageIds: languageId ? [languageId] : [],
            categoryIds: [],
          }
        : current,
    );
  };

  const handleDraftCategoryChange = (categoryId: string, checked: boolean) => {
    setDraftAssignment((current) => {
      if (!current) return current;

      const categoryIds = checked
        ? [...current.categoryIds, categoryId]
        : current.categoryIds.filter((id) => id !== categoryId);

      return { ...current, categoryIds };
    });
  };

  const validateAssignment = (assignment: UserAssignment): string | null => {
    const requiresLanguage =
      assignment.role === 'LANGUAGE_ADMIN' || assignment.role === 'MINOR_ADMIN';

    if (requiresLanguage && assignment.languageIds.length !== 1) {
      return 'Select exactly one hymn language for this role.';
    }

    if (
      requiresLanguage &&
      !availableHymnLanguages.some(
        (language) => language.id === assignment.languageIds[0],
      )
    ) {
      return 'Choose an active Amharic or Afaan Oromoo language.';
    }

    if (!requiresLanguage && assignment.languageIds.length > 0) {
      return 'This role cannot have a language assignment.';
    }

    if (
      assignment.role === 'MINOR_ADMIN' &&
      assignment.categoryIds.length === 0
    ) {
      return 'Select at least one category for a Minor Admin.';
    }

    if (
      assignment.role !== 'MINOR_ADMIN' &&
      assignment.categoryIds.length > 0
    ) {
      return 'Only Minor Admins can have category assignments.';
    }

    if (assignment.role === 'MINOR_ADMIN') {
      const languageId = assignment.languageIds[0];

      const validCategoryIds = categories
        .filter(
          (category) =>
            category.isActive &&
            category.translations.some(
              (translation) => translation.languageId === languageId,
            ),
        )
        .map((category) => category.id);

      if (assignment.categoryIds.some((id) => !validCategoryIds.includes(id))) {
        return 'One or more selected categories are unavailable in that language.';
      }
    }

    return null;
  };

  const confirmRoleEditor = () => {
    if (!editingUser || !draftAssignment) return;
    if (isProtectedAccount(editingUser)) return;

    const validationError = validateAssignment(draftAssignment);

    if (validationError) {
      setSuccess('');
      setError(validationError);
      return;
    }

    setAssignments((current) => ({
      ...current,
      [editingUser.id]: draftAssignment,
    }));

    closeRoleEditor();
    setError('');
    setSuccess('Role selection updated. Save it to apply the change.');
  };

  // Approve pending registrations or save a permitted role change.
  const saveUserAssignment = async (user: ManagedUser) => {
    if (!accessToken || isOriginalProtectedAccount(user)) return;

    // Existing Super Admins cannot have their role or assignments changed.
    // A pending Super Admin can still be approved without changing its role.
    if (user.role === 'SUPER_ADMIN' && user.status !== 'PENDING') return;

    const assignment = getAssignment(user);

    if (user.role === 'SUPER_ADMIN' && assignment.role !== 'SUPER_ADMIN') {
      setError('Super Admin accounts cannot have their role changed.');
      return;
    }

    const validationError = validateAssignment(assignment);

    if (validationError) {
      setSuccess('');
      setError(validationError);
      return;
    }

    setBusyId(user.id);
    setError('');
    setSuccess('');

    try {
      if (user.status === 'PENDING') {
        await usersApi.approveUser(accessToken, user.id, {
          role: assignment.role,
          languageIds: assignment.languageIds,
          categoryIds: assignment.categoryIds,
        });

        setSuccess('Registration approved successfully.');
      } else {
        if (isProtectedAccount(user)) return;

        await usersApi.updateUserRole(accessToken, user.id, {
          role: assignment.role,
          languageIds: assignment.languageIds,
          categoryIds: assignment.categoryIds,
        });

        setSuccess('User role and assignments updated successfully.');
      }

      setAssignments((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });

      refreshUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : user.status === 'PENDING'
            ? 'Failed to approve registration.'
            : 'Failed to update user role.',
      );
    } finally {
      setBusyId(null);
    }
  };

  // Super Admin accounts cannot be suspended.
  const handleSuspend = async (user: ManagedUser) => {
    if (!accessToken || isProtectedAccount(user)) return;

    if (!window.confirm(`Suspend ${user.fullName}'s account?`)) return;

    setBusyId(user.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.suspendUser(accessToken, user.id);
      setSuccess('User account suspended successfully.');
      refreshUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to suspend user.');
    } finally {
      setBusyId(null);
    }
  };

  // Super Admin accounts cannot be reactivated through User Management.
  const handleReactivate = async (user: ManagedUser) => {
    if (!accessToken || isProtectedAccount(user)) return;

    if (!window.confirm(`Reactivate ${user.fullName}'s account?`)) return;

    setBusyId(user.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.reactivateUser(accessToken, user.id);
      setSuccess('User account reactivated successfully.');
      refreshUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to reactivate user.',
      );
    } finally {
      setBusyId(null);
    }
  };

  // Super Admin accounts cannot be deleted.
  const handleDelete = async (user: ManagedUser) => {
    if (!accessToken || isProtectedAccount(user)) return;

    const confirmed = window.confirm(
      `Permanently delete ${user.fullName} (${user.email})? This cannot be undone. Accounts with hymn or review history may not be deletable.`,
    );

    if (!confirmed) return;

    setBusyId(user.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.deleteUser(accessToken, user.id);
      setSuccess('User account deleted successfully.');
      refreshUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user.');
    } finally {
      setBusyId(null);
    }
  };

  const selectedLanguageId = draftAssignment?.languageIds[0] ?? '';

  const modalCategories = categories.filter(
    (category) =>
      category.isActive &&
      category.translations.some(
        (translation) => translation.languageId === selectedLanguageId,
      ),
  );

  const isRoleAssignmentRole =
    draftAssignment?.role === 'LANGUAGE_ADMIN' ||
    draftAssignment?.role === 'MINOR_ADMIN';

  const canGoPrevious = pagination?.hasPreviousPage ?? page > 1;
  const canGoNext = pagination?.hasNextPage ?? false;

  return (
    <section className="user-management-page">
      <div className="user-management-header">
        <div>
          <h1>User Management</h1>
          <p>
            Review registrations, manage user roles, and control account access.
          </p>
        </div>

        <button
          type="button"
          className="user-refresh-button"
          onClick={refreshUsers}
          disabled={loading}
        >
          Refresh Users
        </button>
      </div>

      {error && (
        <div className="user-feedback user-feedback-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="user-feedback user-feedback-success" role="status">
          {success}
        </div>
      )}

      <div className="user-management-filters">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search by name or email..."
          aria-label="Search users"
        />

        <select
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by role"
        >
          <option value="ALL">All Roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="LANGUAGE_ADMIN">Language Admin</option>
          <option value="MINOR_ADMIN">Minor Admin</option>
          <option value="ORDINARY_USER">Ordinary User</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {loading || referenceDataLoading ? (
        <div className="user-management-loading">
          Loading user management...
        </div>
      ) : users.length === 0 ? (
        <div className="user-empty-state">
          <h2>No users found</h2>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        <>
          <div className="user-table-container">
            <table className="user-management-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Approve</th>
                  <th>Suspend / Reactivate</th>
                  <th>Delete</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => {
                  const assignment = getAssignment(user);
                  const isBusy = busyId === user.id;
                  const changed = isAssignmentChanged(user);
                  const isProtected = isProtectedAccount(user);
                  const isOriginalProtected = isOriginalProtectedAccount(user);

                  const canSuspend = !isProtected && user.status === 'ACTIVE';

                  const canReactivate =
                    !isProtected &&
                    (user.status === 'SUSPENDED' || user.status === 'INACTIVE');

                  const canDelete = !isProtected;

                  return (
                    <tr key={user.id}>
                      <td className="user-identity-cell">
                        <strong>{user.fullName}</strong>
                        <span>{user.email}</span>
                        <small>
                          Registered:{' '}
                          {new Date(user.createdAt).toLocaleDateString()}
                        </small>
                      </td>

                      <td>
                        <span
                          className={`status-badge status-${user.status.toLowerCase()}`}
                        >
                          {statusLabels[user.status]}
                        </span>

                        {isProtected && (
                          <small className="user-protected-label">
                            {isOriginalProtected
                              ? 'Original protected account'
                              : 'Protected Super Admin'}
                          </small>
                        )}
                      </td>

                      <td className="user-role-cell">
                        <span>{roleLabels[assignment.role]}</span>

                        {isProtected ? (
                          <small className="user-protected-label">
                            Role locked
                          </small>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="user-change-role-button"
                              onClick={() => openRoleEditor(user)}
                              disabled={isBusy}
                            >
                              Change role
                            </button>

                            {changed && (
                              <>
                                <small className="user-unsaved-label">
                                  Unsaved changes
                                </small>

                                <button
                                  type="button"
                                  className="user-primary-action"
                                  disabled={isBusy}
                                  onClick={() => void saveUserAssignment(user)}
                                >
                                  {isBusy ? 'Saving...' : 'Save role'}
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </td>

                      <td className="user-action-cell">
                        {isOriginalProtected ? (
                          <span className="user-action-placeholder">
                            Protected
                          </span>
                        ) : user.status === 'PENDING' ? (
                          <button
                            type="button"
                            className="user-primary-action"
                            disabled={isBusy}
                            onClick={() => void saveUserAssignment(user)}
                          >
                            {isBusy ? 'Approving...' : 'Approve'}
                          </button>
                        ) : (
                          <span className="user-action-placeholder">—</span>
                        )}
                      </td>

                      <td className="user-action-cell">
                        {canSuspend ? (
                          <button
                            type="button"
                            className="user-secondary-action"
                            disabled={isBusy}
                            onClick={() => void handleSuspend(user)}
                          >
                            {isBusy ? 'Please wait...' : 'Suspend'}
                          </button>
                        ) : canReactivate ? (
                          <button
                            type="button"
                            className="user-secondary-action"
                            disabled={isBusy}
                            onClick={() => void handleReactivate(user)}
                          >
                            {isBusy ? 'Please wait...' : 'Reactivate'}
                          </button>
                        ) : (
                          <span className="user-action-placeholder">
                            {isProtected ? 'Protected' : '—'}
                          </span>
                        )}
                      </td>

                      <td className="user-action-cell">
                        {canDelete ? (
                          <button
                            type="button"
                            className="user-delete-action"
                            disabled={isBusy}
                            onClick={() => void handleDelete(user)}
                          >
                            {isBusy ? 'Deleting...' : 'Delete'}
                          </button>
                        ) : (
                          <span className="user-action-placeholder">
                            Protected
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="user-pagination">
            <span>
              {pagination
                ? `Page ${pagination.page} of ${pagination.totalPages} · ${pagination.totalItems} users`
                : `Page ${page}`}
            </span>

            <div>
              <button
                type="button"
                disabled={!canGoPrevious || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>

              <button
                type="button"
                disabled={!canGoNext || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {editingUser && draftAssignment && (
        <div
          className="user-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRoleEditor();
          }}
        >
          <section
            className="user-role-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-role-modal-title"
          >
            <div className="user-modal-header">
              <div>
                <h2 id="user-role-modal-title">Manage user role</h2>
                <p>
                  {editingUser.fullName} · {editingUser.email}
                </p>
              </div>

              <button
                type="button"
                className="user-modal-close"
                onClick={closeRoleEditor}
                aria-label="Close role editor"
              >
                ×
              </button>
            </div>

            <div className="user-modal-body">
              <label htmlFor="managed-user-role">Role</label>

              <select
                id="managed-user-role"
                value={draftAssignment.role}
                onChange={(event) =>
                  handleDraftRoleChange(event.target.value as ManagedUserRole)
                }
              >
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="LANGUAGE_ADMIN">Language Admin</option>
                <option value="MINOR_ADMIN">Minor Admin</option>
                <option value="ORDINARY_USER">Ordinary User</option>
              </select>

              {isRoleAssignmentRole && (
                <>
                  <label htmlFor="managed-user-language">
                    Assign hymn language
                  </label>

                  <select
                    id="managed-user-language"
                    value={selectedLanguageId}
                    onChange={(event) =>
                      handleDraftLanguageChange(event.target.value)
                    }
                  >
                    <option value="">Select a language</option>

                    {availableHymnLanguages.map((language) => (
                      <option key={language.id} value={language.id}>
                        {language.name}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {draftAssignment.role === 'MINOR_ADMIN' && (
                <div className="user-modal-category-section">
                  <h3>Assign categories</h3>

                  {!selectedLanguageId ? (
                    <p>Select a language to see its available categories.</p>
                  ) : modalCategories.length === 0 ? (
                    <p>
                      No active categories with translations exist for this
                      language.
                    </p>
                  ) : (
                    <div className="user-modal-category-list">
                      {modalCategories.map((category) => {
                        const translation = category.translations.find(
                          (item) => item.languageId === selectedLanguageId,
                        );

                        return (
                          <label key={category.id}>
                            <input
                              type="checkbox"
                              checked={draftAssignment.categoryIds.includes(
                                category.id,
                              )}
                              disabled={!selectedLanguageId}
                              onChange={(event) =>
                                handleDraftCategoryChange(
                                  category.id,
                                  event.target.checked,
                                )
                              }
                            />

                            <span>{translation?.name ?? category.slug}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {(draftAssignment.role === 'SUPER_ADMIN' ||
                draftAssignment.role === 'ORDINARY_USER') && (
                <p className="user-modal-hint">
                  This role does not require a language or category assignment.
                  Any previous assignments will be cleared when saved.
                </p>
              )}
            </div>

            <div className="user-modal-footer">
              <button
                type="button"
                className="user-secondary-action"
                onClick={closeRoleEditor}
              >
                Cancel
              </button>

              <button
                type="button"
                className="user-primary-action"
                onClick={confirmRoleEditor}
              >
                Confirm role
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
