import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Championship } from "@/components/home/Sections";
import { TIERS, tiersTotal, paidPlaces } from "@/lib/championship";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "champ" });
  return { title: t("pageTitle") };
}

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const ord = (n: number) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("champ");
  return (
    <>
      <section className="page" style={{ paddingBottom: 0 }}>
        <div className="wrap prose">
          <span className="kicker">{t("kicker")}</span>
          <h1 style={{ fontSize: "clamp(32px,4vw,52px)", marginTop: 12 }}>{t("pageTitle")}</h1>
          <p>{t("pageLead")}</p>
        </div>
      </section>
      <Championship />
      <section id="prizes">
        <div className="wrap" style={{ maxWidth: 760 }}>
          <div className="panel scroll" style={{ padding: 24 }}>
            <table className="table num">
              <thead><tr><th>{t("rank")}</th><th style={{ textAlign: "right" }}>{t("each")}</th><th style={{ textAlign: "right" }}>{t("total")}</th></tr></thead>
              <tbody>
                {TIERS.map(([a, b, p]) => (
                  <tr key={a}><td>{a === b ? ord(a) : `${ord(a)} – ${ord(b)}`}</td><td style={{ textAlign: "right" }}>{usd(p)}</td><td style={{ textAlign: "right" }}>{usd(p * (b - a + 1))}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><td><b>{paidPlaces()}</b></td><td /><td style={{ textAlign: "right" }}><b>{usd(tiersTotal())}</b></td></tr></tfoot>
            </table>
          </div>
        </div>
      </section>
      <section id="rules" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="risk-grid" style={{ marginTop: 0 }}>
            {[1, 2, 3, 4, 5].map((i) => <div className="panel" key={i}><h3>{t(`r${i}t`)}</h3><p>{t(`r${i}p`)}</p></div>)}
          </div>
        </div>
      </section>
    </>
  );
}
