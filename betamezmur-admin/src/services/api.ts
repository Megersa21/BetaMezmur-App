const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');

if (!API_BASE_URL) {
  throw new Error('VITE_API_BASE_URL is not configured.');
}

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: 'SUPER_ADMIN' | 'LANGUAGE_ADMIN' | 'MINOR_ADMIN';
  status: 'ACTIVE';
};

export type AuthData = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
};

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
};

export type AdminHymnFilters = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminHymnStatus;
  languageId?: string;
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

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      'Unable to connect to the server. Check your internet connection and try again.',
    );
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

  if (!result || typeof result !== 'object' || !('success' in result)) {
    throw new Error('The server returned an unexpected response.');
  }

  const apiResult = result as {
    success: boolean;
    message?: string;
    data?: unknown;
  };

  if (!response.ok || !apiResult.success) {
    throw new Error(
      apiResult.message || `Request failed with status ${response.status}.`,
    );
  }

  return result as T;
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthData> {
    const response = await request<ApiResponse<AuthData>>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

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
};

export type ManagedUserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export type ManagedUserRole =
  | 'SUPER_ADMIN'
  | 'LANGUAGE_ADMIN'
  | 'MINOR_ADMIN'
  | 'ORDINARY_USER';

export type ManagedUser = {
  id: string;
  fullName: string;
  email: string;
  role: ManagedUserRole;
  status: ManagedUserStatus;
  createdAt: string;
  updatedAt: string;
  languages: {
    id: string;
    name: string;
    code: string;
  }[];
};

export type UserFilters = {
  page?: number;
  limit?: number;
  q?: string;
  role?: ManagedUserRole;
  status?: ManagedUserStatus;
};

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
};
