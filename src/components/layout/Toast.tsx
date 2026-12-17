"use client";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";

export function Toast() {
  const { toastText, toastOn } = useStore();
  return <div className={"toast" + (toastOn ? " on" : "")} role="status" aria-live="polite"><Icon name="sparkle" size={18} />{toastText}</div>;
}
