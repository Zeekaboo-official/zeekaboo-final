"use client";
// Header: Menu button (opens the shop menu), logo, search, account and cart buttons, then the category bar.
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { CategoryNav } from "./CategoryNav";

export function Header() {
  const { boot, count, openCart, openMenu, menuOpen, bumpKey, ready } = useStore();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(path === "/shop" ? params.get("q") || "" : "");
  const [scrolled, setScrolled] = useState(false);
  const cartBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => { setQ(path === "/shop" ? params.get("q") || "" : ""); }, [path, params]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!bumpKey || !cartBtn.current || !cartBtn.current.animate) return;
    cartBtn.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }], { duration: 360, easing: "cubic-bezier(.34,1.56,.64,1)" });
  }, [bumpKey]);

  return (
    <header className={"hdr" + (scrolled ? " is-scrolled" : "")}>
      <div className="wrap hdr__row">
        <button className="hdr__menu" type="button" onClick={openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="shopmenu">
          <Icon name="menu" size={22} weight={2.6} /><span>Menu</span>
        </button>
        <a className="hdr__logo" href="/" aria-label={`${boot.settings.storeName} home`}>
          <img src="/assets/images/logo.svg" alt={boot.settings.storeName} width={190} height={50} fetchPriority="high" />
        </a>
        <form className="hdr__search" role="search" action="/shop" method="get">
          <label className="sr" htmlFor="q">Search toys</label>
          <Icon name="search" size={19} weight={2.6} className="hdr__search-ic" />
          <input id="q" name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={SITE.searchPlaceholder} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="hdr__search-go">Search</button>
        </form>
        <div className="hdr__icons">
          <a className="iconbtn iconbtn--plain" href="/account" aria-label="My account" title="My account"><Icon name="user" /></a>
          <button ref={cartBtn} className="iconbtn hdr__cart" type="button" onClick={openCart} aria-label={`Open cart${ready && count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`} style={{ ["--ic" as string]: "var(--pink)" }}>
            <Icon name="bag" weight={2.4} />
            {ready && count > 0 && <span className="hdr__count">{count > 99 ? "99+" : count}</span>}
          </button>
        </div>
      </div>
      <CategoryNav />
    </header>
  );
}
