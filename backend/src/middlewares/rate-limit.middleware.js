import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { authCookieName, verifyAccessToken } from '../utils/jwt.js';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

const toPositiveInt = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

// Signed-in users each get their own allowance, because a whole campus can share
// one IP address. The token signature is verified, so a made-up cookie cannot be
// used to get a fresh allowance; everyone else is counted by IP.
const userOrIpKey = (req) => {
  const token = req.cookies?.[authCookieName];
  if (token) {
    try {
      return `user:${verifyAccessToken(token).sub}`;
    } catch {
      // Expired or invalid token: fall through to the IP address.
    }
  }
  return `ip:${ipKeyGenerator(req.ip)}`;
};

export const globalRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: toPositiveInt(process.env.RATE_LIMIT_MAX, 300),
  keyGenerator: userOrIpKey,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    statusCode: 429,
    message: 'Too many requests. Please wait a few minutes and try again.'
  }
});

export const authRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: toPositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    statusCode: 429,
    message: 'Too many authentication attempts. Please try again later.'
  }
});
