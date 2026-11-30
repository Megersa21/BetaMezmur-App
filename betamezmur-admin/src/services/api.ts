const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');

if (!API_BASE_URL) {
  throw new Error('VITE_API_BASE_URL is not configured.');
}

// ======================================================
// COMMON API TYPES
// ======================================================

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  status: 'ACTIVE';
  languages: {
    id: string;
    name: string;
    code: string;
  }[];
};

export type AuthData = {
  accessToken: string;
  tokenType: string;
  expiresIn: number | string;
  user: AuthUser;
};

export type AdminRegistrationData = {
  id: string;
  fullName: string;
  email: string;
  status: 'PENDING';
};

export type PaginatedResponse<T> = {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

// ======================================================
// LANGUAGE TYPES
// ======================================================

export type Language = {
  id: string;
  name: string;
  nativeName: string;
  code: string;
  isActive: boolean;
};

// ======================================================
// CATEGORY TYPES
// ======================================================

export type AdminCategoryTranslation = {
  id: string;
  languageId: string;
  name: string;
  description: string | null;
};

export type AdminCategory = {
  id: string;
  slug: string;
  isActive: boolean;
  translations: AdminCategoryTranslation[];
};

export type CategoryInput = {
  slug: string;
  translations: {
    languageId: string;
    name: string;
    description?: string;
  }[];
};

export type CategoryUpdateInput = {
  slug?: string;
  isActive?: boolean;
};

export type CategoryTranslationInput = {
  name: string;
  description?: string;
};

export type CategoryTranslationUpdateInput = {
  name?: string;
  description?: string | null;
};

export type CategoryFilters = {
  page?: number;
  limit?: number;
};

// ======================================================
// HYMN TYPES
// ======================================================

export type AdminHymnStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type AdminHymn = {
  hymnId: string;
  translationId: string;
  languageId: string;
  languageName: string;
  revisionId: string;
  revisionNumber: number;
  title: string;
  lyrics: string;
  status: AdminHymnStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedRevisionId: string | null;
  isPublished: boolean;
  categories: AdminHymnCategory[];
};

export type HymnContribution = {
  userId: string;
  fullName: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  hymnCount: number;
};
export type AdminHymnCategory = {
  id: string;
  slug: string;
  name: string;
};
export type AdminHymnFilters = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminHymnStatus;
  languageId?: string;
  categoryId?: string;
};

// ======================================================
// COMMON REQUEST HELPER
// ======================================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  const headers = new Headers(options.headers);
  const hasAccessToken = headers.has('Authorization');

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  headers.forEach((value, key) => {
    requestHeaders[key] = value;
  });

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers: requestHeaders,
    });
  } catch {
    throw new Error(
      'Unable to connect to the server. Check your internet connection and try again.',
    );
  }

  if (response.status === 401 && hasAccessToken) {
    window.dispatchEvent(new Event('betamezmur:session-expired'));
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? 'The server returned an invalid response.'
        : `Server request failed with status ${response.status}.`,
    );
  }

  if (!result || typeof result !== 'object') {
    throw new Error('The server returned an unexpected response.');
  }

  const apiResult = result as {
    success?: boolean;
    message?: string;
    data?: unknown;
  };

  if (!response.ok || apiResult.success === false) {
    throw new Error(
      apiResult.message || `Request failed with status ${response.status}.`,
    );
  }

  return result as T;
}

// ======================================================
// AUTH API
// ======================================================

export const authApi = {
  async login(email: string, password: string): Promise<AuthData> {
    const response = await request<ApiResponse<AuthData>>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    return response.data;
  },

  async adminRegister(
    fullName: string,
    email: string,
    password: string,
  ): Promise<AdminRegistrationData> {
    const response = await request<ApiResponse<AdminRegistrationData>>(
      '/auth/admin/register',
      {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      },
    );

    return response.data;
  },

  async forgotPassword(email: string): Promise<void> {
    await request<ApiResponse<unknown>>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await request<ApiResponse<unknown>>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  },

  async refresh(): Promise<AuthData> {
    const response = await request<ApiResponse<AuthData>>('/auth/refresh', {
      method: 'POST',
    });

    return response.data;
  },

  async logout(): Promise<void> {
    await request<ApiResponse<unknown>>('/auth/logout', {
      method: 'POST',
    });
  },

  async getMe(accessToken: string): Promise<AuthUser> {
    const response = await request<ApiResponse<{ user: AuthUser }>>(
      '/auth/me',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.data.user;
  },
};

// ======================================================
// LANGUAGES API
// ======================================================

export const languagesApi = {
  async listLanguages(): Promise<Language[]> {
    const response = await request<
      ApiResponse<Language[]> & {
        pagination: PaginatedResponse<Language>['pagination'];
      }
    >('/languages', {
      method: 'GET',
    });

    return response.data;
  },

  async listAllLanguages(
    accessToken: string,
    filters: {
      page?: number;
      limit?: number;
    } = {},
  ): Promise<PaginatedResponse<Language>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    const query = params.toString();

    const response = await request<
      ApiResponse<Language[]> & {
        pagination: PaginatedResponse<Language>['pagination'];
      }
    >(`/languages/admin${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async createLanguage(
    accessToken: string,
    input: {
      name: string;
      nativeName: string;
      code: string;
    },
  ): Promise<Language> {
    const response = await request<ApiResponse<Language>>('/languages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async updateLanguage(
    accessToken: string,
    languageId: string,
    input: {
      name?: string;
      nativeName?: string;
      code?: string;
    },
  ): Promise<Language> {
    const response = await request<ApiResponse<Language>>(
      `/languages/${encodeURIComponent(languageId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );

    return response.data;
  },

  async updateLanguageStatus(
    accessToken: string,
    languageId: string,
    isActive: boolean,
  ): Promise<Language> {
    const response = await request<ApiResponse<Language>>(
      `/languages/${encodeURIComponent(languageId)}/status`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ isActive }),
      },
    );

    return response.data;
  },
};

// ======================================================
// CATEGORIES API
// ======================================================

export const categoriesApi = {
  async listCategories(): Promise<AdminCategory[]> {
    const response = await request<ApiResponse<AdminCategory[]>>(
      '/categories',
      {
        method: 'GET',
      },
    );

    return response.data;
  },

  async listAdminCategories(
    accessToken: string,
    filters: CategoryFilters = {},
  ): Promise<PaginatedResponse<AdminCategory>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    const query = params.toString();

    const response = await request<
      ApiResponse<AdminCategory[]> & {
        pagination: PaginatedResponse<AdminCategory>['pagination'];
      }
    >(`/categories/admin/all${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async listAssignedCategories(
    accessToken: string,
    filters: CategoryFilters = {},
  ): Promise<PaginatedResponse<AdminCategory>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    const query = params.toString();

    const response = await request<
      ApiResponse<AdminCategory[]> & {
        pagination: PaginatedResponse<AdminCategory>['pagination'];
      }
    >(`/categories/admin/assigned${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async createCategory(
    accessToken: string,
    input: CategoryInput,
  ): Promise<AdminCategory> {
    const response = await request<ApiResponse<AdminCategory>>('/categories', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async updateCategory(
    accessToken: string,
    categoryId: string,
    input: CategoryUpdateInput,
  ): Promise<AdminCategory> {
    const response = await request<ApiResponse<AdminCategory>>(
      `/categories/${encodeURIComponent(categoryId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );

    return response.data;
  },

  async deleteCategory(accessToken: string, categoryId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/categories/${encodeURIComponent(categoryId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },

  async createCategoryTranslation(
    accessToken: string,
    categoryId: string,
    languageId: string,
    input: CategoryTranslationInput,
  ): Promise<AdminCategory> {
    const response = await request<ApiResponse<AdminCategory>>(
      `/categories/${encodeURIComponent(categoryId)}/languages/${encodeURIComponent(languageId)}/translations`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );

    return response.data;
  },

  async updateCategoryTranslation(
    accessToken: string,
    categoryId: string,
    languageId: string,
    input: CategoryTranslationUpdateInput,
  ): Promise<AdminCategory> {
    const response = await request<ApiResponse<AdminCategory>>(
      `/categories/${encodeURIComponent(categoryId)}/languages/${encodeURIComponent(languageId)}/translations`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );

    return response.data;
  },
};

// ======================================================
// HYMNS API
// ======================================================

export const hymnsApi = {
  async listAdminHymns(
    accessToken: string,
    filters: AdminHymnFilters = {},
  ): Promise<PaginatedResponse<AdminHymn>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    if (filters.q) {
      params.set('q', filters.q);
    }

    if (filters.status) {
      params.set('status', filters.status);
    }

    if (filters.languageId) {
      params.set('languageId', filters.languageId);
    }
    if (filters.categoryId) {
      params.set('categoryId', filters.categoryId);
    }

    const query = params.toString();
    const endpoint = `/hymns/admin${query ? `?${query}` : ''}`;

    const response = await request<
      ApiResponse<AdminHymn[]> & {
        pagination: PaginatedResponse<AdminHymn>['pagination'];
      }
    >(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },
  async getContributions(accessToken: string): Promise<HymnContribution[]> {
    const response = await request<ApiResponse<HymnContribution[]>>(
      '/hymns/admin/contributions',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.data;
  },
  async approveRevision(
    accessToken: string,
    translationId: string,
    revisionId: string,
    reviewNotes?: string,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/translations/${encodeURIComponent(translationId)}/revisions/${encodeURIComponent(revisionId)}/approve`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ reviewNotes }),
      },
    );
  },

  async rejectRevision(
    accessToken: string,
    translationId: string,
    revisionId: string,
    reviewNotes?: string,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/translations/${encodeURIComponent(translationId)}/revisions/${encodeURIComponent(revisionId)}/reject`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ reviewNotes }),
      },
    );
  },

  async createHymn(
    accessToken: string,
    languageId: string,
    input: { title: string; lyrics: string },
  ): Promise<{
    hymnId: string;
    translationId: string;
    revisionId: string;
    revisionNumber: number;
    status: 'DRAFT';
  }> {
    const response = await request<
      ApiResponse<{
        hymnId: string;
        translationId: string;
        revisionId: string;
        revisionNumber: number;
        status: 'DRAFT';
      }>
    >(`/hymns/languages/${encodeURIComponent(languageId)}/hymns`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async createRevision(
    accessToken: string,
    translationId: string,
    input: { title: string; lyrics: string },
  ): Promise<{
    translationId: string;
    revisionId: string;
    revisionNumber: number;
    status: 'DRAFT';
  }> {
    const response = await request<
      ApiResponse<{
        translationId: string;
        revisionId: string;
        revisionNumber: number;
        status: 'DRAFT';
      }>
    >(`/hymns/translations/${encodeURIComponent(translationId)}/revisions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async submitRevision(
    accessToken: string,
    translationId: string,
    revisionId: string,
  ): Promise<{
    translationId: string;
    revisionId: string;
    status: 'PENDING';
  }> {
    const response = await request<
      ApiResponse<{
        translationId: string;
        revisionId: string;
        status: 'PENDING';
      }>
    >(
      `/hymns/translations/${encodeURIComponent(translationId)}/revisions/${encodeURIComponent(revisionId)}/submit`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.data;
  },

  async deleteHymn(
    accessToken: string,
    hymnId: string,
    deletionReason: string,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/${encodeURIComponent(hymnId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ deletionReason }),
      },
    );
  },

  async restoreHymn(accessToken: string, hymnId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/${encodeURIComponent(hymnId)}/restore`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },
  async permanentlyDeleteHymn(
    accessToken: string,
    hymnId: string,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/${encodeURIComponent(hymnId)}/permanent`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },

  async listArchivedHymns(
    accessToken: string,
    filters: AdminHymnFilters = {},
  ): Promise<PaginatedResponse<AdminHymn>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    if (filters.q) {
      params.set('q', filters.q);
    }

    if (filters.status) {
      params.set('status', filters.status);
    }

    if (filters.languageId) {
      params.set('languageId', filters.languageId);
    }

    params.set('archived', 'true');

    const query = params.toString();
    const endpoint = `/hymns/admin?${query}`;

    const response = await request<
      ApiResponse<AdminHymn[]> & {
        pagination: PaginatedResponse<AdminHymn>['pagination'];
      }
    >(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async assignCategories(
    accessToken: string,
    hymnId: string,
    categoryIds: string[],
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/hymns/${encodeURIComponent(hymnId)}/categories`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ categoryIds }),
      },
    );
  },

  async getHymnCategories(hymnId: string): Promise<AdminCategory[]> {
    const response = await request<ApiResponse<AdminCategory[]>>(
      `/hymns/${encodeURIComponent(hymnId)}/categories`,
      {
        method: 'GET',
      },
    );

    return response.data;
  },

  async getRevisionHistory(
    accessToken: string,
    translationId: string,
  ): Promise<any[]> {
    const response = await request<ApiResponse<any[]>>(
      `/hymns/translations/${encodeURIComponent(translationId)}/revisions`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.data;
  },
};

// ======================================================
// USER MANAGEMENT TYPES
// ======================================================

export type ManagedUserStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export type ManagedAccountType = 'ADMIN' | 'MOBILE';

export type ManagedUserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN'
  | 'ORDINARY_USER'
  | 'USER';

export type AssignableManagedUserRole =
  | 'ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN'
  | 'ORDINARY_USER';

export type ManagedUser = {
  id: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  accountType: ManagedAccountType;
  role: ManagedUserRole;
  status: ManagedUserStatus;
  createdAt: string;
  updatedAt: string;
  languages: {
    id: string;
    name: string;
    code: string;
  }[];
  categories: {
    id: string;
    name: string;
  }[];
};

export type UserFilters = {
  page?: number;
  limit?: number;
  q?: string;
  accountType?: ManagedAccountType;
  role?: ManagedUserRole;
  status?: ManagedUserStatus;
};

export type ApproveUserInput = {
  role: AssignableManagedUserRole;
  languageIds: string[];
  categoryIds: string[];
};

export type UpdateUserRoleInput = {
  role: AssignableManagedUserRole;
  languageIds: string[];
  categoryIds: string[];
};

// ======================================================
// AUDIT LOG TYPES
// ======================================================

export type AuditAction =
  | 'USER_APPROVED'
  | 'USER_ROLE_CHANGED'
  | 'USER_SUSPENDED'
  | 'USER_REACTIVATED'
  | 'USER_DELETED';

export type AuditLog = {
  id: string;
  actorUserId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: AuditAction;
  targetUserId: string | null;
  targetName: string;
  targetEmail: string;
  details: Record<string, unknown>;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

export type AuditLogFilters = {
  page?: number;
  limit?: number;
  action?: AuditAction;
  search?: string;
  from?: string;
  to?: string;
};
export type AuditLogListResponse = {
  data: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

// ======================================================
// USER MANAGEMENT API
// ======================================================

export const usersApi = {
  async listUsers(
    accessToken: string,
    filters: UserFilters = {},
  ): Promise<PaginatedResponse<ManagedUser>> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    if (filters.q) {
      params.set('q', filters.q);
    }

    if (filters.accountType) {
      params.set('accountType', filters.accountType);
    }

    if (filters.role) {
      params.set('role', filters.role);
    }

    if (filters.status) {
      params.set('status', filters.status);
    }

    const query = params.toString();

    const response = await request<
      ApiResponse<ManagedUser[]> & {
        pagination: PaginatedResponse<ManagedUser>['pagination'];
      }
    >(`/admin/users${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async approveUser(
    accessToken: string,
    userId: string,
    input: ApproveUserInput,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/admin/users/${encodeURIComponent(userId)}/approve`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );
  },

  async updateUserRole(
    accessToken: string,
    userId: string,
    input: UpdateUserRoleInput,
  ): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(input),
      },
    );
  },

  async suspendUser(accessToken: string, userId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/admin/users/${encodeURIComponent(userId)}/suspend`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },

  async reactivateUser(accessToken: string, userId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/admin/users/${encodeURIComponent(userId)}/reactivate`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },

  async deleteUser(accessToken: string, userId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/admin/users/${encodeURIComponent(userId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },
};

// ======================================================
// AUDIT LOGS API
// ======================================================

export const auditLogsApi = {
  async listAuditLogs(
    accessToken: string,
    filters: AuditLogFilters = {},
  ): Promise<AuditLogListResponse> {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    if (filters.action) {
      params.set('action', filters.action);
    }

    if (filters.search) {
      params.set('search', filters.search);
    }

    if (filters.from) {
      params.set('from', filters.from);
    }

    if (filters.to) {
      params.set('to', filters.to);
    }

    const query = params.toString();

    const response = await request<
      ApiResponse<AuditLog[]> & {
        pagination: AuditLogListResponse['pagination'];
      }
    >(`/admin/audit-logs${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },
};

// ======================================================
// NOTIFICATIONS API
// ======================================================

export type NotificationType =
  | 'REVISION_SUBMITTED'
  | 'REVISION_APPROVED'
  | 'REVISION_REJECTED'
  | 'HYMN_DELETED'
  | 'HYMN_RESTORED'
  | 'ADMIN_INVITATION'
  | 'SYSTEM';

export type AdminNotification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationFilters = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

export const notificationsApi = {
  async listNotifications(
    accessToken: string,
    filters: NotificationFilters = {},
  ): Promise<
    PaginatedResponse<AdminNotification> & {
      pagination: { unreadCount: number };
    }
  > {
    const params = new URLSearchParams();

    if (filters.page !== undefined) {
      params.set('page', String(filters.page));
    }

    if (filters.limit !== undefined) {
      params.set('limit', String(filters.limit));
    }

    if (filters.unreadOnly) {
      params.set('unreadOnly', 'true');
    }

    const query = params.toString();
    const endpoint = `/notifications${query ? `?${query}` : ''}`;

    const response = await request<
      ApiResponse<AdminNotification[]> & {
        pagination: PaginatedResponse<AdminNotification>['pagination'] & {
          unreadCount: number;
        };
      }
    >(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      data: response.data,
      pagination: response.pagination,
    };
  },

  async getUnreadCount(accessToken: string): Promise<number> {
    const response = await request<ApiResponse<{ unreadCount: number }>>(
      '/notifications/unread-count',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.data.unreadCount;
  },

  async markAsRead(accessToken: string, notificationId: string): Promise<void> {
    await request<ApiResponse<unknown>>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },

  async markAllAsRead(accessToken: string): Promise<void> {
    await request<ApiResponse<unknown>>('/notifications/read-all', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  },
};

// ======================================================
// USER & ADMIN SETTINGS API
// ======================================================

export type UserSettings = {
  userId: string;
  interfaceLanguage: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  theme: string;
  preferences: Record<string, unknown>;
  updatedAt: string;
};

export type UpdateUserSettingsInput = {
  interfaceLanguage?: string;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  theme?: string;
  preferences?: Record<string, unknown>;
};

export const settingsApi = {
  async getSettings(accessToken: string): Promise<UserSettings> {
    const response = await request<ApiResponse<UserSettings>>('/settings', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  },

  async updateSettings(
    accessToken: string,
    input: UpdateUserSettingsInput,
  ): Promise<UserSettings> {
    const response = await request<ApiResponse<UserSettings>>('/settings', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });

    return response.data;
  },
};
