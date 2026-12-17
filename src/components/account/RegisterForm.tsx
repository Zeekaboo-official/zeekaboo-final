"use client";
// Create an account. With email codes switched on, a code is sent first and the account is made when it is entered.
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { useBoot, useStore } from "@/lib/store";
import { CodeStep, EMAIL, errText, Field, MsgBox, nextQuery, safeNext, SubmitButton, type Msg } from "./shared";

export function RegisterForm() {
  const boot = useBoot();
  const { toast } = useStore();
  const router = useRouter();
  const { resync } = useLists();
  const next = useSearchParams().get("next");
  const [v, setV] = useState({ name: "", email: "", phone: "", password: "" });
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  const [codeFor, setCodeFor] = useState("");
  const done = () => { resync(); router.replace(safeNext(next)); router.refresh(); };

  useEffect(() => { api<{ customer: unknown }>("/account/me").then((m) => { if (m.customer) router.replace(safeNext(next)); }).catch(() => {}); }, [router, next]);

  const body = () => ({ name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), password: v.password });
  const start = () => api<{ email: string; resendIn?: number }>("/account/register/start", { method: "POST", body: body() });
  async function submit(e: FormEvent) {
    e.preventDefault();
    const b = body();
    if (b.name.length < 2) return setMsg({ ok: false, text: "Please enter your name." });
    if (!EMAIL.test(b.email)) return setMsg({ ok: false, text: "Please enter a valid email address." });
    if (b.password.length < 8) return setMsg({ ok: false, text: "Password must be at least 8 characters." });
    setBusy(true); setMsg(null);
    try {
      if (!boot.otp) { await api("/account/register", { method: "POST", body: b }); done(); return; }
      const r = await start(); setCodeFor(r.email); setBusy(false);
    } catch (err) { setMsg({ ok: false, text: errText(err) }); setBusy(false); }
  }

  if (codeFor) return (<>
    <h2 className="authbox__sub">Confirm your email</h2>
    <CodeStep email={codeFor} resend={start} back={() => { setCodeFor(""); router.replace("/register" + nextQuery(next)); }}
      verify={async (code) => { await api("/account/register/verify", { method: "POST", body: { email: codeFor, code } }); toast("Welcome to Zeekaboo! Your account is ready."); done(); }} />
  </>);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <>
      <form onSubmit={submit} noValidate>
        <Field id="rName" label="Full name" autoComplete="name" required maxLength={80} value={v.name} onChange={set("name")} />
        <Field id="rEmail" label="Email" type="email" autoComplete="email" required maxLength={160} value={v.email} onChange={set("email")} />
        <Field id="rPhone" label={<>Mobile number <span className="opt">(optional)</span></>} type="tel" inputMode="tel" placeholder="03xx xxxxxxx" autoComplete="tel" value={v.phone} onChange={set("phone")} />
        <Field id="rPass" label="Password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={v.password} onChange={set("password")} />
        <SubmitButton busy={busy} label="Create account" busyLabel={boot.otp ? "Sending your code…" : "Creating your account…"} />
      </form>
      <div className="authbox__msg"><MsgBox msg={msg} /></div>
      <p className="authbox__links"><span>Already have an account? <a href={"/login" + nextQuery(next)}>Log in</a></span></p>
    </>
  );
}
