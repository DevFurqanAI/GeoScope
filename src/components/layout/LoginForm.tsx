"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/workspace";
  const [mode, setMode] = useState<"sign-in" | "register">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage("Sign-in is not configured. Add the Supabase URL and anon key, then apply the database migration.");
      return;
    }
    setBusy(true);
    setMessage(null);
    if (mode === "register") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      });
      if (error) {
        setMessage(error.message);
        setBusy(false);
        return;
      }
      if (data.user) {
        await supabase.from("profiles").insert({ id: data.user.id, full_name: name });
      }
      if (!data.session) {
        setMessage("Account created. Confirm the email if your project requires it, then sign in.");
        setMode("sign-in");
        setBusy(false);
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message === "Invalid login credentials" ? "That email and password did not match." : error.message);
        setBusy(false);
        return;
      }
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form className="stack auth-sheet" onSubmit={submit}>
      <h1>{mode === "sign-in" ? "Sign in" : "Create an account"}</h1>
      <p>Use the email and password for this GeoScope project. There is no social login and no payment step.</p>
      <div className="choices purpose">
        <button className={mode === "sign-in" ? "btn" : "btn secondary"} type="button" onClick={() => setMode("sign-in")}>Sign in</button>
        <button className={mode === "register" ? "btn" : "btn secondary"} type="button" onClick={() => setMode("register")}>Register</button>
      </div>
      {mode === "register" ? (
        <>
          <label htmlFor="name">Full name</label>
          <input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
        </>
      ) : null}
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
      <label htmlFor="password">Password</label>
      <input id="password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} />
      <button className="btn" type="submit" disabled={busy}>{busy ? "Working…" : mode === "sign-in" ? "Sign in" : "Create account"}</button>
      {message ? <p className="status" role="status">{message}</p> : null}
    </form>
  );
}
