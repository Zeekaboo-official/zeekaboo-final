"use client";
// Shared parts of the account pages: the message box, the "safe next page" rule and the email-code (OTP) step.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ShopError } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";

// Only go back to pages on this website after logging in
export const safeNext = (n: string | null) => (n && /^\/[a-z]/i.test(n) && !n.startsWith("//") ? n : "/account");
export const nextQuery = (n: string | null) => (n ? "?next=" + encodeURIComponent(n) : "");
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const errText = (e: unknown) => (e instanceof ShopError ? e.message : "Something went wrong. Please try again.");

export type Msg = { ok: boolean; text: string } | null;
export function MsgBox({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <div className={"notice " + (msg.ok ? "notice--ok" : "notice--err")} role={msg.ok ? "status" : "alert"}><Icon name={msg.ok ? "check" : "alert"} size={18} /><p>{msg.text}</p></div>;
}

export function Field({ id, label, hint, ...props }: { id: string; label: ReactNode; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? id + "-hint" : undefined} {...props} />
      {hint && <p className="hint" id={id + "-hint"}>{hint}</p>}
    </div>
  );
}

export function SubmitButton({ busy, label, busyLabel }: { busy: boolean; label: string; busyLabel: string }) {
  return <button className={"btn btn--pink btn--block btn--lg" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>{busy ? busyLabel : label}</button>;
}

// "We sent a 6-digit code to …": code box, Verify, and "Send a new code" (after 60 seconds)
export function CodeStep({ email, verify, resend, back }: { email: string; verify(code: string): Promise<void>; resend(): Promise<{ resendIn?: number } | unknown>; back?: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(60);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) { setMsg({ ok: false, text: "Please enter the 6-digit code from the email." }); return; }
    setBusy(true);
    try { await verify(code); } catch (err) { setMsg({ ok: false, text: errText(err) }); input.current?.select(); setBusy(false); }
  }
  async function again() {
    try {
      const r = (await resend()) as { resendIn?: number } | undefined;
      setMsg({ ok: true, text: "A new code is on its way. Only the newest code works." }); setCode(""); input.current?.focus();
      setLeft((r && r.resendIn) || 60);
    } catch (err) { setMsg({ ok: false, text: errText(err) }); }
  }
  return (
    <form onSubmit={submit} noValidate>
      <p className="otp-sent"><Icon name="mail" size={20} />We sent a 6-digit code to <b>{email}</b>. It works for 10 minutes. Check your spam folder if you can&apos;t see it.</p>
      <div className="field"><label htmlFor="otpCode">6-digit code</label>
        <input ref={input} id="otpCode" className="otp-in" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} /></div>
      <SubmitButton busy={busy} label="Verify" busyLabel="Checking…" />
      <div className="authbox__msg" aria-live="polite"><MsgBox msg={msg} /></div>
      <p className="otp-more">
        <button type="button" className="linkbtn" onClick={again} disabled={left > 0}>Send a new code</button>{left > 0 && <span> (in {left} s)</span>}
        {back && <button type="button" className="linkbtn" onClick={back}>Use a different email</button>}
      </p>
    </form>
  );
}
