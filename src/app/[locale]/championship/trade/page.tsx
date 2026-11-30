import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { flags } from "@/lib/flags";
import { currentUser } from "@/lib/session";
import { SYMBOLS, pnl } from "@/lib/paper";
import { currentContest, entryFor, latestContest, latestPrices, openPositions } from "@/lib/paper-data";
import { KycForm, OrderForm } from "@/components/learn/TradeForms";
import { closeOrder, joinContest } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trading desk", robots: { index: false } };

const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export default async function TradePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, td, user] = await Promise.all([getTranslations("trade"), getTranslations("dash"), currentUser()]);
  const shell = (body: React.ReactNode) => (
    <section className="page"><div className="wrap" style={{ maxWidth: 1000 }}>
      <Link href="/championship" className="kicker">← Championship</Link>
      <h1 style={{ fontSize: "clamp(28px,3.6vw,44px)", marginTop: 14 }}>{t("title")}</h1>
      <p className="lead" style={{ marginTop: 8 }}>{t("lead")}</p>{body}
    </div></section>
  );
  if (!user) return shell(<p className="cta-row"><Link href="/login" className="btn btn-gold">Sign in</Link></p>);

  const [contest, last] = await Promise.all([currentContest().catch(() => null), latestContest().catch(() => null)]);
  // Frozen contest with a prize for this user → payout details form.
  if (!contest && last?.status === "frozen") {
    const e = await entryFor(last.id, user.id);
    if (e?.prizeUsd) return shell(<KycForm contestId={last.id} l={{ winner: t("winner"), kycName: t("kycName"), pan: t("pan"), upi: t("upi"), save: td("save") }} />);
  }
  if (!contest || !flags().championshipJoin) return shell(<p className="soon" style={{ marginTop: 24 }}>{t("closed")}</p>);

  const entry = await entryFor(contest.id, user.id);
  if (!entry) return shell(<form action={joinContest} className="cta-row"><button className="btn btn-gold">{t("join")}</button></form>);

  const [px, open] = await Promise.all([latestPrices(), openPositions(entry.id)]);
  const floating = open.reduce((s, p) => s + (px[p.symbol] ? pnl(p, px[p.symbol].px) : 0), 0);
  const cash = Number(entry.cash), equity = cash + floating, start = Number(contest.startBalance);

  return shell(
    <>
      <div className="risk-grid" style={{ marginTop: 24 }}>
        {[[t("equity"), usd(equity)], [t("cash"), usd(cash)], [t("ret"), `${(((equity - start) / start) * 100).toFixed(2)}%`], [t("rank"), entry.rank ? `#${entry.rank}` : "—"]].map(([k, v]) => (
          <div className="panel" key={k}><p>{k}</p><h3 className="num" style={{ fontSize: 26, marginTop: 6 }}>{v}</h3></div>
        ))}
      </div>
      <div className="champ-grid" style={{ marginTop: 20 }}>
        <div>
          {Object.keys(px).length ? (
            <OrderForm symbols={Object.keys(SYMBOLS)} l={{ symbol: t("symbol"), side: t("side"), buy: t("buy"), sell: t("sell"), lots: t("lots"), sl: t("sl"), tp: t("tp"), place: t("place") }} />
          ) : <p className="note">{t("noPrice")}</p>}
          <div className="panel" style={{ padding: 18, marginTop: 16 }}>
            {Object.entries(px).map(([s, p]) => <div key={s} className="lv num" style={{ padding: "4px 0" }}><div><span>{s}</span><b>{p.px}</b></div></div>)}
          </div>
        </div>
        <div className="panel board">
          <div className="board-head"><b>{t("open")}</b></div>
          {open.length === 0 && <p className="note">{t("none")}</p>}
          {open.map((p) => {
            const cur = px[p.symbol]?.px, v = cur === undefined ? 0 : pnl(p, cur);
            return (
              <div className="row" key={p.id} style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
                <span>{p.side.toUpperCase()} {p.lots} {p.symbol}<br /><small className="num" style={{ color: "var(--muted)" }}>@ {p.openPx}{p.sl ? ` · SL ${p.sl}` : ""}{p.tp ? ` · TP ${p.tp}` : ""}</small></span>
                <span className={`num ${v >= 0 ? "up" : "down"}`}>{usd(v)}</span>
                <form action={closeOrder}><input type="hidden" name="id" value={p.id} /><button className="btn btn-line btn-sm">{t("close")}</button></form>
              </div>
            );
          })}
        </div>
      </div>
    </>,
  );
}
