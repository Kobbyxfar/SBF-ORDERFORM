import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient.js";

// Session/profile state for the signed-in rep. Returns:
//   loading  — true until we know whether anyone is signed in
//   session  — Supabase auth session, or null if signed out
//   profile  — { id, name, role, email } row from `profiles`, or null
//   signIn(email, password) / signOut()
export function useAuth() {
  const [session, setSession] = useState(undefined); // undefined = not checked yet
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) { setProfile(null); return; }
    let cancelled = false;
    setProfileLoading(true);
    supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.error("Failed to load profile:", error.message);
        setProfile(data || null);
        setProfileLoading(false);
      });
    return () => { cancelled = true; };
  }, [session]);

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signOut = () => supabase.auth.signOut();

  return {
    loading: session === undefined || (!!session && profileLoading && !profile),
    session,
    profile,
    signIn,
    signOut,
  };
}
