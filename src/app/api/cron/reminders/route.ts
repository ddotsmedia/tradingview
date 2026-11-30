import { NextResponse } from "next/server";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "@/db";
import { liveSessions, users } from "@/db/schema";
import { cronGuard } from "@/lib/cron";
import { fmtIst } from "@/lib/learn";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

// WhatsApp Cloud API template message: template must have one body parameter (session title + time).
async function sendWhatsApp(to: string, text: string) {
  const { WA_TOKEN, WA_PHONE_ID, WA_TEMPLATE } = process.env;
  if (!WA_TOKEN || !WA_PHONE_ID || !WA_TEMPLATE) return false;
  const r = await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WA_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: to.replace(/[^\d]/g, ""), type: "template",
      template: { name: WA_TEMPLATE, language: { code: process.env.WA_TEMPLATE_LANG || "ml" }, components: [{ type: "body", parameters: [{ type: "text", text }] }] },
    }),
  });
  return r.ok;
}

// Every 5 minutes: sessions starting in 25–35 min get one reminder.
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  const now = new Date();
  const due = await db().select().from(liveSessions).where(and(isNull(liveSessions.reminderSentAt), gt(liveSessions.startsAt, new Date(now.getTime() + 25 * 60e3)), lt(liveSessions.startsAt, new Date(now.getTime() + 35 * 60e3))));
  if (!due.length) return NextResponse.json({ sent: 0 });

  const people = await db().select({ email: users.email, phone: users.phone, locale: users.locale }).from(users).where(eq(users.whatsappOptIn, true));
  const mailer = process.env.EMAIL_SERVER ? nodemailer.createTransport(process.env.EMAIL_SERVER) : null;
  let wa = 0, mail = 0;

  for (const s of due) {
    await db().update(liveSessions).set({ reminderSentAt: now }).where(eq(liveSessions.id, s.id)); // mark first: never double-send
    for (const p of people) {
      const ml = p.locale === "ml";
      const text = `${ml ? s.titleMl : s.titleEn} · ${fmtIst(s.startsAt, p.locale)} IST`;
      const ok = p.phone ? await sendWhatsApp(p.phone, text).catch(() => false) : false;
      if (ok) wa++;
      else if (mailer && p.email) {
        await mailer.sendMail({ from: process.env.EMAIL_FROM, to: p.email, subject: ml ? "ലൈവ് സെഷൻ 30 മിനിറ്റിൽ" : "Live session in 30 minutes", text: `${text}\n${s.youtubeUrl ?? `${SITE_URL}/${p.locale}/live`}` }).then(() => mail++).catch(() => {});
      }
    }
  }
  return NextResponse.json({ sessions: due.length, whatsapp: wa, email: mail });
}
