import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
  type SessionUser,
} from '@/lib/session';

const PROFILE_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const currentUser = verifySessionToken(rawToken);

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { name, username, email, avatar } = (body && typeof body === 'object' ? body : {}) as {
      name?: unknown;
      username?: unknown;
      email?: unknown;
      avatar?: unknown;
    };

    const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase().slice(0, 160) : '';

    if (!cleanName || !cleanEmail) {
      return NextResponse.json(
        { success: false, error: 'Name and Email are required fields.' },
        { status: 400 }
      );
    }

    // Preserve authenticated id and role so patrons/guests cannot self-escalate
    const updatedUser: SessionUser = {
      id: currentUser.id,
      name: cleanName,
      username:
        typeof username === 'string' && username.trim()
          ? username.trim().slice(0, 40)
          : currentUser.username,
      email: cleanEmail,
      role: currentUser.role,
      avatar:
        typeof avatar === 'string' && avatar.trim()
          ? avatar.trim().slice(0, 16)
          : currentUser.avatar,
    };

    const refreshedToken = createSessionToken(updatedUser, PROFILE_COOKIE_MAX_AGE);
    const response = NextResponse.json({
      success: true,
      user: updatedUser,
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: refreshedToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: PROFILE_COOKIE_MAX_AGE,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Server error updating profile' },
      { status: 500 }
    );
  }
}
