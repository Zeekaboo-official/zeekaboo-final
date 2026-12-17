"use client";
// Shop menu (Menu button left of the logo): every category, each opening to its types (subcategories) and age groups;
// shop by age; brands; offers; help.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { SITE } from "@/lib/site";
import { url } from "@/lib/addresses";
import { AGES, AGE_LONG } from "@/lib/format";
import { tint } from "@/lib/art";
import { Art } from "@/components/ui/Art";
import { Icon } from "@/components/ui/Icon";
import { Drawer } from "./Drawer";

export function MenuDrawer() {
  const { boot, menuOpen, closeMenu } = useStore();
  const path = usePathname();
  const here = path.startsWith("/category/") ? decodeURIComponent(path.split("/")[2] || "") : "";
  const [openCat, setOpenCat] = useState<string>(here);
  useEffect(() => { setOpenCat(here); }, [here]);
  // close after following a link
  const onClick = (e: React.MouseEvent) => { if ((e.target as Element).closest("a")) closeMenu(); };

  return (
    <Drawer id="shopmenu" open={menuOpen} onClose={closeMenu} side="left" label="Shop menu"
      title={<a className="drawer__logo" href="/" aria-label={`${boot.settings.storeName} home`}><img src="/assets/images/logo.svg" alt="" width={150} height={40} /></a>}>
      <div onClick={onClick}>
        <h2 className="mm__h">Shop by category</h2>
        <ul className="mm__cats">
          <li><div className="mm__row"><a href="/shop"><span className="mm__ic" style={{ ["--tint" as string]: tint("ink") }}><Art name={SITE.allToysLink.art} color="pink" /></span><span className="mm__name">{SITE.allToysLink.name}</span></a></div></li>
          {boot.categories.map((c, i) => {
            const isOpen = openCat === c.slug;
            return (
              <li key={c.slug} className={here === c.slug ? "is-here" : ""}>
                <div className="mm__row">
                  <a href={url.category(c.slug)}>
                    <span className="mm__ic" style={{ ["--tint" as string]: tint(c.color) }}><Art name={c.art} color={c.color} /></span>
                    <span className="mm__name">{c.name}</span>{c.count > 0 && <span className="mm__count">{c.count}</span>}
                  </a>
                  {(c.ages.length > 0 || (c.subs && c.subs.length > 0)) && (
                    <button className="mm__more" type="button" aria-expanded={isOpen} aria-controls={`mmsub${i}`} aria-label={`Show types and age groups in ${c.name}`} onClick={() => setOpenCat(isOpen ? "" : c.slug)}>
                      <Icon name="chevD" size={18} weight={3} />
                    </button>
                  )}
                </div>
                {(c.ages.length > 0 || (c.subs && c.subs.length > 0)) && (
                  <ul className="mm__sub" id={`mmsub${i}`} hidden={!isOpen}>
                    <li><a href={url.category(c.slug)}>All {c.name}</a></li>
                    {(c.subs || []).map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`}>{x.name}</a></li>)}
                    {c.ages.map((a) => <li key={a} className="mm__age"><a href={`${url.category(c.slug)}?age=${encodeURIComponent(a)}`}>{AGE_LONG[a] || a + " years"}</a></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <h2 className="mm__h">Shop by age</h2>
        <div className="mm__ages">
          {AGES.map((a) => <a key={a.id} href={`/shop?age=${encodeURIComponent(a.id)}`} className={`age--${a.c}`}><b>{a.id}</b><span>{a.label}</span></a>)}
        </div>
        {boot.brands && boot.brands.length > 0 && <>
          <h2 className="mm__h">Brands</h2>
          <ul className="mm__links mm__links--cols">
            {boot.brands.slice(0, 12).map((b) => <li key={b.slug}><a href={url.brand(b.slug)}>{b.name}</a></li>)}
          </ul>
        </>}
        <h2 className="mm__h">Offers</h2>
        <ul className="mm__links">
          <li><a href="/wishlist">My wish list</a></li>
          <li><a href="/shop?type=new&sort=new">New arrivals</a></li>
          <li><a href="/shop?type=sale">On sale</a></li>
          <li><a href="/shop?type=featured">Top picks</a></li>
        </ul>
        <h2 className="mm__h">Help</h2>
        <ul className="mm__links">
          <li><a href="/track-order">Track your order</a></li>
          <li><a href="/contact">Visit our store</a></li>
          <li><a href="/account">My account</a></li>
          <li><a href="/contact">Contact us</a></li>
        </ul>
      </div>
    </Drawer>
  );
}
