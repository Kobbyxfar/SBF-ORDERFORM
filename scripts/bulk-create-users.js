// One-off script to bulk-create StyleByFef team accounts in Supabase.
//
// Run this LOCALLY from your terminal — never in the browser, and never
// commit the service_role key anywhere.
//
//   SUPABASE_SERVICE_ROLE_KEY=eyJ...   node scripts/bulk-create-users.js
//
// Where to get the key: Supabase dashboard → Project Settings → API →
// "service_role" key (NOT the anon key you use in the app). This key
// bypasses every security rule in the project, so:
//   - Never paste it into the app, into .env.local, or into a chat.
//   - Only ever use it from your own machine, for one-off admin scripts.
//   - If you're ever unsure it's still private, rotate it from that same
//     API settings page.
//
// The trigger already set up in your database (0001_init.sql) reads
// `name` and `role` off each account's metadata and creates the matching
// `profiles` row automatically — so this script just needs to pass those
// in, nothing else to wire up.

import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

const SUPABASE_URL = "https://mprxavauwwqviiptcblr.supabase.co";
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY.\nRun it like:\n  SUPABASE_SERVICE_ROLE_KEY=eyJ... node scripts/bulk-create-users.js");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---------------------------------------------------------------------
// Edit this list — one row per teammate. `role` must be exactly one of:
// "Sales Rep", "UK Team", "Manager", "Admin". Leave `password` out and
// one will be randomly generated for you (printed at the end so you can
// send it to them — tell them to change it after their first login).
// ---------------------------------------------------------------------
const TEAM = [
  { email: "kobby@xfargroup.com", name: "Kobby", role: "Admin" },
  { email: "harriet@xfargroup.com", name: "Harriet", role: "Sales Rep" },
  { email: "richael@xfargroup.com", name: "Richael", role: "Sales Rep" },
  { email: "essuman@xfargroup.com", name: "Essuman", role: "Manager" },
  { email: "mark@xfargroup.com", name: "Mark", role: "Sales Rep" },
  { email: "esther@xfargroup.com", name: "Esther", role: "Sales Rep" },
  { email: "kwodzo@xfargroup.com", name: "Kwodzo", role: "Sales Rep" },
  { email: "rhoy@xfargroup.com", name: "Rhoy", role: "Sales Rep" },
  { email: "rex@xfargroup.com", name: "Rex", role: "UK Team" },
  { email: "fakor@xfargroup.com", name: "Fakor", role: "UK Team" },
];
// ---------------------------------------------------------------------

const randomPassword = () => crypto.randomBytes(9).toString("base64").replace(/[+/=]/g, "x");

const run = async () => {
  const results = [];
  for (const person of TEAM) {
    const password = person.password || randomPassword();
    const { error } = await supabase.auth.admin.createUser({
      email: person.email,
      password,
      email_confirm: true, // they can sign in immediately, no confirmation email needed
      user_metadata: { name: person.name, role: person.role },
    });
    results.push({ email: person.email, role: person.role, password, ok: !error, error: error?.message });
  }

  console.log("\n--- Results ---");
  for (const r of results) {
    console.log(r.ok ? `✓ ${r.email}  (${r.role})  password: ${r.password}` : `✗ ${r.email}  — ${r.error}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} created.`);
};

run();
