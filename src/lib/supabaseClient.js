import { createClient } from "@supabase/supabase-js";

// Fill these in a .env.local file (see .env.example) once you create your
// Supabase project:
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
//
// Until those are set, `supabase` is null and the app falls back to the
// local in-memory data in src/lib/db.js — nothing breaks.

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;

export const isSupabaseConfigured = () => Boolean(supabase);
