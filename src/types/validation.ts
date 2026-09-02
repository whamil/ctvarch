import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const mediaUploadSchema = z.object({
  title: z.string().min(1).max(255),
  eventId: z.string().uuid(),
  supplierId: z.string().uuid(),
  quality: z.enum(['RAW_8K', 'UHD_4K', 'HD_1080P', 'HD_1080I', 'SD_720P', 'SD_480P', 'AUDIO_ONLY']),
  format: z.enum(['MP4', 'MOV', 'MXF', 'MKV', 'WAV', 'MP3']),
  venue: z.string().optional(),
  recordedAt: z.string().datetime(),
});

export type MediaUploadInput = z.infer<typeof mediaUploadSchema>;
