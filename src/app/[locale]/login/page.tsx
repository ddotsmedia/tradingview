import { metaTitle } from "@/lib/meta";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth, signIn, signOut } from "@/auth";
import { Link } from "@/i18n/routing";
import { staffConfig } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";
export const generateMetadata = metaTitle("login", { robots: { index: false } });

export default async function Login({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { locale } = await params;
  const { sent } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const tn = await getTranslations("nav");
  const google = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  const email = !!(process.env.EMAIL_SERVER && process.env.EMAIL_FROM);
  let session = null;
  try { session = await auth(); } catch { session = null; } // DB down → treat as signed out

  return (
    <section className="page">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("title")}</h1>
        {session?.user ? (
          <form action={async () => { "use server"; await signOut({ redirectTo: `/${locale}` }); }} style={{ marginTop: 20 }}>
            <p>{session.user.email}</p>
            <p><Link href="/dashboard" className="btn btn-gold" style={{ marginTop: 12 }}>{tn("dashboard")}</Link></p>
            <button className="btn btn-line" style={{ marginTop: 12 }}>{t("signOut")}</button>
          </form>
        ) : (
          <>
            <p>{t("lead")}</p>
            {sent && <p className="flash" style={{ marginTop: 16 }}>{t("sent")}</p>}
            {!google && !email && <p className="flash" style={{ marginTop: 16 }}>{t("none")}</p>}
            {email && (
              <form className="form" style={{ marginTop: 24 }} action={async (fd: FormData) => { "use server"; await signIn("nodemailer", { email: String(fd.get("email") ?? ""), redirectTo: `/${locale}/dashboard` }); }}>
                <label>{t("email")}<input type="email" name="email" required autoComplete="email" /></label>
                <button className="btn btn-gold">{t("sendLink")}</button>
              </form>
            )}
            {google && (
              <form style={{ marginTop: 16 }} action={async () => { "use server"; await signIn("google", { redirectTo: `/${locale}/dashboard` }); }}>
                <button className="btn btn-line">{t("google")}</button>
              </form>
            )}
            {staffConfig().enabled && <p style={{ marginTop: 32, fontSize: 14 }}><Link href="/staff">Staff sign-in →</Link></p>}
          </>
        )}
      </div>
    </section>
  );
}
