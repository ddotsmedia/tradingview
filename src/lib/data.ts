import { and, asc, eq, gt, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { announcements, mentors, type Announcement, type Mentor } from "@/db/schema";

type Placement = Announcement["placement"];

const FALLBACK: Record<Placement, Pick<Announcement, "textEn" | "textMl" | "link">[]> = {
  bar: [{ textEn: "Free classes · 5 live sessions a week", textMl: "സൗജന്യ ക്ലാസുകൾ · ആഴ്ചയിൽ 5 ലൈവ് സെഷനുകൾ", link: "/courses" }],
  badge: [{ textEn: "Trading championship · coming soon", textMl: "ട്രേഡിംഗ് ചാമ്പ്യൻഷിപ്പ് · ഉടൻ", link: "/championship" }],
  ribbon: [],
};

// Active announcements for a placement; falls back to defaults if the DB is unreachable so the page never breaks.
export async function getAnnouncements(placement: Placement) {
  try {
    const now = new Date();
    const rows = await db()
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.placement, placement),
          eq(announcements.active, true),
          or(isNull(announcements.startsAt), lt(announcements.startsAt, now)),
          or(isNull(announcements.endsAt), gt(announcements.endsAt, now)),
        ),
      )
      .orderBy(asc(announcements.sort));
    return rows.length ? rows : FALLBACK[placement];
  } catch {
    return FALLBACK[placement];
  }
}

export async function getLeadMentor(): Promise<Pick<Mentor, "name" | "titleEn" | "titleMl" | "photoUrl" | "bioEn" | "bioMl" | "yearsTeaching">> {
  const fallback = { name: "Lead Mentor", titleEn: "Lead Mentor", titleMl: "ലീഡ് മെന്റർ", photoUrl: null, bioEn: null, bioMl: null, yearsTeaching: 3 };
  try {
    const [m] = await db().select().from(mentors).where(eq(mentors.isLead, true)).limit(1);
    return m ?? fallback;
  } catch {
    return fallback;
  }
}
