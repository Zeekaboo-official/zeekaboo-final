"use client";
// Forgot password (sends a reset link) and Reset password (the link from the email: /reset-password?token=…)
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { EMAIL, errText, Field, MsgBox, SubmitButton, type Msg } from "./shared";

export function ForgotForm() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setMsg({ ok: false, text: "Please enter a valid email address." });
    setBusy(true);
    try { const r = await api<{ message: string }>("/account/forgot-password", { method: "POST", body: { email: email.trim() } }); setMsg({ ok: true, text: r.message }); }
    catch (err) { setMsg({ ok: false, text: errText(err) }); }
    setBusy(false);
  }
  return (
    <>
      <form onSubmit={submit} noValidate>
        <Field id="fEmail" label="Email" type="email" autoComplete="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} />
        <SubmitButton busy={busy} label="Send reset link" busyLabel="Sending…" />
      </form>
      <div className="authbox__msg"><MsgBox msg={msg} /></div>
      <p className="authbox__links"><a href="/login">Back to log in</a></p>
    </>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") || "";
  const router = useRouter();
  const { toast } = useStore();
  const [p1, setP1] = useState(""); const [p2, setP2] = useState("");
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  if (!token) return (
    <>
      <div className="notice notice--warn"><p>This reset link is missing its code. Please open the link from your email again, or ask for a new one.</p></div>
      <a className="btn btn--pink btn--block" href="/forgot-password">Get a new link</a>
    </>
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (p1.length < 8) return setMsg({ ok: false, text: "Password must be at least 8 characters." });
    if (p1 !== p2) return setMsg({ ok: false, text: "The two passwords are not the same." });
    setBusy(true);
    try { await api("/account/reset-password", { method: "POST", body: { token, password: p1 } }); toast("Password changed"); router.replace("/account"); }
    catch (err) { setMsg({ ok: false, text: errText(err) }); setBusy(false); }
  }
  return (
    <>
      <form onSubmit={submit} noValidate>
        <Field id="p1" label="New password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={p1} onChange={(e) => setP1(e.target.value)} />
        <Field id="p2" label="New password again" type="password" autoComplete="new-password" required value={p2} onChange={(e) => setP2(e.target.value)} />
        <SubmitButton busy={busy} label="Save new password" busyLabel="Saving…" />
      </form>
      <div className="authbox__msg"><MsgBox msg={msg} /></div>
    </>
  );
}
