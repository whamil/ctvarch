import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getPresignedUploadUrl, generateMediaKey } from '@/lib/s3';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const projectId = formData.get('projectId') as string;
    const client = formData.get('client') as string;
    const brand = formData.get('brand') as string;
    const date = formData.get('date') as string;
    const month = formData.get('month') as string;
    const year = formData.get('year') as string;

    if (!file || !projectId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const contentType = file.type || 'video/mp4';
    const filename = file.name;
    const s3Key = generateMediaKey(projectId, filename);

    const uploadUrl = await getPresignedUploadUrl(s3Key, contentType, 900);
    const yearNumber = year ? parseInt(year) : new Date().getFullYear();

    const monthMap: Record<string, number> = {
      'JAN': 1, 'JANUARY': 1,
      'FEB': 2, 'FEBRUARY': 2,
      'MAR': 3, 'MARCH': 3,
      'APR': 4, 'APRIL': 4,
      'MAY': 5,
      'JUN': 6, 'JUNE': 6,
      'JUL': 7, 'JULY': 7,
      'AUG': 8, 'AUGUST': 8,
      'SEPT': 9, 'SEPTEMBER': 9,
      'OCT': 10, 'OCTOBER': 10,
      'NOV': 11, 'NOVEMBER': 11,
      'DEC': 12, 'DECEMBER': 12,
    };

    const monthUpper = month.toUpperCase();
    const monthNumber = Object.entries(monthMap).find(([key]) => monthUpper.includes(key))?.[1] || new Date().getMonth() + 1;

    const event = await prisma.event.create({
      data: {
        title: `${client} - ${brand}`,
        description: `Project coverage for ${client} - ${brand} (${month} ${date})`,
        eventDate: date ? new Date(date) : new Date(),
        status: 'ARCHIVED',
        featured: false,
        createdBy: session.user.id,
      },
    });

    const mediaAsset = await prisma.mediaAsset.create({
      data: {
        title: `${client} - ${brand}`,
        resolution: 'HD',
        fileKey: s3Key,
        thumbnailKey: null,
        venue: month,
        supplier: client,
        year: yearNumber,
        month: monthNumber,
        quality: 'PROJECT_COVERAGE',
        eventId: event.id,
        createdBy: session.user.id,
      },
    });

    return NextResponse.json({
      asset: mediaAsset,
      upload: {
        url: uploadUrl,
        key: s3Key,
        bucket: process.env.S3_BUCKET,
        contentType,
        expiresIn: 900,
      },
      streamUrl: uploadUrl,
    });
  } catch (error) {
    console.error('Failed to upload project coverage:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
