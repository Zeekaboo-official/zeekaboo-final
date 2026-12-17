"use client";
// Log in with email and password, or (when email codes are switched on) with a 6-digit code sent by email.
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { useBoot } from "@/lib/store";
import { CodeStep, EMAIL, errText, Field, MsgBox, nextQuery, safeNext, SubmitButton, type Msg } from "./shared";

export function LoginForm() {
  const boot = useBoot();
  const router = useRouter();
  const { resync } = useLists();
  const sp = useSearchParams();
  const next = sp.get("next");
  const done = () => { resync(); router.replace(safeNext(next)); router.refresh(); };
  const [mode, setMode] = useState<"password" | "code" | "verify">("password");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);

  // Already logged in: go straight on
  useEffect(() => { api<{ customer: unknown }>("/account/me").then((m) => { if (m.customer) router.replace(safeNext(next)); }).catch(() => {}); }, [router, next]);

  async function login(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) { setMsg({ ok: false, text: "Please enter your email and password." }); return; }
    setBusy(true); setMsg(null);
    try { await api("/account/login", { method: "POST", body: { email: email.trim(), password } }); done(); }
    catch (err) { setMsg({ ok: false, text: errText(err) }); setBusy(false); }
  }
  const ask = () => api("/account/login/code", { method: "POST", body: { email: email.trim() } });
  async function sendCode(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) { setMsg({ ok: false, text: "Please enter a valid email address." }); return; }
    setBusy(true); setMsg(null);
    try { await ask(); setMode("verify"); } catch (err) { setMsg({ ok: false, text: errText(err) }); }
    setBusy(false);
  }

  if (mode === "verify") return (
    <CodeStep email={email.trim()} resend={ask} back={() => { setMode("code"); setMsg(null); }}
      verify={async (code) => { await api("/account/login/code/verify", { method: "POST", body: { email: email.trim(), code } }); done(); }} />
  );

  return (
    <>
      {mode === "password" ? (
        <form onSubmit={login} noValidate>
          <Field id="lEmail" label="Email" type="email" autoComplete="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field id="lPass" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <SubmitButton busy={busy} label="Log in" busyLabel="Logging in…" />
        </form>
      ) : (
        <form onSubmit={sendCode} noValidate>
          <Field id="cEmail" label="Email" type="email" autoComplete="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          <SubmitButton busy={busy} label="Send me a code" busyLabel="Sending…" />
        </form>
      )}
      <div className="authbox__msg"><MsgBox msg={msg} /></div>
      {boot.otp && mode === "password" && <p className="authbox__alt"><button type="button" className="linkbtn" onClick={() => { setMode("code"); setMsg(null); }}>Log in with an email code instead</button></p>}
      <p className="authbox__links"><a href="/forgot-password">Forgot your password?</a><a href={"/register" + nextQuery(next)}>Create an account</a></p>
      <p className="authbox__note">No account? You can still <a href="/checkout">check out as a guest</a>.</p>
    </>
  );
}
