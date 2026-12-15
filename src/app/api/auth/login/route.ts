import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, createSessionToken, type SessionUser } from '@/lib/session';

const DEMO_EMAIL = 'yashrajdesai044@gmail.com';
const DEMO_ALT = 'yashraj';
const DEMO_PASS = 'museo2025';
const GUEST_MAX_AGE = 7 * 24 * 60 * 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email, password, rememberMe, isGuest } = (body && typeof body === 'object' ? body : {}) as {
      email?: unknown;
      password?: unknown;
      rememberMe?: unknown;
      isGuest?: unknown;
    };

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase().slice(0, 160) : '';
    const cleanPass = typeof password === 'string' ? password.trim().slice(0, 160) : '';

    // Guest Admission: instant visitor pass
    const isGuestRequest =
      isGuest === true ||
      cleanEmail === 'guest' ||
      cleanEmail === 'guest@museo.archive' ||
      cleanEmail === 'visitor';

    if (isGuestRequest) {
      const guestProfile: SessionUser = {
        id: 'usr_guest_' + crypto.randomBytes(6).toString('hex'),
        name: 'Visiting Explorer',
        username: 'visiting_explorer',
        email: 'guest@museo.archive',
        role: 'Visiting Explorer',
        avatar: '🧭',
      };

      const token = createSessionToken(guestProfile, GUEST_MAX_AGE);
      const response = NextResponse.json({
        success: true,
        user: guestProfile,
      });

      response.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: GUEST_MAX_AGE,
      });

      return response;
    }

    // Require email or username
    if (!cleanEmail) {
      return NextResponse.json(
        { success: false, error: 'Please enter your email or patron identifier' },
        { status: 400 }
      );
    }

    // Require non-empty password
    if (!cleanPass) {
      return NextResponse.json(
        { success: false, error: 'Please enter your password' },
        { status: 400 }
      );
    }

    // Chief Specimen Curator credentials
    const isDemoCurator =
      (cleanEmail === DEMO_EMAIL || cleanEmail === DEMO_ALT || cleanEmail === 'curator@museo.archive') &&
      cleanPass === DEMO_PASS;

    let userProfile: SessionUser;

    if (isDemoCurator) {
      userProfile = {
        id: 'usr_museo_01',
        name: 'Yashraj Desai',
        username: 'yashraj_curator',
        email: DEMO_EMAIL,
        role: 'Chief Specimen Curator',
        avatar: '🏛️',
      };
    } else {
      // General Patron: allow any visitor with valid format to sign in seamlessly
      const displayName = cleanEmail.includes('@')
        ? cleanEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (c: string) => c.toUpperCase())
        : cleanEmail.replace(/\b\w/g, (c: string) => c.toUpperCase());

      userProfile = {
        id: 'usr_patron_' + crypto.randomBytes(6).toString('hex'),
        name: displayName.slice(0, 80) || 'Distinguished Patron',
        username: cleanEmail.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 40),
        email: cleanEmail.includes('@') ? cleanEmail : `${cleanEmail}@museo.archive`,
        role: 'Verified Museum Patron',
        avatar: '🎟️',
      };
    }

    const maxAge = rememberMe === true ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
    const token = createSessionToken(userProfile, maxAge);

    const response = NextResponse.json({
      success: true,
      user: userProfile,
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Authentication service temporarily busy. Please retry.' },
      { status: 500 }
    );
  }
}
