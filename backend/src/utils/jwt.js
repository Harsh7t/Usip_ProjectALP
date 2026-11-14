import jwt from 'jsonwebtoken';
import { ApiError } from './api-error.js';

const { JWT_SECRET, JWT_EXPIRES_IN = '24h', AUTH_COOKIE_NAME = 'access_token' } = process.env;

if (!JWT_SECRET) {
  console.warn('[auth] JWT_SECRET is not set. Set it in your env file before going to production.');
}

export const signAccessToken = (payload, options = {}) => {
  if (!JWT_SECRET) {
    throw new ApiError(500, 'JWT secret misconfigured');
  }

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    algorithm: 'HS256',
    ...options
  });
};

export const verifyAccessToken = (token) => {
  if (!JWT_SECRET) {
    throw new ApiError(500, 'JWT secret misconfigured');
  }

  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (error) {
    throw new ApiError(401, 'Invalid or expired session');
  }
};

export const authCookieName = AUTH_COOKIE_NAME;

// Secure cookies (and the __Host- prefix) only work over HTTPS. Production is
// expected to be HTTPS; a deployment whose every ORIGIN is plain http:// (the
// local docker-compose stack) gets Lax, non-Secure cookies instead of browsers
// silently dropping the session and CSRF cookies.
export const useSecureCookies = (env = process.env) => {
  const origins = String(env.ORIGIN ?? '').split(',').map((value) => value.trim()).filter(Boolean);
  const plainHttpOnly = origins.length > 0 && origins.every((origin) => origin.startsWith('http://'));
  return (env.NODE_ENV === 'production' || Boolean(env.RENDER)) && !plainHttpOnly;
};
export const secureCookies = useSecureCookies();
