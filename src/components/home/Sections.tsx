import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { flags } from "@/lib/flags";
import { siteLinks, ext } from "@/lib/site";
import { getLeadMentor } from "@/lib/data";
import { latestStudies } from "@/lib/learn-data";
import { POOL_USD, WINNERS, SAMPLE_BOARD, prizeFor } from "@/lib/championship";
import { Arrow, Book, Chart, Heart, Instagram, People, Route, Telegram, Trophy, Video, WhatsApp, YouTube } from "@/components/ui/icons";
import { CandleChart } from "@/components/ui/CandleChart";
import { Countdown } from "@/components/ui/Countdown";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export async function Free() {
  const t = await getTranslations("free");
  const cards = [
    { tint: "tint-coral", n: "11", k: "c1", ico: <Book /> },
    { tint: "tint-sun", n: "5×", k: "c2", ico: <Video /> },
    { tint: "tint-mint", n: "3", k: "c3", ico: <People /> },
  ] as const;
  return (
    <section id="free" style={{ paddingTop: 48 }}>
      <div className="wrap">
        <div className="sec-head center">
          <span className="kicker">{t("kicker")}</span>
          <h2>{t("title")}</h2>
          <p className="lead">{t("lead")}</p>
        </div>
        <div className="free-grid">
          {cards.map((c) => (
            <div key={c.k} className={`panel free-card tint ${c.tint}`}>
              <span className="ico">{c.ico}</span>
              <div className="fc-num"><b className="num">{c.n}</b><small>{t(`${c.k}n`)}</small></div>
              <h3>{t(`${c.k}t`)}</h3>
              <p>{t(`${c.k}p`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function About({ withMentor = false }: { withMentor?: boolean }) {
  const [t, locale, mentor] = await Promise.all([getTranslations("about"), getLocale(), getLeadMentor()]);
  const bio = locale === "ml" ? mentor.bioMl : mentor.bioEn;
  return (
    <section id="about" style={{ paddingTop: withMentor ? undefined : 0 }}>
      <div className="wrap about">
        <div>
          <span className="kicker">{t("kicker")}</span>
          {withMentor ? <h1 style={{ fontSize: "clamp(32px,4vw,52px)", marginTop: 12 }}>{t("title")}</h1> : <h2>{t("title")}</h2>}
        </div>
        <div>
          <p className="lead">{t("p1")}</p>
          <p className="lead">{t("p2")}</p>
          {withMentor && bio && (<><h3 style={{ marginTop: 28 }}>{t("mentorTitle")}: {mentor.name}</h3><p className="lead" style={{ marginTop: 10 }}>{bio}</p></>)}
        </div>
      </div>
    </section>
  );
}

export async function Why() {
  const t = await getTranslations("why");
  return (
    <section id="why">
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">{t("kicker")}</span>
          <h2>{t("title")}</h2>
          <p className="ml-tag">{t("tag")}</p>
        </div>
        <div className="bento">
          <div className="panel tile wide tint tint-violet">
            <span className="ico"><People /></span>
            <h3>{t("t1")}</h3><p>{t("p1")}</p>
            <div className="avatars" aria-hidden="true"><span>R</span><span>A</span><span>S</span><span>N</span><span>V</span><span className="more">+495</span></div>
          </div>
          <div className="panel tile wide tint tint-sky">
            <span className="live-chip"><span className="live-dot" />LIVE</span>
            <h3>{t("t2")}</h3><p>{t("p2")}</p>
            <div className="days" aria-label="Monday to Friday">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => <span key={d} className={i < 5 ? "on" : undefined}>{d}</span>)}</div>
          </div>
          <div className="panel tile tint tint-sun">
            <span className="ico"><Route /></span>
            <h3>{t("t3")}</h3><p className="ml-tag">{t("p3")}</p>
            <div className="lvls">
              <div>{t("beginner")}<i style={{ ["--w" as string]: "100%" }} /></div>
              <div>{t("intermediate")}<i style={{ ["--w" as string]: "70%" }} /></div>
              <div>{t("advanced")}<i style={{ ["--w" as string]: "40%" }} /></div>
            </div>
          </div>
          <div className="panel tile tint tint-mint">
            <span className="ico"><Chart /></span>
            <h3>{t("t4")}</h3><p className="ml-tag">{t("p4")}</p>
            <CandleChart seed={5} n={26} base={100} vol={3} drift={0.44} />
          </div>
          <div className="panel tile tint tint-pink">
            <span className="ico"><Heart /></span>
            <h3>{t("t5")}</h3><p>{t("p5")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function Roadmap({ asPage = false, progress }: { asPage?: boolean; progress?: Record<number, string> }) {
  const t = await getTranslations("courses");
  const stages = [
    { n: 1, k: "b", pill: "lv-b", mods: [1, 2, 3, 4] },
    { n: 2, k: "i", pill: "lv-i", mods: [5, 6, 7, 8] },
    { n: 3, k: "a", pill: "lv-a", mods: [9, 10, 11] },
  ] as const;
  return (
    <section id="courses" style={{ paddingTop: asPage ? undefined : 0 }}>
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">{t("kicker")}</span>
          {asPage ? <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("title")}</h1> : <h2>{t("title")}</h2>}
          <span className="free-pop" aria-hidden="true">FREE</span>
          <p className="lead">{t("lead")}</p>
        </div>
        <div className="route">
          <span className="route-car" aria-hidden="true" />
          {stages.map((s) => (
            <div className="stage" key={s.n}>
              <span className="node">{s.n}</span>
              <div className="panel stage-card">
                <div className="stage-head">
                  <div><h3>{t(s.k)}</h3><span className="ml-tag">{t(`${s.k}Tag`)}</span></div>
                  <span className={`lvl-pill ${s.pill}`}>{t(`${s.k}Pill`)}</span>
                </div>
                <div className="mods">
                  {s.mods.map((m) => (
                    <Link className="mod" key={m} href={`/courses/${m}`}>
                      <i>{String(m).padStart(2, "0")}</i>
                      <div><b>{t(`m${m}`)}</b><small>{t(`m${m}s`)}{progress?.[m] && ` · ${progress[m]}`}</small></div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function Ribbons() {
  const t = await getTranslations("ribbons");
  const a = [t("pool"), t("join"), t("winners"), t("month"), t("markets")];
  const b = [t("join"), t("soon"), t("win"), t("month")];
  return (
    <Link className="ribbons" href="/championship" aria-label={t("join")}>
      <div className="ribbon r2" aria-hidden="true"><div className="ribbon-track">{[...a, ...a].map((x, i) => <span key={i}>{x}</span>)}</div></div>
      <div className="ribbon r1" aria-hidden="true"><div className="ribbon-track">{[...b, ...b, ...b].map((x, i) => <span key={i}>{x}</span>)}</div></div>
    </Link>
  );
}

const MARKETS = [
  { sym: "XAU/USD", bias: "bull", px: "4,128.40", ch: "+1.42%", up: true, seed: 21, base: 4080, vol: 10, drift: 0.42, lv: [["resistance", "4,165"], ["support", "4,092"], ["watch", "4,100–4,108"]], note: "xau" },
  { sym: "BTC/USD", bias: "flat", px: "96,240", ch: "−0.35%", up: false, seed: 8, base: 96000, vol: 420, drift: 0.5, lv: [["rangeHigh", "98,500"], ["rangeLow", "93,800"], ["watch", "94,000"]], note: "btc" },
  { sym: "USOIL", bias: "bear", px: "68.15", ch: "−1.10%", up: false, seed: 3, base: 70, vol: 0.35, drift: 0.58, lv: [["resistance", "69.40"], ["support", "67.20"], ["watch", "69.00–69.40"]], note: "oil" },
  { sym: "EUR/USD", bias: "bull", px: "1.0864", ch: "+0.22%", up: true, seed: 17, base: 1.082, vol: 0.0012, drift: 0.42, lv: [["resistance", "1.0905"], ["support", "1.0830"], ["watch", "1.0840"]], note: "eur" },
] as const;

export async function Markets({ asPage = false }: { asPage?: boolean }) {
  const [t, locale, real] = await Promise.all([getTranslations("markets"), getLocale(), latestStudies()]);
  const biasLabel = { bull: t("bullish"), bear: t("bearish"), flat: t("ranging") };
  const LEVEL_KEYS = ["resistance", "support", "watch", "rangeHigh", "rangeLow"];
  // Real admin-posted studies replace the sample cards once any exist.
  const cards = real.length
    ? real.map((r, i) => {
        const ch = Number(r.changePct);
        return { sym: r.symbol, bias: r.bias, px: r.price, ch: `${ch >= 0 ? "+" : "−"}${Math.abs(ch).toFixed(2)}%`, up: ch >= 0, seed: 7 + i * 13, base: 100, vol: 2, drift: r.bias === "bull" ? 0.42 : r.bias === "bear" ? 0.58 : 0.5,
          lv: r.levels.map((l) => [l.k, l.v] as const), noteText: locale === "ml" ? r.noteMl : r.noteEn };
      })
    : MARKETS.map((m) => ({ ...m, noteText: t(m.note) }));
  return (
    <section id="markets">
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">{t("kicker")}</span>
          {asPage ? <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("title")}</h1> : <h2>{t("title")}</h2>}
          <p className="lead">{t("lead")}</p>
        </div>
        <div className="mkts">
          {cards.map((m) => (
            <article className="panel mkt" key={m.sym}>
              <div className="mkt-top"><b>{m.sym}</b><span className={`bias ${m.bias}`}>{biasLabel[m.bias]}</span></div>
              <div className="px num">{m.px}<small className={m.up ? "up" : "down"}>{m.ch}</small></div>
              <CandleChart seed={m.seed} base={m.base} vol={m.vol} drift={m.drift} grid last />
              <div className="lv num">{m.lv.map(([k, v]) => <div key={k}><span>{LEVEL_KEYS.includes(k) ? t(k) : k}</span><b>{v}</b></div>)}</div>
              <p>{m.noteText}</p>
            </article>
          ))}
        </div>
        {!real.length && <p className="mkt-note"><span className="sample">{t("sample")}</span> <span>{t("note")}</span></p>}
      </div>
    </section>
  );
}

export async function Championship() {
  const t = await getTranslations("champ");
  const f = flags();
  return (
    <section id="championship" className="champ">
      <div className="wrap">
        <div className="sec-head center">
          <span className="kicker">{t("kicker")}</span>
          <h2>{t("title")}</h2>
          <span className="free-pop" aria-hidden="true">FREE</span>
          <p className="ml-tag">{t("tag")}</p>
        </div>
        <div className="champ-grid">
          <div className="panel champ-card">
            <div className="champ-top"><Trophy className="trophy" id="champ" /></div>
            <div>
              <div className="pool num gold-text">{usd(POOL_USD)}</div>
              <div className="pool-sub"><b>{t("sub")}</b><span>{t("poolMl")}</span></div>
            </div>
            <p>{t("body")}</p>
            <Countdown />
            {f.championshipJoin ? (
              <div className="cta-row" style={{ marginTop: 4 }}>
                <Link href="/championship/trade" className="btn btn-gold">{t("join")}<Arrow /></Link>
                <Link href="/championship#rules" className="btn btn-line">{t("rules")}</Link>
              </div>
            ) : (
              <div className="cta-row" style={{ marginTop: 4 }}>
                <span className="soon">{t("soon")}</span>
                <Link href="/championship#rules" className="btn btn-line">{t("rules")}</Link>
              </div>
            )}
          </div>
          <div className="panel board">
            <div className="board-head"><b>{t("board")}</b><span className="sample">{t("sample")}</span></div>
            {SAMPLE_BOARD.map((r, i) => (
              <div className="row" key={r.name}>
                <span className={`rk ${["g", "s", "b"][i] ?? ""}`}>{i + 1}</span>
                <span>{r.name}</span>
                <span className="roi num">+{r.roi}%</span>
                <span className="pz num">{usd(prizeFor(i + 1))}</span>
              </div>
            ))}
            <div className="board-foot"><span>{t("boardFoot")}</span><Link href="/championship/leaderboard">{t("allPrizes")}</Link></div>
          </div>
        </div>
        <p className="note" style={{ textAlign: "center" }}>{WINNERS} winners · {usd(POOL_USD)}</p>
      </div>
    </section>
  );
}

// Hidden unless FEATURE_BROKERS=true (legal gate).
export async function Brokers() {
  if (!flags().brokers) return null;
  const t = await getTranslations("brokers");
  const l = await siteLinks();
  const list = [
    { mark: "Ex", name: "Exness", sub: t("fxGoldCrypto"), href: l.exness },
    { mark: "V", name: "Vantage", sub: t("fxGoldIdx"), href: l.vantage },
  ];
  return (
    <section id="brokers" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="brokers-head">
          <div><span className="kicker">{t("kicker")}</span><h3>{t("title")}</h3></div>
          <p className="ml-tag">{t("tag")}</p>
        </div>
        <div className="brokers">
          {list.map((b) => (
            <div className="panel broker" key={b.name}>
              <span className="bmark">{b.mark}</span>
              <div className="name"><b>{b.name}</b><small>{b.sub}</small></div>
              <a href={b.href} {...ext(b.href)} rel="sponsored noopener noreferrer">{t("open")}</a>
            </div>
          ))}
        </div>
        <p className="note">{t("note")}</p>
      </div>
    </section>
  );
}

export async function Community() {
  const t = await getTranslations("community");
  const l = await siteLinks();
  return (
    <section id="community" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="sec-head center">
          <span className="kicker">{t("kicker")}</span>
          <h2>{t("title")}</h2>
          <p className="ml-tag">{t("tag")}</p>
        </div>
        <div className="socials">
          <a href={l.whatsapp} {...ext(l.whatsapp)} className="panel social wa"><span className="ico"><WhatsApp /></span><b>{t("waJoin")}</b><small>{t("wa")}</small><span className="go">{t("waGo")}</span></a>
          <a href={l.telegram} {...ext(l.telegram)} className="panel social"><span className="ico"><Telegram /></span><small>{t("tg")}</small><span className="go">{t("tgGo")}</span></a>
          <a href={l.youtube} {...ext(l.youtube)} className="panel social"><span className="ico"><YouTube /></span><small>{t("yt")}</small><span className="go">{t("ytGo")}</span></a>
          <a href={l.instagram} {...ext(l.instagram)} className="panel social"><span className="ico"><Instagram /></span><small>{t("ig")}</small><span className="go">{t("igGo")}</span></a>
        </div>
      </div>
    </section>
  );
}

export async function Faq({ asPage = false }: { asPage?: boolean }) {
  const t = await getTranslations("faq");
  return (
    <section id="faq" style={{ paddingTop: asPage ? undefined : 0 }}>
      <div className="wrap">
        <div className="sec-head center"><span className="kicker">FAQ</span>{asPage ? <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("title")}</h1> : <h2>{t("title")}</h2>}</div>
        <div className="faq">
          {[1, 2, 3, 4].map((i) => <details key={i}><summary>{t(`q${i}`)}</summary><p>{t(`a${i}`)}</p></details>)}
        </div>
      </div>
    </section>
  );
}

export async function Cta() {
  const t = await getTranslations("cta");
  const l = await siteLinks();
  return (
    <section id="join" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="cta-box">
          <span className="kicker">{t("kicker")}</span>
          <h2>{t("title")}</h2>
          <p className="ml-tag">{t("tag")}</p>
          <p className="lead">{t("lead")}</p>
          <div className="cta-row">
            <a href={l.telegram} {...ext(l.telegram)} className="btn btn-gold">{t("telegram")}<Arrow /></a>
            <Link href="/courses" className="btn btn-line">{t("roadmap")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function Risk({ asPage = false }: { asPage?: boolean }) {
  const t = await getTranslations("risk");
  return (
    <section id="risk" style={{ paddingTop: asPage ? undefined : 0 }}>
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">{t("kicker")}</span>
          {asPage ? <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("title")}</h1> : <h2>{t("title")}</h2>}
          <p className="lead">{t("lead")}</p>
        </div>
        <div className="alerts">
          {[1, 2].map((i) => (
            <div className="alert" role="note" key={i}>
              <span className="alert-ico" aria-hidden="true">!</span>
              <div><b>{t(`a${i}t`)}</b><p>{t(`a${i}p`)}</p></div>
            </div>
          ))}
        </div>
        <div className="risk-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <div className="panel" key={i}><h3>{t(`g${i}t`)}</h3><p>{t(`g${i}p`)}</p></div>)}
        </div>
        <p className="note">{t("note")}</p>
      </div>
    </section>
  );
}
