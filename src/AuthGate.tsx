import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import App from "./App";
import { supabase, supabaseConfigured } from "./lib/supabase";

export default function AuthGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const authClient = supabase;

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    const client = supabase;
    client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const client = supabase;
    setBusy(true); setMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage(data.session ? "Account created. Welcome!" : "Check your email to confirm your account, then sign in.");
        if (data.session) setSession(data.session);
      } else if (mode === "reset") {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setMessage("If an account exists for that email, a password reset link has been sent.");
      } else {
        const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setSession(data.session);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="auth-loading">Opening your planner…</div>;
  if (!supabaseConfigured || !supabase) return <div className="auth-screen"><section className="auth-card"><div className="brand-mark auth-mark">ir</div><p className="eyebrow">SETUP REQUIRED</p><h1>Connect your planner</h1><p>Add the Supabase environment variables to your Vercel project before enabling customer sign-in.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code></section></div>;
  if (session) return <><div className="signed-in-bar"><span>Signed in as {session.user.email}</span><button onClick={() => void authClient?.auth.signOut()}>Sign out</button></div><App /></>;

  return <div className="auth-screen"><section className="auth-card">
    <div className="brand-mark auth-mark">ir</div>
    <div className="eyebrow">ITSREALUSA · YOUR FINANCIAL SPACE</div>
    <h1>{mode === "signup" ? "Create your account." : mode === "reset" ? "Reset your password." : "Welcome back."}</h1>
    <p>{mode === "signup" ? "A calmer way to plan your money starts here." : mode === "reset" ? "We'll email you a secure password reset link." : "Sign in to return to your personal budget."}</p>
    <form onSubmit={submit}>
      <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>
      {mode !== "reset" && <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required placeholder="At least 8 characters"/></label>}
      {message && <div className="auth-message" role="status">{message}</div>}
      <button className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
    </form>
    <div className="auth-links">
      {mode === "login" ? <><button onClick={() => {setMode("signup");setMessage("");}}>Create an account</button><button onClick={() => {setMode("reset");setMessage("");}}>Forgot password?</button></> : <button onClick={() => {setMode("login");setMessage("");}}>Back to sign in</button>}
    </div>
    <small>Your account is private. Your financial data is only accessible to you.</small>
  </section></div>;
}
