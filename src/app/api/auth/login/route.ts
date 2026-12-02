import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword, validateEmail, sanitizeInput } from '@/lib/auth-utils';
import { AUTHENTICATION_DISABLED_MESSAGE, AUTHENTICATION_ENABLED } from '@/lib/auth-status';
import { authRateLimiter, getClientIdentifier } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    if (!AUTHENTICATION_ENABLED) {
      return NextResponse.json({ error: AUTHENTICATION_DISABLED_MESSAGE }, { status: 503 });
    }

    const identifier = getClientIdentifier(request);
    const rateLimit = authRateLimiter.check(identifier);
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({ error: 'Too many requests', retryAfterMs: rateLimit.retryAfterMs }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    const sanitizedEmail = sanitizeInput(email);

    const emailValidation = validateEmail(sanitizedEmail);
    if (!emailValidation.valid) {
      return NextResponse.json({ error: emailValidation.error }, { status: 400 });
    }

    if (!password || password.length === 0) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    const user = await prisma.user.findUnique({
      where: { email: sanitizedEmail },
    });

    if (!user) {
      await prisma.auditLog.create({
        data: {
          userId: 'anonymous',
          action: 'login_failed',
          ipAddress: clientIp,
          userAgent,
          metadata: {
            reason: 'user_not_found',
            email: sanitizedEmail,
          },
        },
      });

      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);

    if (!isPasswordValid) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'login_failed',
          ipAddress: clientIp,
          userAgent,
          metadata: {
            reason: 'invalid_password',
            email: user.email,
          },
        },
      });

      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'login',
        ipAddress: clientIp,
        userAgent,
        metadata: {
          email: user.email,
          role: user.role,
        },
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        updatedAt: new Date(),
      },
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set('next-auth.session-token', 'pending', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
