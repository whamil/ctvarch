import { z } from 'zod';

export const sanitizedString = (maxLength: number = 255) =>
  z.string().transform((val) => val.replace(/<[^>]*>/g, '').trim().slice(0, maxLength));

export const searchQuerySchema = z.object({
  q: sanitizedString(100).optional(),
  eventId: z.string().uuid().optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  quality: z.enum(['RAW_8K', 'UHD_4K', 'HD_1080P', 'HD_1080I', 'SD_720P', 'SD_480P', 'AUDIO_ONLY']).optional(),
  venue: sanitizedString(100).optional(),
  supplier: sanitizedString(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const eventCreateSchema = z.object({
  title: sanitizedString(255),
  description: sanitizedString(2000).optional(),
  eventDate: z.string().datetime(),
  status: z.enum(['LIVE', 'UPCOMING', 'ARCHIVED']).optional(),
  featured: z.boolean().optional(),
});

export const mediaCreateSchema = z.object({
  title: sanitizedString(255),
  resolution: sanitizedString(50),
  fileKey: z.string().min(1).max(1024),
  streamUrl: z.string().url().optional().transform((val) => val?.replace(/<[^>]*>/g, '').trim()),
  thumbnailKey: z.string().max(1024).optional(),
  venue: sanitizedString(100).optional(),
  supplier: sanitizedString(100).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  quality: sanitizedString(50).optional(),
  eventId: z.string().uuid(),
});
