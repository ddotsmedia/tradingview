"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

// Theme customizer (saved per browser in localStorage; applied to the .ad root before paint by the layout script).
export type Prefs = { theme: "system" | "light" | "dark"; accent: string; side: "dark" | "light"; density: "comfortable" | "compact"; collapsed: boolean };
export const DEFAULTS: Prefs = { theme: "system", accent: "indigo", side: "dark", density: "comfortable", collapsed: false };
export const KEY = "tr-admin-ui";
const ACCENTS: [string, string][] = [["indigo", "#5B5BF5"], ["blue", "#2563EB"], ["violet", "#7C3AED"], ["emerald", "#047857"], ["rose", "#E11D48"]];

export function readPrefs(): Prefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULTS; }
}
export function applyPrefs(p: Prefs) {
  const el = document.querySelector<HTMLElement>(".ad");
  if (!el) return;
  el.dataset.theme = p.theme; el.dataset.accent = p.accent; el.dataset.side = p.side; el.dataset.density = p.density;
  if (p.collapsed) el.dataset.collapsed = ""; else delete el.dataset.collapsed;
}
export function savePrefs(p: Prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: still applied for this visit */ }
  applyPrefs(p);
}

export function usePrefs() {
  const [p, setP] = useState<Prefs>(DEFAULTS);
  useEffect(() => setP(readPrefs()), []);
  const set = (patch: Partial<Prefs>) => setP((cur) => { const n = { ...cur, ...patch }; savePrefs(n); return n; });
  return [p, set] as const;
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="ad-choice" aria-pressed={on} onClick={onClick}>{children}</button>;
}

export function Customizer({ prefs, set, onClose }: { prefs: Prefs; set: (p: Partial<Prefs>) => void; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <button className="ad-scrim" style={{ display: "block", zIndex: 65 }} aria-label="Close customizer" onClick={onClose} />
      <aside className="ad-drawer" role="dialog" aria-label="Customize admin">
        <header><h2>Customize</h2><button className="ad-icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" size={16} /></button></header>
        <div className="ad-drawer-b">
          <div className="ad-opt"><p>Theme</p>
            <div className="ad-choices">
              {([["light", "Light", "sun"], ["dark", "Dark", "moon"], ["system", "System", "monitor"]] as const).map(([v, l, i]) => (
                <Choice key={v} on={prefs.theme === v} onClick={() => set({ theme: v })}><Icon name={i} size={18} />{l}</Choice>
              ))}
            </div>
          </div>
          <div className="ad-opt"><p>Accent colour</p>
            <div className="ad-swatches">{ACCENTS.map(([v, c]) => <button key={v} type="button" className="ad-swatch" style={{ background: c }} aria-label={v} aria-pressed={prefs.accent === v} onClick={() => set({ accent: v })} />)}</div>
          </div>
          <div className="ad-opt"><p>Sidebar</p>
            <div className="ad-choices two">
              {([["dark", "Dark", "#0F1222"], ["light", "Light", "#FFFFFF"]] as const).map(([v, l, c]) => (
                <Choice key={v} on={prefs.side === v} onClick={() => set({ side: v })}><span className="ad-prev"><span style={{ background: c }} /><span style={{ background: "var(--ad-bg)" }} /></span>{l}</Choice>
              ))}
            </div>
            <div className="ad-choices two" style={{ marginTop: 8 }}>
              <Choice on={!prefs.collapsed} onClick={() => set({ collapsed: false })}>Expanded</Choice>
              <Choice on={prefs.collapsed} onClick={() => set({ collapsed: true })}>Icons only</Choice>
            </div>
          </div>
          <div className="ad-opt"><p>Density</p>
            <div className="ad-choices two">
              <Choice on={prefs.density === "comfortable"} onClick={() => set({ density: "comfortable" })}>Comfortable</Choice>
              <Choice on={prefs.density === "compact"} onClick={() => set({ density: "compact" })}>Compact</Choice>
            </div>
          </div>
          <button type="button" className="btn btn-line btn-sm" onClick={() => set(DEFAULTS)}>Reset to defaults</button>
        </div>
      </aside>
    </>
  );
}
