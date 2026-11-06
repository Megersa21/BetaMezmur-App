const isProduction = process.env.NODE_ENV === 'production';

export const REFRESH_COOKIE_NAME = 'betamezmur_refresh';

export const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/api/auth',
  maxAge:
    Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 30) * 24 * 60 * 60 * 1000,
};

export const REFRESH_COOKIE_CLEAR_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/api/auth',
};
