"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const destination = params.get("next");
  const next = destination?.startsWith("/") && !destination.startsWith("//") && !destination.includes("\\") ? destination : "/workspace";
  const [mode, setMode] = useState<"sign-in" | "register">(params.get("mode") === "register" ? "register" : "sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(params.get("confirmation") === "check" ? "Try signing in with your email and password. If your email is still unconfirmed, open the latest confirmation link." : null);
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
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: new URL("/auth/confirm", window.location.origin).href },
        });
        if (error) {
          setMessage(error.message);
          return;
        }
        if (!data.session) {
          setMessage("Check your inbox for a confirmation link, then sign in.");
          setMode("sign-in");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setMessage(error.message === "Invalid login credentials" ? "That email and password did not match." : error.message);
          return;
        }
      }
      router.push(next);
      router.refresh();
    } catch {
      setMessage("Could not reach the account service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-sheet space-y-5" onSubmit={submit}>
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-semibold text-[#2B1C12]">
          {mode === "sign-in" ? "Sign in to GeoScope" : "Create a GeoScope account"}
        </h1>
        <p className="text-sm text-[#6B5344]">
          Save assessments, compare sites side by side, or list a local business.
        </p>
      </div>

      <div className="grid grid-cols-2 rounded-xl bg-[#E7DCCB] p-1">
        <button
          type="button"
          onClick={() => setMode("sign-in")}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
            mode === "sign-in" ? "bg-[#FFFFFF] text-[#2B1C12] shadow-xs" : "text-[#6B5344]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
            mode === "register" ? "bg-[#FFFFFF] text-[#2B1C12] shadow-xs" : "text-[#6B5344]"
          }`}
        >
          Register
        </button>
      </div>

      <div className="space-y-3.5">
        {mode === "register" ? (
          <div>
            <label htmlFor="name" className="block text-xs font-semibold text-[#2B1C12] mb-1">Full name</label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#2B1C12]"
            />
          </div>
        ) : null}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-[#2B1C12] mb-1">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#2B1C12]"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-[#2B1C12] mb-1">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            className="w-full rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#2B1C12]"
          />
        </div>
      </div>

      <button className="btn block" type="submit" disabled={busy}>
        {busy ? "Working…" : mode === "sign-in" ? "Sign in" : "Create account"}
      </button>

      {message ? (
        <p className="status" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
