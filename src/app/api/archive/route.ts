import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { searchRateLimiter, getClientIdentifier } from '@/lib/rate-limit';
import { searchQuerySchema } from '@/lib/sanitize';
import { getPresignedThumbnailUrl, getPresignedDownloadUrl } from '@/lib/s3';

const PRESIGNED_TTL_SECONDS = 300;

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
    if (rawParams.search && !rawParams.q) {
      rawParams.q = rawParams.search;
    }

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

    const items = await Promise.all(
      media.map(async (item) => {
        const thumbnailPresigned =
          item.thumbnailKey && process.env.S3_BUCKET
            ? await getPresignedThumbnailUrl(item.thumbnailKey, PRESIGNED_TTL_SECONDS).catch(() => null)
            : null;

        const streamPresigned =
          item.fileKey && process.env.S3_BUCKET
            ? await getPresignedDownloadUrl(item.fileKey, PRESIGNED_TTL_SECONDS).catch(() => null)
            : null;

        return {
          id: item.id,
          title: item.title,
          resolution: item.resolution,
          thumbnailUrl: thumbnailPresigned || item.thumbnailKey || '',
          streamUrl: streamPresigned || item.streamUrl || '',
          venue: item.venue,
          supplier: item.supplier,
          year: item.year,
          month: item.month,
          quality: item.quality,
          eventId: item.eventId,
          event: item.event,
          createdBy: item.user.email,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        };
      })
    );

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid query parameters', details: error.errors }, { status: 400 });
    }
    console.error('Failed to fetch archive:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
