"use client";
// Side panel (shop menu, cart): slides in, keeps keyboard focus inside while open, closes with Escape or a tap
// outside, and returns focus to the button that opened it.
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export function Drawer({ id, open, onClose, side = "right", label, title, children, footer }:
  { id: string; open: boolean; onClose(): void; side?: "left" | "right"; label: string; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    document.documentElement.classList.add("locked");
    const el = panel.current;
    requestAnimationFrame(() => el?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("locked");
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, [open, onClose]);

  return (
    <>
      <div className={"scrim" + (open ? " on" : "")} onClick={onClose} aria-hidden="true" />
      <aside ref={panel} id={id} className={`drawer drawer--${side}` + (open ? " on" : "")} role="dialog" aria-modal="true" aria-label={label} aria-hidden={!open} inert={!open}>
        <div className="drawer__hd">
          {title}
          <button className="drawer__x" type="button" onClick={onClose} aria-label={`Close ${label.toLowerCase()}`} data-autofocus><Icon name="close" size={20} weight={2.6} /></button>
        </div>
        <div className="drawer__body">{children}</div>
        {footer && <div className="drawer__ft">{footer}</div>}
      </aside>
    </>
  );
}
