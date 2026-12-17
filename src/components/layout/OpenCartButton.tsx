"use client";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";

export function OpenCartButton({ children, className = "ftr__btn" }: { children: ReactNode; className?: string }) {
  const { openCart } = useStore();
  return <button type="button" className={className} onClick={openCart}>{children}</button>;
}
