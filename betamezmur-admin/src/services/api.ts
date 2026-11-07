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
