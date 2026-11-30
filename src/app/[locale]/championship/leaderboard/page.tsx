import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { latestContest, leaderboard, mask } from "@/lib/paper-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leaderboard" };

export default async function Leaderboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("trade");
  const c = await latestContest().catch(() => null);
  const rows = c ? (await leaderboard(c.id, 100)).filter((r) => r.rank) : [];

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 860 }}>
        <Link href="/championship" className="kicker">← Championship</Link>
        <h1 style={{ fontSize: "clamp(28px,3.6vw,44px)", marginTop: 14 }}>{t("board")}{c ? ` · ${c.month}` : ""}</h1>
        {c?.rankedAt && <p className="note">{t("updated")}: {c.rankedAt.toISOString().slice(0, 16).replace("T", " ")} UTC</p>}
        <div className="panel board" style={{ marginTop: 20 }}>
          {rows.length === 0 && <p className="note">{t("noBoard")}</p>}
          {rows.map((r) => (
            <div className="row" key={r.id}>
              <span className={`rk ${["g", "s", "b"][(r.rank ?? 0) - 1] ?? ""}`}>{r.rank}</span>
              <span>{mask(r.name, r.email)}</span>
              <span className={`roi num ${Number(r.returnPct) < 0 ? "down" : ""}`}>{Number(r.returnPct) >= 0 ? "+" : ""}{Number(r.returnPct).toFixed(2)}%</span>
              <span className="pz num">{r.prizeUsd ? `$${r.prizeUsd}` : ""}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
