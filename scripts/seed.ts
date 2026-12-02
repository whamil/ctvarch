import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Role, EventStatus } from '@prisma/client';
import { config } from 'dotenv';

config({ path: '.env.local' });

const prisma = new PrismaClient();

const MOCK_USERS = [
  { email: 'admin@ctvarchive.local', name: 'Admin User', role: Role.ADMIN },
  { email: 'editor@ctvarchive.local', name: 'Editor User', role: Role.EDITOR },
  { email: 'viewer@ctvarchive.local', name: 'Viewer User', role: Role.VIEWER },
];

const MOCK_PASSWORDS: Record<string, string> = {
  'admin@ctvarchive.local': 'Asdfasdf123',
  'editor@ctvarchive.local': 'Asdfasdf123',
  'viewer@ctvarchive.local': 'Asdfasdf123',
};

const MOCK_EVENTS = [
  {
    title: 'Winter Games 2024',
    description: 'Main broadcast feed for the winter games event.',
    eventDate: new Date('2024-01-05'),
    status: EventStatus.ARCHIVED,
    featured: true,
  },
  {
    title: 'Global Summit 2024',
    description: 'Keynote speeches and panels from the global summit.',
    eventDate: new Date('2024-02-29'),
    status: EventStatus.ARCHIVED,
    featured: false,
  },
  {
    title: 'Tech Expo 2024',
    description: 'Innovations and product launches from the tech expo.',
    eventDate: new Date('2024-03-10'),
    status: EventStatus.ARCHIVED,
    featured: true,
  },
  {
    title: 'Spring Gala 2024',
    description: 'Red carpet arrivals and evening gala broadcast.',
    eventDate: new Date('2024-04-15'),
    status: EventStatus.ARCHIVED,
    featured: false,
  },
  {
    title: 'Music Festival 2024',
    description: 'Main stage headline performances.',
    eventDate: new Date('2024-05-06'),
    status: EventStatus.ARCHIVED,
    featured: true,
  },
  {
    title: 'Summer Series 2024',
    description: 'Opening event of the summer series.',
    eventDate: new Date('2024-06-23'),
    status: EventStatus.ARCHIVED,
    featured: false,
  },
];

const MOCK_MEDIA_ASSETS = [
  {
    title: 'Winter Games Main Feed',
    resolution: '4K UHD',
    fileKey: 'events/winter-games-2024/winter_games_main_feed.mp4',
    streamUrl: 'https://stream.example.com/winter-games-2024',
    thumbnailKey: 'events/winter-games-2024/winter_games_thumb.jpg',
    venue: 'Main Stadium',
    supplier: 'Global Broadcast Services',
    year: 2024,
    month: 1,
    quality: 'broadcast',
  },
  {
    title: 'Global Summit Keynote',
    resolution: 'HD 1080p',
    fileKey: 'events/global-summit-2024/global_summit_keynote.mp4',
    streamUrl: 'https://stream.example.com/global-summit-2024',
    thumbnailKey: 'events/global-summit-2024/global_summit_thumb.jpg',
    venue: 'Convention Center',
    supplier: 'Global Broadcast Services',
    year: 2024,
    month: 2,
    quality: 'broadcast',
  },
  {
    title: 'Tech Expo Innovations',
    resolution: '4K UHD',
    fileKey: 'events/tech-expo-2024/tech_expo_innovations.mp4',
    streamUrl: 'https://stream.example.com/tech-expo-2024',
    thumbnailKey: 'events/tech-expo-2024/tech_expo_thumb.jpg',
    venue: 'Expo Hall A',
    supplier: 'TechVision Media',
    year: 2024,
    month: 3,
    quality: 'broadcast',
  },
  {
    title: 'Spring Gala Arrivals',
    resolution: 'HD 1080i',
    fileKey: 'events/spring-gala-2024/spring_gala_arrivals.mp4',
    streamUrl: 'https://stream.example.com/spring-gala-2024',
    thumbnailKey: 'events/spring-gala-2024/spring_gala_thumb.jpg',
    venue: 'Grand Ballroom',
    supplier: 'Elite Events Co',
    year: 2024,
    month: 4,
    quality: 'broadcast',
  },
  {
    title: 'Music Festival Headline',
    resolution: '8K RAW',
    fileKey: 'events/music-festival-2024/music_festival_headline.mp4',
    streamUrl: 'https://stream.example.com/music-festival-2024',
    thumbnailKey: 'events/music-festival-2024/music_festival_thumb.jpg',
    venue: 'Main Stage',
    supplier: 'Global Broadcast Services',
    year: 2024,
    month: 5,
    quality: 'raw',
  },
  {
    title: 'Summer Series Opening',
    resolution: '4K UHD',
    fileKey: 'events/summer-series-2024/summer_series_opening.mp4',
    streamUrl: 'https://stream.example.com/summer-series-2024',
    thumbnailKey: 'events/summer-series-2024/summer_series_thumb.jpg',
    venue: 'Outdoor Amphitheater',
    supplier: 'SummerLive Productions',
    year: 2024,
    month: 6,
    quality: 'broadcast',
  },
];

const MOCK_AUDIT_ACTIONS = [
  'INGEST_EVENT',
  'UPLOAD_ASSET',
  'DELETE_ASSET',
  'UPDATE_EVENT',
  'LOGIN',
];

async function main() {
  console.log('Seeding database...');

  const users = [];
  for (const mockUser of MOCK_USERS) {
    const password = MOCK_PASSWORDS[mockUser.email] || 'password123';
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.upsert({
      where: { email: mockUser.email },
      update: {},
      create: {
        email: mockUser.email,
        passwordHash: hashedPassword,
        role: mockUser.role,
      },
    });
    users.push(user);
  }

  const [adminUser] = users;

  for (const user of users) {
    await prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: 'credentials',
          providerAccountId: user.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        type: 'credentials',
        provider: 'credentials',
        providerAccountId: user.id,
      },
    });
  }

  const createdEvents = [];
  for (const mockEvent of MOCK_EVENTS) {
    const event = await prisma.event.create({
      data: {
        ...mockEvent,
        createdBy: adminUser.id,
      },
    });
    createdEvents.push(event);
  }

  for (let i = 0; i < MOCK_MEDIA_ASSETS.length; i++) {
    const asset = MOCK_MEDIA_ASSETS[i];
    const event = createdEvents[i];

    await prisma.mediaAsset.create({
      data: {
        ...asset,
        eventId: event.id,
        createdBy: adminUser.id,
      },
    });
  }

  for (const action of MOCK_AUDIT_ACTIONS) {
    await prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action,
        ipAddress: '127.0.0.1',
        userAgent: 'Seed Script / v1.0',
      },
    });
  }

  console.log('Seeding completed.');
  for (const mockUser of MOCK_USERS) {
    const password = MOCK_PASSWORDS[mockUser.email] || 'password123';
    console.log(`${mockUser.role}: ${mockUser.email} / ${password}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
