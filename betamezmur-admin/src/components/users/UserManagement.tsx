import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
  usersApi,
  languagesApi,
  categoriesApi,
  type ManagedUser,
  type ManagedUserRole,
  type AssignableManagedUserRole,
  type ManagedUserStatus,
  type Language,
  type AdminCategory,
  type PaginatedResponse,
} from '../../services/api';
import './UserManagement.css';

type AccountTab = 'ADMIN' | 'MOBILE';

type UserAssignment = {
  role: AssignableManagedUserRole;
  languageIds: string[];
  categoryIds: string[];
};

type TabFilters = {
  search: string;
  status: string;
  page: number;
};

const PROTECTED_SUPER_ADMIN_EMAIL = 'juniorbek21@gmail.com';
const PAGE_SIZE = 20;
const FEEDBACK_DURATION = 5000;

const roleLabels: Record<ManagedUserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  LANGUAGE_ADMIN: 'Language Admin',
  MINOR_ADMIN: 'Minor Admin',
  ORDINARY_USER: 'Ordinary User',
  USER: 'Mobile App User',
};

const statusLabels: Record<ManagedUserStatus, string> = {
  PENDING: 'Pending',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  INACTIVE: 'Inactive',
};

function isOriginalProtectedAccount(user: ManagedUser): boolean {
  return (
    (user.email ?? '').trim().toLowerCase() ===
    PROTECTED_SUPER_ADMIN_EMAIL.toLowerCase()
  );
}

// Every Super Admin account is protected.
function isProtectedAccount(user: ManagedUser): boolean {
  return isOriginalProtectedAccount(user) || user.role === 'SUPER_ADMIN';
}

function getUserAssignment(user: ManagedUser): UserAssignment {
  const needsLanguage =
    user.role === 'LANGUAGE_ADMIN' || user.role === 'MINOR_ADMIN';

  const language = needsLanguage
    ? user.languages.find((item) => item.code === 'am' || item.code === 'om')
    : undefined;

  const role: AssignableManagedUserRole =
    user.role === 'SUPER_ADMIN' || user.role === 'USER' ? 'ADMIN' : user.role;

  return {
    role,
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
  const { accessToken, user } = useAuth();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState<AccountTab>('ADMIN');

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, UserAssignment>
  >({});

  // Each tab keeps its own search, status filter, and page.
  const [adminFilters, setAdminFilters] = useState<TabFilters>({
    search: '',
    status: 'ALL',
    page: 1,
  });

  const [mobileFilters, setMobileFilters] = useState<TabFilters>({
    search: '',
    status: 'ALL',
    page: 1,
  });

  const [adminRoleFilter, setAdminRoleFilter] = useState('ALL');

  const currentFilters = activeTab === 'ADMIN' ? adminFilters : mobileFilters;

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

  const updateCurrentFilters = (updates: Partial<TabFilters>) => {
    if (activeTab === 'ADMIN') {
      setAdminFilters((current) => ({ ...current, ...updates }));
    } else {
      setMobileFilters((current) => ({ ...current, ...updates }));
    }
  };

  // Automatically dismiss every feedback message after five seconds.
  useEffect(() => {
    if (!error && !success) return;

    const timeoutId = window.setTimeout(() => {
      setError('');
      setSuccess('');
    }, FEEDBACK_DURATION);

    return () => window.clearTimeout(timeoutId);
  }, [error, success]);

  // Load languages and categories for Super Admin role assignment.
  useEffect(() => {
    if (!accessToken || !isSuperAdmin) {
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
  }, [accessToken, isSuperAdmin]);

  // Load only the account type belonging to the active tab.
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
          accountType: activeTab,
          page: currentFilters.page,
          limit: PAGE_SIZE,
          q: currentFilters.search.trim() || undefined,
          role:
            activeTab === 'ADMIN' && adminRoleFilter !== 'ALL'
              ? (adminRoleFilter as ManagedUserRole)
              : activeTab === 'MOBILE'
                ? 'USER'
                : undefined,
          status:
            currentFilters.status === 'ALL'
              ? undefined
              : (currentFilters.status as ManagedUserStatus),
        });

        if (!cancelled) {
          setUsers(response.data);
          setPagination(response.pagination);

          // Only admin accounts need role assignments.
          if (activeTab === 'ADMIN') {
            setAssignments((current) => {
              const next = { ...current };

              response.data.forEach((managedUser) => {
                if (!next[managedUser.id]) {
                  next[managedUser.id] = getUserAssignment(managedUser);
                }
              });

              return next;
            });
          }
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
  }, [
    accessToken,
    activeTab,
    currentFilters.page,
    currentFilters.search,
    currentFilters.status,
    adminRoleFilter,
    refreshKey,
  ]);

  const refreshUsers = () => {
    setRefreshKey((current) => current + 1);
  };

  const getAssignment = (managedUser: ManagedUser) =>
    assignments[managedUser.id] ?? getUserAssignment(managedUser);

  const isAssignmentChanged = (managedUser: ManagedUser) =>
    !sameAssignment(getAssignment(managedUser), getUserAssignment(managedUser));

  // Only Super Admin can open the role editor for admin accounts.
  const openRoleEditor = (managedUser: ManagedUser) => {
    if (!isSuperAdmin || managedUser.accountType !== 'ADMIN') return;
    if (isProtectedAccount(managedUser)) return;

    const current = getAssignment(managedUser);

    setEditingUser(managedUser);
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

  const handleDraftRoleChange = (role: AssignableManagedUserRole) => {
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
    if (!isSuperAdmin || !editingUser || !draftAssignment) return;
    if (editingUser.accountType !== 'ADMIN') return;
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

  // Only admin applicants and admin accounts can receive admin roles.
  const saveUserAssignment = async (managedUser: ManagedUser) => {
    if (!isSuperAdmin || !accessToken) return;
    if (managedUser.accountType !== 'ADMIN') return;
    if (managedUser.role === 'USER' || isProtectedAccount(managedUser)) return;

    const assignment = getAssignment(managedUser);
    const validationError = validateAssignment(assignment);

    if (validationError) {
      setSuccess('');
      setError(validationError);
      return;
    }

    setBusyId(managedUser.id);
    setError('');
    setSuccess('');

    try {
      if (managedUser.status === 'PENDING') {
        await usersApi.approveUser(accessToken, managedUser.id, {
          role: assignment.role,
          languageIds: assignment.languageIds,
          categoryIds: assignment.categoryIds,
        });

        setSuccess('Admin registration approved successfully.');
      } else {
        await usersApi.updateUserRole(accessToken, managedUser.id, {
          role: assignment.role,
          languageIds: assignment.languageIds,
          categoryIds: assignment.categoryIds,
        });

        setSuccess('Admin role and assignments updated successfully.');
      }

      setAssignments((current) => {
        const next = { ...current };
        delete next[managedUser.id];
        return next;
      });

      refreshUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : managedUser.status === 'PENDING'
            ? 'Failed to approve admin registration.'
            : 'Failed to update admin role.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspend = async (managedUser: ManagedUser) => {
    if (!isSuperAdmin || !accessToken) return;
    if (isProtectedAccount(managedUser)) return;

    if (!window.confirm(`Suspend ${managedUser.fullName}'s account?`)) return;

    setBusyId(managedUser.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.suspendUser(accessToken, managedUser.id);
      setSuccess('User account suspended successfully.');
      refreshUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to suspend user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReactivate = async (managedUser: ManagedUser) => {
    if (!isSuperAdmin || !accessToken) return;
    if (isProtectedAccount(managedUser)) return;

    if (!window.confirm(`Reactivate ${managedUser.fullName}'s account?`)) {
      return;
    }

    setBusyId(managedUser.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.reactivateUser(accessToken, managedUser.id);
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

  const handleDelete = async (managedUser: ManagedUser) => {
    if (!isSuperAdmin || !accessToken) return;
    if (isProtectedAccount(managedUser)) return;

    const contactDetails = [managedUser.phoneNumber, managedUser.email]
      .filter(Boolean)
      .join(' · ');

    const confirmed = window.confirm(
      `Permanently delete ${managedUser.fullName}${contactDetails ? ` (${contactDetails})` : ''}? This cannot be undone. Accounts with hymn or review history may not be deletable.`,
    );

    if (!confirmed) return;

    setBusyId(managedUser.id);
    setError('');
    setSuccess('');

    try {
      await usersApi.deleteUser(accessToken, managedUser.id);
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

  const canGoPrevious = pagination?.hasPreviousPage ?? currentFilters.page > 1;
  const canGoNext = pagination?.hasNextPage ?? false;
  const hasMultiplePages = (pagination?.totalPages ?? 0) > 1;

  return (
    <section className="user-management-page">
      <div className="user-management-header">
        <div>
          <h1>User Management</h1>
          <p>Manage administrator accounts separately from mobile app users.</p>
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

      <div
        className="user-account-tabs"
        role="tablist"
        aria-label="Account type"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ADMIN'}
          className={`user-account-tab ${activeTab === 'ADMIN' ? 'active' : ''}`}
          onClick={() => setActiveTab('ADMIN')}
        >
          Admin Accounts
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'MOBILE'}
          className={`user-account-tab ${activeTab === 'MOBILE' ? 'active' : ''}`}
          onClick={() => setActiveTab('MOBILE')}
        >
          Mobile App Users
        </button>
      </div>

      <div className="user-management-filters">
        <input
          type="search"
          value={currentFilters.search}
          onChange={(event) =>
            updateCurrentFilters({ search: event.target.value, page: 1 })
          }
          placeholder={
            activeTab === 'ADMIN'
              ? 'Search admin name or email...'
              : 'Search user name, phone, or email...'
          }
          aria-label="Search users"
        />

        {activeTab === 'ADMIN' && (
          <select
            value={adminRoleFilter}
            onChange={(event) => {
              setAdminRoleFilter(event.target.value);
              setAdminFilters((current) => ({ ...current, page: 1 }));
            }}
            aria-label="Filter by admin role"
          >
            <option value="ALL">All Admin Roles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="ADMIN">Admin</option>
            <option value="LANGUAGE_ADMIN">Language Admin</option>
            <option value="MINOR_ADMIN">Minor Admin</option>
            <option value="ORDINARY_USER">Ordinary User</option>
          </select>
        )}

        <select
          value={currentFilters.status}
          onChange={(event) =>
            updateCurrentFilters({ status: event.target.value, page: 1 })
          }
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {loading || (activeTab === 'ADMIN' && referenceDataLoading) ? (
        <div className="user-management-loading">
          Loading{' '}
          {activeTab === 'ADMIN' ? 'admin accounts' : 'mobile app users'}...
        </div>
      ) : users.length === 0 ? (
        <div className="user-empty-state">
          <h2>
            {activeTab === 'ADMIN'
              ? 'No admin accounts found'
              : 'No mobile app users found'}
          </h2>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        <>
          <div className="user-table-container">
            <table className="user-management-table">
              <thead>
                {activeTab === 'ADMIN' ? (
                  <tr>
                    <th>Admin Account</th>
                    <th>Status</th>
                    <th>Role</th>
                    <th>Approve</th>
                    <th>Suspend / Reactivate</th>
                    <th>Delete</th>
                  </tr>
                ) : (
                  <tr>
                    <th>Mobile App User</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Role</th>
                    <th>Suspend / Reactivate</th>
                    <th>Delete</th>
                  </tr>
                )}
              </thead>

              <tbody>
                {users.map((managedUser) => {
                  const isBusy = busyId === managedUser.id;
                  const isProtected = isProtectedAccount(managedUser);
                  const isOriginalProtected =
                    isOriginalProtectedAccount(managedUser);

                  const canManage = isSuperAdmin && !isProtected;

                  const canSuspend =
                    canManage && managedUser.status === 'ACTIVE';

                  const canReactivate =
                    canManage &&
                    (managedUser.status === 'SUSPENDED' ||
                      managedUser.status === 'INACTIVE');

                  const canDelete = canManage;

                  if (activeTab === 'MOBILE') {
                    return (
                      <tr key={managedUser.id}>
                        <td className="user-identity-cell">
                          <strong>{managedUser.fullName}</strong>
                          <small>
                            Registered:{' '}
                            {new Date(
                              managedUser.createdAt,
                            ).toLocaleDateString()}
                          </small>
                        </td>

                        <td>{managedUser.phoneNumber || '—'}</td>
                        <td>{managedUser.email || '—'}</td>

                        <td>
                          <span
                            className={`status-badge status-${managedUser.status.toLowerCase()}`}
                          >
                            {statusLabels[managedUser.status]}
                          </span>
                        </td>

                        <td>
                          <span>{roleLabels.USER}</span>
                        </td>

                        <td className="user-action-cell">
                          {canSuspend ? (
                            <button
                              type="button"
                              className="user-secondary-action"
                              disabled={isBusy}
                              onClick={() => void handleSuspend(managedUser)}
                            >
                              {isBusy ? 'Please wait...' : 'Suspend'}
                            </button>
                          ) : canReactivate ? (
                            <button
                              type="button"
                              className="user-secondary-action"
                              disabled={isBusy}
                              onClick={() => void handleReactivate(managedUser)}
                            >
                              {isBusy ? 'Please wait...' : 'Reactivate'}
                            </button>
                          ) : (
                            <span className="user-action-placeholder">
                              {isProtected
                                ? 'Protected'
                                : isSuperAdmin
                                  ? '—'
                                  : 'View only'}
                            </span>
                          )}
                        </td>

                        <td className="user-action-cell">
                          {canDelete ? (
                            <button
                              type="button"
                              className="user-delete-action"
                              disabled={isBusy}
                              onClick={() => void handleDelete(managedUser)}
                            >
                              {isBusy ? 'Deleting...' : 'Delete'}
                            </button>
                          ) : (
                            <span className="user-action-placeholder">
                              {isProtected ? 'Protected' : 'View only'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  const changed = isAssignmentChanged(managedUser);

                  return (
                    <tr key={managedUser.id}>
                      <td className="user-identity-cell">
                        <strong>{managedUser.fullName}</strong>
                        <span>{managedUser.email || '—'}</span>
                        <small>
                          Registered:{' '}
                          {new Date(managedUser.createdAt).toLocaleDateString()}
                        </small>
                      </td>

                      <td>
                        <span
                          className={`status-badge status-${managedUser.status.toLowerCase()}`}
                        >
                          {statusLabels[managedUser.status]}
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
                        <span>{roleLabels[managedUser.role]}</span>

                        {isProtected ? (
                          <small className="user-protected-label">
                            Role locked
                          </small>
                        ) : isSuperAdmin ? (
                          <>
                            <button
                              type="button"
                              className="user-change-role-button"
                              onClick={() => openRoleEditor(managedUser)}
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
                                  onClick={() =>
                                    void saveUserAssignment(managedUser)
                                  }
                                >
                                  {isBusy ? 'Saving...' : 'Save role'}
                                </button>
                              </>
                            )}
                          </>
                        ) : (
                          <small className="user-protected-label">
                            View only
                          </small>
                        )}
                      </td>

                      <td className="user-action-cell">
                        {isProtected ? (
                          <span className="user-action-placeholder">
                            Protected
                          </span>
                        ) : managedUser.status === 'PENDING' ? (
                          isSuperAdmin ? (
                            <button
                              type="button"
                              className="user-primary-action"
                              disabled={isBusy}
                              onClick={() =>
                                void saveUserAssignment(managedUser)
                              }
                            >
                              {isBusy ? 'Approving...' : 'Approve'}
                            </button>
                          ) : (
                            <span className="user-action-placeholder">
                              Pending review
                            </span>
                          )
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
                            onClick={() => void handleSuspend(managedUser)}
                          >
                            {isBusy ? 'Please wait...' : 'Suspend'}
                          </button>
                        ) : canReactivate ? (
                          <button
                            type="button"
                            className="user-secondary-action"
                            disabled={isBusy}
                            onClick={() => void handleReactivate(managedUser)}
                          >
                            {isBusy ? 'Please wait...' : 'Reactivate'}
                          </button>
                        ) : (
                          <span className="user-action-placeholder">
                            {isProtected
                              ? 'Protected'
                              : isSuperAdmin
                                ? '—'
                                : 'View only'}
                          </span>
                        )}
                      </td>

                      <td className="user-action-cell">
                        {canDelete ? (
                          <button
                            type="button"
                            className="user-delete-action"
                            disabled={isBusy}
                            onClick={() => void handleDelete(managedUser)}
                          >
                            {isBusy ? 'Deleting...' : 'Delete'}
                          </button>
                        ) : (
                          <span className="user-action-placeholder">
                            {isProtected ? 'Protected' : 'View only'}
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
                ? `${pagination.totalItems} ${
                    activeTab === 'ADMIN'
                      ? 'admin accounts'
                      : 'mobile app users'
                  }`
                : 'Users'}
            </span>

            {hasMultiplePages && (
              <div>
                {canGoPrevious && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      updateCurrentFilters({
                        page: Math.max(1, currentFilters.page - 1),
                      })
                    }
                  >
                    Previous
                  </button>
                )}

                <span>
                  Page {pagination?.page ?? currentFilters.page} of{' '}
                  {pagination?.totalPages ?? 1}
                </span>

                {canGoNext && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      updateCurrentFilters({
                        page: currentFilters.page + 1,
                      })
                    }
                  >
                    Next
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {editingUser && draftAssignment && isSuperAdmin && (
        <div
          className="user-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRoleEditor();
            }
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
                <h2 id="user-role-modal-title">Manage admin role</h2>
                <p>
                  {editingUser.fullName} · {editingUser.email || 'No email'}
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
                  handleDraftRoleChange(
                    event.target.value as AssignableManagedUserRole,
                  )
                }
              >
                <option value="ADMIN">Admin</option>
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

              {draftAssignment.role === 'ORDINARY_USER' && (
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
