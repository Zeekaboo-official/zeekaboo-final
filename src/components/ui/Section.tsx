// A home / content section with its heading row (kicker, title, text, button).
import type { ReactNode } from "react";

export function Section({ id, kicker, title, text, action, className = "section", children, band }:
  { id: string; kicker?: string; title: ReactNode; text?: ReactNode; action?: ReactNode; className?: string; children: ReactNode; band?: string }) {
  return (
    <section className={band ? `band band--${band} ${className}` : className} aria-labelledby={id}>
      <div className="wrap">
        <div className="sechead reveal">
          <div>{kicker && <span className="kicker">{kicker}</span>}<h2 id={id}>{title}</h2>{text && <p>{text}</p>}</div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
