import { pgTable, text, timestamp, integer, primaryKey, boolean, pgEnum, serial, jsonb, numeric, unique } from "drizzle-orm/pg-core";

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
  whatsappOptIn: boolean("whatsapp_opt_in").notNull().default(false),
  role: roleEnum("role").notNull().default("student"),
  disabledAt: timestamp("disabled_at", { mode: "date" }), // set = suspended (sign-in blocked)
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

// ---------- Phase 2: learning ----------
export const levelEnum = pgEnum("level", ["beginner", "intermediate", "advanced"]);
export const biasEnum = pgEnum("bias", ["bull", "bear", "flat"]);

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  level: levelEnum("level").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const modules = pgTable("modules", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  number: integer("number").notNull().unique(), // 1–11, titles come from messages courses.mN
  published: boolean("published").notNull().default(true),
});

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
  sort: integer("sort").notNull().default(0),
  titleEn: text("title_en").notNull(),
  titleMl: text("title_ml").notNull(),
  videoId: text("video_id"), // Bunny Stream video GUID, or full YouTube URL
  durationS: integer("duration_s").notNull().default(0),
  notesEn: text("notes_en"),
  notesMl: text("notes_ml"),
  published: boolean("published").notNull().default(false),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const quizQuestions = pgTable("quiz_questions", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
  sort: integer("sort").notNull().default(0),
  qEn: text("q_en").notNull(),
  qMl: text("q_ml").notNull(),
  options: jsonb("options").$type<{ en: string; ml: string }[]>().notNull(),
  answerIdx: integer("answer_idx").notNull(),
});

export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  scorePct: integer("score_pct").notNull(),
  passed: boolean("passed").notNull(),
  at: timestamp("at", { mode: "date" }).notNull().defaultNow(),
});

export const certificates = pgTable("certificates", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  issuedAt: timestamp("issued_at", { mode: "date" }).notNull().defaultNow(),
});

export const liveSessions = pgTable("live_sessions", {
  id: serial("id").primaryKey(),
  titleEn: text("title_en").notNull(),
  titleMl: text("title_ml").notNull(),
  startsAt: timestamp("starts_at", { mode: "date", withTimezone: true }).notNull(),
  youtubeUrl: text("youtube_url"),
  recordingUrl: text("recording_url"),
  reminderSentAt: timestamp("reminder_sent_at", { mode: "date" }),
});

export const studies = pgTable("studies", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  bias: biasEnum("bias").notNull(),
  price: text("price").notNull(),
  changePct: numeric("change_pct").notNull().default("0"),
  levels: jsonb("levels").$type<{ k: string; v: string }[]>().notNull().default([]),
  noteEn: text("note_en").notNull(),
  noteMl: text("note_ml").notNull(),
  published: boolean("published").notNull().default(true),
  publishedAt: timestamp("published_at", { mode: "date" }).notNull().defaultNow(),
});

// ---------- Phase 3: paper-trading championship ----------
export const contestStatusEnum = pgEnum("contest_status", ["draft", "open", "frozen", "paid"]);
export const sideEnum = pgEnum("side", ["buy", "sell"]);

export const contests = pgTable("contests", {
  id: serial("id").primaryKey(),
  month: text("month").notNull().unique(), // "2027-01"
  startAt: timestamp("start_at", { mode: "date", withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { mode: "date", withTimezone: true }).notNull(),
  startBalance: numeric("start_balance").notNull().default("10000"),
  status: contestStatusEnum("status").notNull().default("draft"),
  rankedAt: timestamp("ranked_at", { mode: "date" }),
});

export const contestEntries = pgTable(
  "contest_entries",
  {
    id: serial("id").primaryKey(),
    contestId: integer("contest_id").notNull().references(() => contests.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    cash: numeric("cash").notNull(), // realised balance
    equity: numeric("equity").notNull(),
    returnPct: numeric("return_pct").notNull().default("0"),
    rank: integer("rank"),
    prizeUsd: integer("prize_usd").notNull().default(0),
    flagged: boolean("flagged").notNull().default(false),
    kycName: text("kyc_name"),
    kycPan: text("kyc_pan"),
    kycUpi: text("kyc_upi"),
    payoutRef: text("payout_ref"),
    joinedAt: timestamp("joined_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.contestId, t.userId)],
);

export const paperPositions = pgTable("paper_positions", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id").notNull().references(() => contestEntries.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  side: sideEnum("side").notNull(),
  lots: numeric("lots").notNull(),
  openPx: numeric("open_px").notNull(),
  sl: numeric("sl"),
  tp: numeric("tp"),
  openedAt: timestamp("opened_at", { mode: "date" }).notNull().defaultNow(),
  closePx: numeric("close_px"),
  closedAt: timestamp("closed_at", { mode: "date" }),
  pnl: numeric("pnl"),
});

export const prices = pgTable(
  "prices",
  {
    symbol: text("symbol").notNull(),
    ts: timestamp("ts", { mode: "date", withTimezone: true }).notNull(),
    px: numeric("px").notNull(),
  },
  (t) => [primaryKey({ columns: [t.symbol, t.ts] })],
);

// ---------- Phase 4: broker referrals (FEATURE_BROKERS) ----------
export const brokerStatusEnum = pgEnum("broker_status", ["pending", "verified", "rejected"]);

export const brokerAccounts = pgTable(
  "broker_accounts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    broker: text("broker").notNull(), // exness | vantage
    accountId: text("account_id").notNull(),
    status: brokerStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.broker, t.accountId)],
);

export const commissionReports = pgTable("commission_reports", {
  id: serial("id").primaryKey(),
  broker: text("broker").notNull(),
  accountId: text("account_id").notNull(),
  period: text("period").notNull(), // "2027-01"
  lots: numeric("lots").notNull().default("0"),
  commissionUsd: numeric("commission_usd").notNull().default("0"),
  brokerAccountId: integer("broker_account_id").references(() => brokerAccounts.id, { onDelete: "set null" }),
  importedAt: timestamp("imported_at", { mode: "date" }).notNull().defaultNow(),
});

export type Announcement = typeof announcements.$inferSelect;
export type Mentor = typeof mentors.$inferSelect;

// ---- Admin-editable site settings (key/value; env is the fallback) ----
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});
