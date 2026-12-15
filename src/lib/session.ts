import crypto from 'node:crypto';

export interface SessionUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: string;
  avatar: string;
}

export const SESSION_COOKIE_NAME = 'museo_session';

const EPHEMERAL_DEV_SECRET = crypto
  .createHash('sha256')
  .update(`museo-local-session:${process.cwd()}`)
  .digest('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || process.env.AUTH_SECRET || EPHEMERAL_DEV_SECRET;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

interface SessionPayload {
  user: SessionUser;
  exp: number; // Unix timestamp in seconds
}

export function createSessionToken(user: SessionUser, maxAgeSeconds: number): string {
  const payload: SessionPayload = {
    user,
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token || typeof token !== 'string') return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!payloadB64 || !signature) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadB64)) as SessionPayload;
    if (!parsed || typeof parsed !== 'object' || !parsed.user || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    const { id, name, email, role, avatar, username } = parsed.user;
    if (!id || !name || !email || !role) return null;
    return { id, name, email, role, avatar: avatar || '🎟️', ...(username ? { username } : {}) };
  } catch {
    return null;
  }
}

/**
 * Ensures redirect targets stay strictly same-origin relative paths,
 * blocking open redirects such as "https://evil.com", "//evil.com", or "/\\evil.com".
 */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return fallback;
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return fallback;
  }
}
