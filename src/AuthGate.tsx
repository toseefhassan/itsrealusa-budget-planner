import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import App from "./App";
import { supabase, supabaseConfigured } from "./lib/supabase";

export default function AuthGate() {
 const [session,setSession]=useState<Session|null>(null);
 const [loading,setLoading]=useState(true);
 const [mode,setMode]=useState<"login"|"signup"|"reset">("login");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [showPassword,setShowPassword]=useState(false);
 const [code,setCode]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [activated,setActivated]=useState(false);
 const [checking,setChecking]=useState(false);
 const client=supabase;

 useEffect(()=>{
  if(!client){setLoading(false);return;}
  let alive=true;
  client.auth.getSession().then(async({data})=>{
   if(!alive)return;
   setSession(data.session);
   if(data.session){if(!navigator.onLine){if(alive){setActivated(false);setMessage("An internet connection is required to verify your purchase and open the online planner.");}}else{const {data:ent,error}=await client.from("entitlements").select("status").eq("user_id",data.session.user.id).eq("status","active").maybeSingle();if(alive){setActivated(!error&&Boolean(ent));if(error)setMessage("Could not verify your purchase entitlement. Please try again.");}}}
   if(alive)setLoading(false);
  }).catch((error)=>{if(alive){setMessage(error instanceof Error?error.message:"Could not restore your sign-in session. Please refresh and try again.");setLoading(false);}});
  const {data:{subscription}}=client.auth.onAuthStateChange((event,next)=>{setSession(next);if(!next){setActivated(false);setChecking(false);setLoading(false);return;}if(event!=="SIGNED_IN")return;if(!navigator.onLine){setActivated(false);setMessage("An internet connection is required to verify your purchase and open the online planner.");setChecking(false);return;}setChecking(true);setTimeout(()=>{void client.from("entitlements").select("status").eq("user_id",next.user.id).eq("status","active").maybeSingle().then(({data,error})=>{if(!error){setActivated(Boolean(data));if(!data)setMessage("This account does not have an active purchase entitlement.");}else{setActivated(false);setMessage("Could not verify your purchase entitlement. Please try again.");}setChecking(false);});},0);});
  return()=>{alive=false;subscription.unsubscribe();};
 },[client]);

 async function submit(e:FormEvent){
  e.preventDefault();if(!client)return;setBusy(true);setMessage("");
  try{
   if(mode==="signup"){const {data,error}=await client.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:"https://itsrealusa-budget-planner.vercel.app"}});if(error)throw error;setMessage(data.session?"Account created. Welcome!":"Check your email to confirm your account, then sign in.");if(data.session)setSession(data.session);}
   else if(mode==="reset"){const {error}=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:"https://itsrealusa-budget-planner.vercel.app"});if(error)throw error;setMessage("If an account exists, a password reset link has been sent.");}
   else{const {data,error}=await client.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setSession(data.session);const {data:ent,error:ee}=await client.from("entitlements").select("status").eq("user_id",data.user.id).eq("status","active").maybeSingle();if(ee)throw ee;setActivated(Boolean(ent));if(!ent)setMessage("This account does not have an active purchase entitlement.");}
  }catch(err){setMessage(err instanceof Error?err.message:"Something went wrong.");}finally{setBusy(false);}
 }
 async function redeem(e:FormEvent){
  e.preventDefault();if(!client)return;setBusy(true);setMessage("");
  try{const {error}=await client.rpc("redeem_activation_code",{p_code:code.trim()});if(error)throw error;setActivated(true);setMessage("Your planner is activated. Welcome!");}
  catch(err){setMessage(err instanceof Error?err.message:"Could not activate this code.");}finally{setBusy(false);}
 }
 if(loading||(checking&&!(session&&activated)))return <div className="auth-loading">Opening your planner…</div>;
 if(!supabaseConfigured||!client)return <div className="auth-screen"><section className="auth-card"><div className="brand-mark auth-mark">ir</div><p className="eyebrow">SETUP REQUIRED</p><h1>Connect your planner</h1><p>Supabase settings are missing from this deployment.</p></section></div>;
 if(session&&activated)return <><div className="signed-in-bar"><span>Signed in as {session.user.email}</span><button onClick={()=>void client.auth.signOut()}>Sign out</button></div><App/></>;
 if(session&&!activated)return <div className="auth-screen"><section className="auth-card"><div className="brand-mark auth-mark">ir</div><div className="eyebrow">ONE LAST STEP</div><h1>Unlock your planner.</h1><p>Enter the unique activation code included with your ITSREALUSA purchase. It can only be used once.</p><form onSubmit={redeem}><label>Activation code<input value={code} onChange={e=>setCode(e.target.value)} required autoComplete="off" placeholder="Enter your purchase code"/></label>{message&&<div className="auth-message" role="status">{message}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy?"Checking…":"Activate planner"}</button></form><div className="auth-links"><button onClick={()=>void client.auth.signOut()}>Sign out</button></div><small>Purchased but cannot find your code? Contact ITSREALUSA support with your order details.</small></section></div>;
 return <div className="auth-screen"><section className="auth-card"><div className="brand-mark auth-mark">ir</div><div className="eyebrow">ITSREALUSA · YOUR FINANCIAL SPACE</div><h1>{mode==="signup"?"Create your account.":mode==="reset"?"Reset your password.":"Welcome back."}</h1><p>{mode==="signup"?"Create an account, then enter your purchase code to unlock your planner.":mode==="reset"?"We'll email you a secure password reset link.":"Sign in to return to your personal budget."}</p><form onSubmit={submit}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>{mode!=="reset"&&<label>Password<div className="password-field"><input type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"} minLength={8} required placeholder="At least 8 characters"/><button className="password-toggle" type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2.2 12s3.5-6.2 9.8-6.2S21.8 12 21.8 12 18.3 18.2 12 18.2 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="2.8"/>{showPassword&&<path className="eye-slash" d="M4 4 20 20"/>}</svg></button></div></label>}{message&&<div className="auth-message" role="status">{message}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":mode==="reset"?"Send reset link":"Sign in"}</button></form><div className="auth-links">{mode==="login"?<><button onClick={()=>{setMode("signup");setMessage("");}}>Create an account</button><button onClick={()=>{setMode("reset");setMessage("");}}>Forgot password?</button></>:<button onClick={()=>{setMode("login");setMessage("");}}>Back to sign in</button>}</div><small>Your account is private. Your financial data is only accessible to you.</small></section></div>;
}
