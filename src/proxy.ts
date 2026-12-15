import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, getSafeRedirectPath, verifySessionToken } from '@/lib/session';

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const hasValidSession = verifySessionToken(rawToken) !== null;

  const isLoginPage = pathname === '/login';
  const isProfilePage = pathname.startsWith('/profile');
  const isPublicAsset =
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico';

  if (isPublicAsset) {
    return NextResponse.next();
  }

  // 1. If user is NOT authenticated and trying to access protected personal curator profile
  if (!hasValidSession && isProfilePage) {
    const targetUrl = getSafeRedirectPath(pathname + search, '/profile');
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectTo', targetUrl);
    return NextResponse.redirect(loginUrl);
  }

  // 2. If user IS authenticated and visits /login, redirect safely to target or home
  if (hasValidSession && isLoginPage) {
    const safeRedirect = getSafeRedirectPath(request.nextUrl.searchParams.get('redirectTo'), '/');
    return NextResponse.redirect(new URL(safeRedirect, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
