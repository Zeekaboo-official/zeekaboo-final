"use client";
// "Frequently bought together": only shown when real orders had this toy together with others (the server works it
// out from orders that were not cancelled). Tick the toys you want and add them to the cart in one go.
import { useState } from "react";
import type { Product } from "@/lib/types";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tint } from "@/lib/art";
import { useStore } from "@/lib/store";
import { Art } from "@/components/ui/Art";
import { Icon } from "@/components/ui/Icon";

export function BoughtTogether({ p, items }: { p: Product; items: Product[] }) {
  const { add, toast } = useStore();
  const all = [p, ...items].filter((x) => x.stock > 0);
  const [on, setOn] = useState<number[]>(all.map((x) => x.id));
  if (all.length < 2) return null;
  const chosen = all.filter((x) => on.includes(x.id));
  const total = chosen.reduce((s, x) => s + x.price, 0);
  return (
    <section className="fbt" aria-labelledby="fbtH">
      <h2 id="fbtH">Frequently bought together</h2>
      <div className="fbt__row">
        {all.map((x, i) => (
          <div key={x.id} className="fbt__item">
            {i > 0 && <span className="fbt__plus" aria-hidden="true"><Icon name="plus" size={18} weight={3} /></span>}
            <label className={"fbt__card" + (on.includes(x.id) ? " is-on" : "")}>
              <input type="checkbox" checked={on.includes(x.id)} onChange={() => setOn(on.includes(x.id) ? on.filter((y) => y !== x.id) : [...on, x.id])} />
              <span className="fbt__pic" style={{ ["--tint" as string]: x.images[0] ? "#fff" : tint(x.color) }}>{x.images[0] ? <img src={x.images[0].small} alt="" loading="lazy" width={120} height={120} /> : <Art name={x.art} color={x.color} />}</span>
              <span className="fbt__name">{i === 0 ? <b>This toy: </b> : null}{i === 0 ? x.name : <a href={url.product(x.slug)}>{x.name}</a>}</span>
              <b className="fbt__price">{rs(x.price)}</b>
            </label>
          </div>
        ))}
      </div>
      <div className="fbt__go">
        <span>Total for {chosen.length} toy{chosen.length === 1 ? "" : "s"}: <b>{rs(total)}</b></span>
        <button className="btn btn--pink" type="button" disabled={!chosen.length} onClick={() => { chosen.forEach((x) => add(x, 1)); toast(`${chosen.length} toy${chosen.length === 1 ? "" : "s"} added to cart`); }}>
          <Icon name="bag" size={18} weight={2.4} />Add {chosen.length === all.length ? "all" : "selected"} to cart
        </button>
      </div>
    </section>
  );
}
