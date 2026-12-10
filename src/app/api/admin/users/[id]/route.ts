import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canAccessAdmin } from '@/lib/rbac';
import { hashPassword, validatePassword, validateEmail, sanitizeInput } from '@/lib/auth-utils';
import { prisma } from '@/lib/db';
import { Role } from '@prisma/client';

const SELECT_USER = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.user.findUnique({ where: { id }, select: SELECT_USER });
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json();
    const data: { name?: string; email?: string; role?: Role; passwordHash?: string } = {};

    if (body.name !== undefined) {
      const name = sanitizeInput(body.name || '');
      if (!name) {
        return NextResponse.json({ error: 'Name is required' }, { status: 400 });
      }
      data.name = name;
    }

    if (body.email !== undefined) {
      const email = sanitizeInput(body.email || '');
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return NextResponse.json({ error: emailValidation.error }, { status: 400 });
      }
      const duplicate = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (duplicate && duplicate.id !== id) {
        return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
      }
      data.email = email;
    }

    if (body.role !== undefined) {
      data.role = body.role === 'EDITOR' || body.role === 'ADMIN' ? body.role : 'VIEWER';
    }

    if (body.password) {
      const passwordValidation = validatePassword(body.password);
      if (!passwordValidation.valid) {
        return NextResponse.json({ error: passwordValidation.error }, { status: 400 });
      }
      data.passwordHash = await hashPassword(body.password);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const user = await prisma.user.update({ where: { id }, data, select: SELECT_USER });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: 'user_updated',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        metadata: { targetUserId: user.id, targetEmail: user.email, fields: Object.keys(data) },
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await context.params;

    if ((session.user as any).id === id) {
      return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true } });
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    await prisma.user.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: 'user_deleted',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        metadata: { targetUserId: id, targetEmail: existing.email },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}