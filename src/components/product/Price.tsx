import { onSale, percentOff, rs } from "@/lib/format";

export function Price({ price, compare_at, className = "card__price" }: { price: number; compare_at: number | null; className?: string }) {
  const sale = onSale({ price, compare_at });
  return (
    <div className={className}>
      <b>{rs(price)}</b>
      {sale && <><s aria-label={`Was ${rs(compare_at)}`}>{rs(compare_at)}</s><span className="sr">{percentOff({ price, compare_at })}% off</span></>}
    </div>
  );
}
