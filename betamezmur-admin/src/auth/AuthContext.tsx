import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { authApi, type AuthUser } from '../services/api';

type AuthContextType = {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TAB_SESSION_KEY = 'betamezmur_admin_tab_session';
const SESSION_EXPIRED_EVENT = 'betamezmur:session-expired';

const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;
const TOKEN_REFRESH_BUFFER_MS = 2 * 60 * 1000;

function getExpirationTime(expiresIn: number | string): number | null {
  if (typeof expiresIn === 'number') {
    return Number.isFinite(expiresIn) && expiresIn > 0
      ? Date.now() + expiresIn * 1000
      : null;
  }

  const match = expiresIn.trim().match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)$/i);

  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const duration = amount * multipliers[unit];

  return Number.isFinite(duration) && duration > 0
    ? Date.now() + duration
    : null;
}

function hasTabSession(): boolean {
  try {
    return sessionStorage.getItem(TAB_SESSION_KEY) === 'active';
  } catch {
    return false;
  }
}

function clearTabSession(): void {
  try {
    sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // React authentication state will still be cleared.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const restorationStarted = useRef(false);
  const logoutInProgress = useRef(false);
  const refreshInProgress = useRef(false);

  const lastActivityAt = useRef(Date.now());
  const inactivityTimeout = useRef<number | null>(null);

  const logout = useCallback(async () => {
    if (logoutInProgress.current) return;

    logoutInProgress.current = true;
    clearTabSession();

    if (inactivityTimeout.current !== null) {
      window.clearTimeout(inactivityTimeout.current);
      inactivityTimeout.current = null;
    }

    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setAccessToken(null);
      setExpiresAt(null);
      logoutInProgress.current = false;
    }
  }, []);

  // Restore the existing browser-tab session.
  useEffect(() => {
    if (restorationStarted.current) return;

    restorationStarted.current = true;

    async function restoreSession() {
      if (!hasTabSession()) {
        setUser(null);
        setAccessToken(null);
        setExpiresAt(null);
        setIsLoading(false);
        return;
      }

      try {
        const authData = await authApi.refresh();
        const expiration = getExpirationTime(authData.expiresIn);

        if (expiration === null) {
          throw new Error('Invalid access-token expiration.');
        }

        lastActivityAt.current = Date.now();

        setUser(authData.user);
        setAccessToken(authData.accessToken);
        setExpiresAt(expiration);
      } catch {
        clearTabSession();
        setUser(null);
        setAccessToken(null);
        setExpiresAt(null);
      } finally {
        setIsLoading(false);
      }
    }

    void restoreSession();
  }, []);

  // Handle unauthorized protected API requests.
  useEffect(() => {
    const handleSessionExpired = () => {
      void logout().catch(() => undefined);
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, [logout]);

  // Automatically log out after 10 minutes without activity.
  useEffect(() => {
    if (!accessToken) return;

    const scheduleInactivityLogout = () => {
      if (inactivityTimeout.current !== null) {
        window.clearTimeout(inactivityTimeout.current);
      }

      const elapsed = Date.now() - lastActivityAt.current;
      const remaining = INACTIVITY_LIMIT_MS - elapsed;

      if (remaining <= 0) {
        void logout().catch(() => undefined);
        return;
      }

      inactivityTimeout.current = window.setTimeout(() => {
        void logout().catch(() => undefined);
      }, remaining);
    };

    const handleActivity = () => {
      if (logoutInProgress.current) return;

      const now = Date.now();

      // Limit unnecessary timer resets from frequent mouse movement.
      if (now - lastActivityAt.current < 1000) return;

      lastActivityAt.current = now;
      scheduleInactivityLogout();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleInactivityLogout();
      }
    };

    scheduleInactivityLogout();

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('pointerdown', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity, { passive: true });
    window.addEventListener('touchstart', handleActivity, { passive: true });
    window.addEventListener('wheel', handleActivity, { passive: true });
    window.addEventListener('focus', scheduleInactivityLogout);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (inactivityTimeout.current !== null) {
        window.clearTimeout(inactivityTimeout.current);
        inactivityTimeout.current = null;
      }

      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('wheel', handleActivity);
      window.removeEventListener('focus', scheduleInactivityLogout);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [accessToken, logout]);

  // Renew the access token before expiration if the admin is still active.
  useEffect(() => {
    if (!accessToken || expiresAt === null) return;

    const delay = Math.max(0, expiresAt - Date.now() - TOKEN_REFRESH_BUFFER_MS);

    const timeoutId = window.setTimeout(async () => {
      if (logoutInProgress.current) return;

      const inactiveTime = Date.now() - lastActivityAt.current;

      if (inactiveTime >= INACTIVITY_LIMIT_MS) {
        void logout().catch(() => undefined);
        return;
      }

      // Prevent overlapping refresh-token rotation requests.
      if (refreshInProgress.current) return;

      refreshInProgress.current = true;

      try {
        const authData = await authApi.refresh();
        const expiration = getExpirationTime(authData.expiresIn);

        if (logoutInProgress.current) return;

        if (expiration === null) {
          throw new Error('Invalid access-token expiration.');
        }

        setUser(authData.user);
        setAccessToken(authData.accessToken);
        setExpiresAt(expiration);
      } catch {
        if (!logoutInProgress.current) {
          void logout().catch(() => undefined);
        }
      } finally {
        refreshInProgress.current = false;
      }
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [accessToken, expiresAt, logout]);

  const login = useCallback(async (email: string, password: string) => {
    const authData = await authApi.login(email, password);
    const expiration = getExpirationTime(authData.expiresIn);

    if (expiration === null) {
      await authApi.logout().catch(() => undefined);
      throw new Error('The server returned an invalid token expiration.');
    }

    try {
      sessionStorage.setItem(TAB_SESSION_KEY, 'active');
    } catch {
      await authApi.logout().catch(() => undefined);

      throw new Error(
        'Unable to establish a secure browser-tab session. Please enable browser storage and try again.',
      );
    }

    logoutInProgress.current = false;
    lastActivityAt.current = Date.now();

    setUser(authData.user);
    setAccessToken(authData.accessToken);
    setExpiresAt(expiration);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        isAuthenticated: Boolean(user && accessToken),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
