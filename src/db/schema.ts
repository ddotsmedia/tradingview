import { pgTable, text, timestamp, integer, primaryKey, boolean, pgEnum, serial, jsonb } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["student", "mentor", "admin"]);
export const placementEnum = pgEnum("placement", ["bar", "badge", "ribbon"]);

// --- Auth.js tables (shape required by @auth/drizzle-adapter) + profile fields ---
export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  phone: text("phone"), // WhatsApp number for session reminders
  district: text("district"),
  locale: text("locale").notNull().default("ml"),
  role: roleEnum("role").notNull().default("student"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// --- App tables ---
export const mentors = pgTable("mentors", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  titleEn: text("title_en").notNull().default("Lead Mentor"),
  titleMl: text("title_ml").notNull().default("ലീഡ് മെന്റർ"),
  photoUrl: text("photo_url"), // null = show silhouette placeholder
  bioEn: text("bio_en"),
  bioMl: text("bio_ml"),
  yearsTeaching: integer("years_teaching").notNull().default(3),
  isLead: boolean("is_lead").notNull().default(true),
});

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  textEn: text("text_en").notNull(),
  textMl: text("text_ml").notNull(),
  link: text("link").notNull().default("/championship"),
  placement: placementEnum("placement").notNull().default("bar"),
  active: boolean("active").notNull().default(true),
  startsAt: timestamp("starts_at", { mode: "date" }),
  endsAt: timestamp("ends_at", { mode: "date" }),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  data: jsonb("data"),
  at: timestamp("at", { mode: "date" }).notNull().defaultNow(),
});

export type Announcement = typeof announcements.$inferSelect;
export type Mentor = typeof mentors.$inferSelect;
