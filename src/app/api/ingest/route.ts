import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { authRateLimiter, getClientIdentifier } from '@/lib/rate-limit';
import { canIngestEvent } from '@/lib/rbac';
import { getPresignedUploadUrl, generateMediaKey } from '@/lib/s3';

const ingestSchema = z.object({
  title: z.string().min(1).max(255),
  date: z.string().datetime(),
  quality: z.string().min(1).max(50),
  tags: z.array(z.string().min(1).max(50)).min(1),
  eventId: z.string().uuid().optional(),
  venue: z.string().max(100).optional(),
  supplier: z.string().max(100).optional(),
  resolution: z.string().max(50).optional(),
  contentType: z.string().default('video/mp4'),
  filename: z.string().min(1).max(255),
});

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
    const validated = ingestSchema.parse(body);

    const eventDate = new Date(validated.date);
    const year = eventDate.getFullYear();
    const month = eventDate.getMonth() + 1;

    const s3Key = generateMediaKey(validated.eventId || 'standalone', validated.filename);

    const uploadUrl = await getPresignedUploadUrl(s3Key, validated.contentType, 900);

    let eventId = validated.eventId;
    if (!eventId) {
      const event = await prisma.event.create({
        data: {
          title: validated.title,
          description: `Ingested via API on ${validated.date}`,
          eventDate,
          status: 'ARCHIVED',
          featured: false,
          createdBy: session.user.id,
        },
      });
      eventId = event.id;
    }

    const mediaAsset = await prisma.mediaAsset.create({
      data: {
        title: validated.title,
        resolution: validated.resolution || validated.quality,
        fileKey: s3Key,
        thumbnailKey: null,
        venue: validated.venue,
        supplier: validated.supplier,
        year,
        month,
        quality: validated.quality,
        eventId,
        createdBy: session.user.id,
      },
      include: {
        event: { select: { id: true, title: true } },
        user: { select: { email: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'INGEST_MEDIA',
        ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json(
      {
        asset: mediaAsset,
        upload: {
          url: uploadUrl,
          key: s3Key,
          bucket: process.env.S3_BUCKET,
          contentType: validated.contentType,
          expiresIn: 900,
        },
        tags: validated.tags,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    console.error('Failed to ingest media:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
