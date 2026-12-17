"use client";
// Heart button: save a toy to the wish list (or remove it). Shown on product cards and the product page.
import { useLists } from "@/lib/lists";
import { Icon } from "@/components/ui/Icon";

export function WishButton({ p, className = "wish", withText = false }: { p: { id: number; name: string }; className?: string; withText?: boolean }) {
  const { isWished, toggleWish, wish } = useLists();
  const on = isWished(p.id) || wish.includes(p.id);
  return (
    <button type="button" className={className + (on ? " is-on" : "")} aria-pressed={on} onClick={() => toggleWish(p)}
      aria-label={withText ? undefined : on ? `Remove ${p.name} from your wish list` : `Save ${p.name} to your wish list`}
      title={on ? "In your wish list" : "Save to wish list"}>
      <Icon name="heart" size={withText ? 20 : 18} weight={2.4} fill={on ? "currentColor" : "none"} />
      {withText && <span>{on ? "In your wish list" : "Save to wish list"}</span>}
    </button>
  );
}
