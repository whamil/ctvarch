import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { hashPassword, validatePassword, validateEmail, sanitizeInput } from '@/lib/auth-utils';
import { prisma } from '@/lib/db';
import { canAccessAdmin } from '@/lib/rbac';
import { AUTHENTICATION_DISABLED_MESSAGE, AUTHENTICATION_ENABLED } from '@/lib/auth-status';
import { authRateLimiter, getClientIdentifier } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    if (!AUTHENTICATION_ENABLED) {
      return NextResponse.json({ error: AUTHENTICATION_DISABLED_MESSAGE }, { status: 503 });
    }

    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    const { email, password, role } = body;

    const sanitizedEmail = sanitizeInput(email);

    const emailValidation = validateEmail(sanitizedEmail);
    if (!emailValidation.valid) {
      return NextResponse.json({ error: emailValidation.error }, { status: 400 });
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json({ error: passwordValidation.error }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: sanitizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email: sanitizedEmail,
        passwordHash,
        role: role === 'EDITOR' || role === 'ADMIN' ? role : 'VIEWER',
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        passwordHash: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: 'user_created',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        metadata: {
          targetUserId: user.id,
          targetEmail: user.email,
          assignedRole: user.role,
        },
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
