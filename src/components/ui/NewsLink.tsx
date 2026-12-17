"use client";
// Link to the newsletter box in the footer: scrolls there and puts the cursor in the email field.
import type { ReactNode } from "react";

export function NewsLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a className={className} href="#newsEmail" onClick={(e) => {
      const f = document.getElementById("newsEmail"); if (!f) return;
      e.preventDefault();
      f.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => f.focus({ preventScroll: true }), 450);
    }}>{children}</a>
  );
}
