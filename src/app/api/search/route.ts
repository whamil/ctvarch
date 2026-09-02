import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { searchRateLimiter, getClientIdentifier } from '@/lib/rate-limit';
import { searchQuerySchema } from '@/lib/sanitize';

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
    const query = validated.q?.toLowerCase() || '';

    const where: Record<string, unknown> = {};

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { venue: { contains: query, mode: 'insensitive' } },
        { supplier: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (validated.quality) where.quality = validated.quality;
    if (validated.venue) where.venue = validated.venue;
    if (validated.supplier) where.supplier = validated.supplier;
    if (validated.year) where.year = validated.year;
    if (validated.month) where.month = validated.month;
    if (validated.eventId) where.eventId = validated.eventId;

    const [media, total] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          event: { select: { id: true, title: true } },
          user: { select: { email: true } },
        },
      }),
      prisma.mediaAsset.count({ where }),
    ]);

    return NextResponse.json({ media, total, page, limit });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid query parameters', details: error.errors }, { status: 400 });
    }
    console.error('Failed to search media:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
