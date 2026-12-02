"use client";
import { useActionState } from "react";
import { placeOrder, saveKyc, type TradeState } from "@/app/[locale]/(site)/championship/actions";

const Msg = ({ s }: { s: TradeState }) =>
  s?.error ? <p className="flash" role="alert" style={{ background: "var(--bear-soft)", color: "var(--bear)" }}>{s.error}</p> : s?.ok ? <p className="flash" role="status">{s.ok}</p> : null;

export function OrderForm({ symbols, l }: { symbols: string[]; l: Record<"symbol" | "side" | "buy" | "sell" | "lots" | "sl" | "tp" | "place", string> }) {
  const [s, act, pending] = useActionState<TradeState, FormData>(placeOrder, null);
  return (
    <form action={act} className="form panel" style={{ padding: 22 }}>
      <label>{l.symbol}<select name="symbol">{symbols.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>{l.side}<select name="side"><option value="buy">{l.buy}</option><option value="sell">{l.sell}</option></select></label>
      <label>{l.lots}<input name="lots" type="number" min={0.01} max={2} step={0.01} defaultValue={0.1} required /></label>
      <label>{l.sl}<input name="sl" type="number" step="any" min={0} /></label>
      <label>{l.tp}<input name="tp" type="number" step="any" min={0} /></label>
      <button className="btn btn-gold" disabled={pending}>{l.place}</button>
      <Msg s={s} />
    </form>
  );
}

export function KycForm({ contestId, l }: { contestId: number; l: Record<"winner" | "kycName" | "pan" | "upi" | "save", string> }) {
  const [s, act, pending] = useActionState<TradeState, FormData>(saveKyc, null);
  return (
    <form action={act} className="form panel" style={{ padding: 22, marginTop: 20 }}>
      <p className="ml-tag" style={{ fontSize: 16 }}>{l.winner}</p>
      <input type="hidden" name="contestId" value={contestId} />
      <label>{l.kycName}<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label>{l.pan}<input name="pan" required pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" maxLength={10} style={{ textTransform: "uppercase" }} /></label>
      <label>{l.upi}<input name="upi" required maxLength={120} /></label>
      <button className="btn btn-gold" disabled={pending}>{l.save}</button>
      <Msg s={s} />
    </form>
  );
}
