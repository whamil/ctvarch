import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { authRateLimiter, searchRateLimiter, getClientIdentifier } from '@/lib/rate-limit';
import { eventCreateSchema, searchQuerySchema } from '@/lib/sanitize';
import { canIngestEvent } from '@/lib/rbac';

export async function GET(request: Request) {
  try {
    const identifier = getClientIdentifier(request);
    const rateLimit = searchRateLimiter.check(identifier);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests', retryAfterMs: rateLimit.retryAfterMs },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const rawParams = Object.fromEntries(searchParams.entries());
    const validated = searchQuerySchema.parse(rawParams);
    const page = validated.page;
    const limit = validated.limit;

    const where: Record<string, unknown> = {};

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { eventDate: 'desc' },
        include: {
          user: {
            select: { email: true },
          },
        },
      }),
      prisma.event.count({ where }),
    ]);

    return NextResponse.json({ events, total, page, limit });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid query parameters', details: error.errors }, { status: 400 });
    }
    console.error('Failed to fetch events:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const identifier = getClientIdentifier(request);
    const rateLimit = authRateLimiter.check(identifier);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests', retryAfterMs: rateLimit.retryAfterMs },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER';
    if (!canIngestEvent(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validated = eventCreateSchema.parse(body);

    const event = await prisma.event.create({
      data: {
        ...validated,
        eventDate: new Date(validated.eventDate),
        createdBy: session.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'INGEST_EVENT',
        ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    console.error('Failed to create event:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
