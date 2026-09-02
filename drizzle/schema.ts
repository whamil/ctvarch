import {
  pgTable,
  text,
  timestamp,
  index,
  uniqueIndex,
  boolean,
  integer,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/relations';

export const roleEnum = pgEnum('role', ['ADMIN', 'EDITOR', 'VIEWER']);

export const eventStatusEnum = pgEnum('event_status', ['LIVE', 'UPCOMING', 'ARCHIVED']);

export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').default('VIEWER').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const accounts = pgTable(
  'accounts',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    refreshToken: text('refresh_token'),
    accessToken: text('access_token'),
    expiresAt: text('expires_at'),
    tokenType: text('token_type'),
    scope: text('scope'),
    idToken: text('id_token'),
    sessionState: text('session_state'),
  },
  (table) => ({
    accounts_provider_providerAccountId_idx: uniqueIndex().on(table.provider, table.providerAccountId),
  })
);

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    sessionToken: text('session_token').notNull().unique(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expires: timestamp('expires', { mode: 'date' }).notNull(),
  },
  (table) => ({
    sessions_userId_idx: index().on(table.userId),
  })
);

export const verificationTokens = pgTable(
  'verification_tokens',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull().unique(),
    expires: timestamp('expires', { mode: 'date' }).notNull(),
  },
  (table) => ({
    verification_tokens_identifier_token_idx: uniqueIndex().on(table.identifier, table.token),
  })
);

export const events = pgTable(
  'events',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    title: text('title').notNull(),
    description: text('description'),
    eventDate: timestamp('event_date', { mode: 'date' }).notNull(),
    status: eventStatusEnum('status').default('UPCOMING').notNull(),
    featured: boolean('featured').default(false).notNull(),
    createdBy: text('created_by').notNull().references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    events_eventDate_idx: index().on(table.eventDate),
  })
);

export const mediaAssets = pgTable(
  'media_assets',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    resolution: text('resolution').notNull(),
    fileKey: text('file_key').notNull(),
    streamUrl: text('stream_url'),
    thumbnailKey: text('thumbnail_key'),
    venue: text('venue'),
    supplier: text('supplier'),
    year: integer('year'),
    month: integer('month'),
    quality: text('quality'),
    createdBy: text('created_by').notNull().references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    media_assets_eventId_idx: index().on(table.eventId),
    media_assets_filter_idx: index().on(table.year, table.month, table.quality, table.venue, table.supplier),
  })
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id),
    action: text('action').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    timestamp: timestamp('timestamp', { mode: 'date' }).defaultNow().notNull(),
  },
  (table) => ({
    audit_logs_userId_idx: index().on(table.userId),
    audit_logs_timestamp_idx: index().on(table.timestamp),
  })
);

export const usersRelations = relations(users, ({ one, many }) => ({
  account: one(accounts, {
    fields: [users.id],
    references: [accounts.userId],
  }),
  session: one(sessions, {
    fields: [users.id],
    references: [sessions.userId],
  }),
  events: many(events),
  mediaAssets: many(mediaAssets),
  auditLogs: many(auditLogs),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  user: one(users, {
    fields: [events.createdBy],
    references: [users.id],
  }),
  mediaAssets: many(mediaAssets),
}));

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  event: one(events, {
    fields: [mediaAssets.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [mediaAssets.createdBy],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));
