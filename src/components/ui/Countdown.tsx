"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { START_UTC, END_UTC } from "@/lib/championship";

const pad = (n: number) => String(n).padStart(2, "0");

// Counts down to the championship start, then to its end.
export function Countdown() {
  const t = useTranslations("champ");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const n = now ?? START_UTC; // stable SSR markup (zeros) until mounted
  const target = n < START_UTC ? START_UTC : END_UTC;
  const label = n < START_UTC ? t("startsIn") : n < END_UTC ? t("endsIn") : t("ended");
  let s = now === null ? 0 : Math.max(0, Math.floor((target - n) / 1000));
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60); s %= 60;

  return (
    <div className="cd-block">
      <span className="cd-label" id="cdLabel">{label}</span>
      <div className="countdown num" aria-labelledby="cdLabel">
        <div><b>{pad(d)}</b><small>{t("days")}</small></div>
        <div><b>{pad(h)}</b><small>{t("hours")}</small></div>
        <div><b>{pad(m)}</b><small>{t("mins")}</small></div>
        <div><b>{pad(s)}</b><small>{t("secs")}</small></div>
      </div>
    </div>
  );
}
