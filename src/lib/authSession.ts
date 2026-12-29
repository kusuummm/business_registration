import crypto from 'crypto';
import { NextResponse } from 'next/server';

export type UserRole = 'admin' | 'partner' | 'customer';

export interface SessionUser {
  role: UserRole;
  email: string;
  name: string;
  mobile?: string;
  companyName?: string;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'cf_session';
export const ORDER_ACCESS_COOKIE_NAME = 'cf_order_access';

function getSigningSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  return crypto
    .createHash('sha256')
    .update(`${process.cwd()}::corporatefilings_hmac_secret_v1`)
    .digest('hex');
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Perform dummy comparison to keep timing uniform
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payloadObj: object): string {
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken<T extends { exp?: number }>(token: string | undefined | null): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  if (!timingSafeStringEqual(sig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
    if (decoded.exp && Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function parseCookieFromRequest(request: Request, cookieName: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === cookieName) {
      const val = pair.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

export function getSessionFromRequest(request: Request): SessionUser | null {
  const token = parseCookieFromRequest(request, SESSION_COOKIE_NAME);
  const parsed = verifySignedToken<SessionUser>(token);
  if (!parsed || !parsed.role || !parsed.email) return null;
  return parsed;
}

export function requireRole(
  request: Request,
  allowedRoles: UserRole[]
): { session: SessionUser; errorResponse: null } | { session: null; errorResponse: NextResponse } {
  const session = getSessionFromRequest(request);
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Forbidden: insufficient permissions for this resource.' },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}

export function setSessionCookie(
  response: NextResponse,
  user: Omit<SessionUser, 'exp'>,
  maxAgeSeconds = 60 * 60 * 24 * 7
): NextResponse {
  const token = signPayload({
    ...user,
    exp: Date.now() + maxAgeSeconds * 1000,
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}

interface OrderAccessPayload {
  orderIds: string[];
  exp: number;
}

export function addOrderAccessCookie(
  request: Request,
  response: NextResponse,
  orderId: string
): NextResponse {
  const existingToken = parseCookieFromRequest(request, ORDER_ACCESS_COOKIE_NAME);
  const existing = verifySignedToken<OrderAccessPayload>(existingToken);
  const orderIds = Array.from(new Set([...(existing?.orderIds || []), orderId])).slice(-20);
  const token = signPayload({
    orderIds,
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  });
  response.cookies.set(ORDER_ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return response;
}

export function hasOrderAccessCookie(request: Request, orderId: string): boolean {
  const token = parseCookieFromRequest(request, ORDER_ACCESS_COOKIE_NAME);
  const parsed = verifySignedToken<OrderAccessPayload>(token);
  if (!parsed || !Array.isArray(parsed.orderIds)) return false;
  return parsed.orderIds.includes(orderId);
}

export function sanitizeSettingsForClient<T extends { razorpayKeySecret?: string }>(settings: T): T {
  const secret = typeof settings.razorpayKeySecret === 'string' ? settings.razorpayKeySecret : '';
  const maskedSecret =
    secret.length > 4 ? `••••••••••••${secret.slice(-4)}` : '••••••••••••';
  return {
    ...settings,
    razorpayKeySecret: maskedSecret,
  };
}

export function maskPan(pan?: string): string {
  if (!pan || typeof pan !== 'string') return 'XXXXX****X';
  const clean = pan.trim().toUpperCase();
  if (clean.length < 6) return 'XXXXX****X';
  return `${clean.slice(0, 5)}****${clean.slice(-1)}`;
}

export function sanitizeOrderForResponse<T extends { directors?: Array<{ panNumber?: string; aadhaarNumber?: string }> }>(order: T): T {
  if (!order || typeof order !== 'object') return order;
  const directors = Array.isArray(order.directors)
    ? order.directors.map((d) => ({
        ...d,
        panNumber: typeof d.panNumber === 'string' && d.panNumber ? maskPan(d.panNumber) : d.panNumber,
        aadhaarNumber: d.aadhaarNumber
          ? `•••• •••• ${String(d.aadhaarNumber).slice(-4)}`
          : d.aadhaarNumber,
      }))
    : order.directors;

  return {
    ...order,
    directors,
  };
}
