// Idempotent seed: one mentor placeholder, default announcements, optional admin (ADMIN_EMAIL).
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq } from "drizzle-orm";
import * as s from "./schema";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema: s });

  if ((await db.select().from(s.mentors).limit(1)).length === 0) {
    await db.insert(s.mentors).values({ name: "Lead Mentor", yearsTeaching: 3 });
  }

  if ((await db.select().from(s.announcements).limit(1)).length === 0) {
    await db.insert(s.announcements).values([
      { textEn: "Free classes · 5 live sessions a week", textMl: "സൗജന്യ ക്ലാസുകൾ · ആഴ്ചയിൽ 5 ലൈവ് സെഷനുകൾ", link: "/courses", placement: "bar", sort: 1 },
      { textEn: "Trading championship · January 2027 · coming soon", textMl: "ട്രേഡിംഗ് ചാമ്പ്യൻഷിപ്പ് · ജനുവരി 2027 · ഉടൻ വരുന്നു", link: "/championship", placement: "bar", sort: 2 },
      { textEn: "Trading championship · coming soon", textMl: "ട്രേഡിംഗ് ചാമ്പ്യൻഷിപ്പ് · ഉടൻ", link: "/championship", placement: "badge", sort: 1 },
    ]);
  }

  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  if (adminEmail) {
    const found = await db.select().from(s.users).where(eq(s.users.email, adminEmail));
    if (found.length) await db.update(s.users).set({ role: "admin" }).where(eq(s.users.email, adminEmail));
    else await db.insert(s.users).values({ email: adminEmail, name: "Admin", role: "admin" });
  }

  await pool.end();
  console.log("seed done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
