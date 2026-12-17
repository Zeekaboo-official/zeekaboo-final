"use client";
// Tabs on the product page (Description, Specifications, Reviews, Shipping & returns). Every panel is in the page's
// HTML (search engines and screen readers get all of it); only the chosen one is shown. Arrow keys move between tabs,
// and a link to #reviews (e.g. the stars under the title) opens the Reviews tab.
import { useEffect, useRef, useState, type ReactNode } from "react";

export function ProductTabs({ tabs }: { tabs: { id: string; label: ReactNode; content: ReactNode }[] }) {
  const [cur, setCur] = useState(tabs[0]?.id);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (tabs.some((t) => t.id === h)) { setCur(h); requestAnimationFrame(() => document.getElementById("tabs")?.scrollIntoView({ behavior: "smooth", block: "start" })); }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  const onKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === cur);
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    if (n < 0) return;
    e.preventDefault(); setCur(tabs[n].id);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[n]?.focus();
  };

  return (
    <div className="ptabs" id="tabs">
      <div className="ptabs__list" role="tablist" aria-label="Product information" ref={list} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={cur === t.id} aria-controls={`panel-${t.id}`}
            tabIndex={cur === t.id ? 0 : -1} onClick={() => setCur(t.id)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={cur !== t.id} className="ptabs__panel" tabIndex={0}>
          {/* anchor so links to #reviews etc. land here */}
          <span id={t.id} className="ptabs__anchor" />
          {t.content}
        </div>
      ))}
    </div>
  );
}
