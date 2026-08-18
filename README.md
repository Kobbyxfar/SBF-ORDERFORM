# StyleByFef — Operations ERP

A React + Vite prototype of the StyleByFef operations dashboard: multi-item
orders, a drag-and-drop kanban workflow, month/consignment filtering, role
gating (UK team vs. reps vs. managers), and an embedded customer directory
(1,908 records from `customer-database.js`).

## Requirements

- Node.js 18+ and npm

## Getting started

```bash
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

## Building for production

```bash
npm run build
```

Output goes to `dist/`. This is a static site — no server-side code — so it
deploys anywhere that can serve static files.

## Deploying to Hostinger

1. Run `npm run build`.
2. In hPanel, go to **File Manager** (or connect via FTP) and open your
   domain's `public_html` folder (or a subfolder if you want it at a path).
3. Upload the **contents** of the `dist/` folder (not the folder itself) —
   `index.html`, `assets/`, etc.
4. Visit your domain. That's it — no build step runs on the server.

If you'd rather deploy from git, Hostinger's Git feature can pull the repo
and you'd run `npm install && npm run build` there, then point the domain
at `dist/`.

## Project structure

```
src/
  components/     Sidebar, TopBar, OrderCard, shared bits
  pages/          Dashboard, NewOrder, Orders (+ detail panel), Customers,
                  UKPortal, Login
  data/           customers.json (seed data), seedOrders.js (local demo
                  orders, used only when Supabase isn't configured)
  lib/
    constants.js  Stages, roles, permissions, nav config
    helpers.js    Money/date formatting, totals
    db.js         Data layer — every read/write goes through here
    auth.js       Session + profile (name, role) hook
    supabaseClient.js   Supabase client (no-ops until configured)
supabase/
  migrations/0001_init.sql   Schema, RLS policies, workflow triggers
```

## Roles

Roles are stored per-rep in the database (`profiles.role`), set via
Supabase Auth + the `profiles` table — see "Connecting Supabase" below.
Until you connect Supabase, the app runs in local demo mode with a
client-side role switcher (top-right avatar menu) instead.

- **Sales Rep** — default view, no financial totals, can edit item details
  on orders still "Awaiting UK", can move orders from "In Transit" onward.
- **UK Team** / **Admin** — can additionally move orders out of
  "Awaiting UK" and "In UK".
- **Manager** — sees financial totals (Sales, Service Charges) like Admin,
  same move permissions as a rep.

## Connecting Supabase (multi-user sync + individual logins)

Without Supabase configured, the app runs standalone with local, in-memory
demo data — nothing syncs between browsers/devices. With it configured,
every rep signs in with their own account and the whole team's board,
finances, and activity stay in sync live.

1. **Create a Supabase project** (free tier is fine) at supabase.com.
2. **Run the schema.** Open your project → SQL Editor → New query, paste
   the contents of `supabase/migrations/0001_init.sql`, and run it. This
   creates the `profiles`, `customers`, `orders`, and `order_items` tables,
   turns on Row Level Security, and adds triggers that enforce the
   workflow rules server-side (UK-only stages, the two/three-rep sign-off
   gates) — so a direct API call can't skip them either, not just the UI.
3. **Set your env vars.** Copy `.env.example` to `.env.local` and fill in:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   Both are in Project Settings → API. The anon key is safe to ship in the
   built front-end — never use the `service_role` key here.
4. **Invite your reps.** In the Supabase dashboard, go to Authentication →
   Users → Add user → Invite. Each invite auto-creates a matching row in
   `profiles` (via a database trigger) with the default role `Sales Rep`.
5. **Set each rep's role.** Table Editor → `profiles` → edit the `role`
   column for each person to one of `Sales Rep`, `UK Team`, `Manager`,
   `Admin`. (This has to be done from the dashboard/Table Editor on
   purpose — the app blocks reps from changing their own role.)
6. **Import your customer list (optional).** Table Editor → `customers` →
   Insert → Import data from CSV, using the fields already in
   `src/data/customers.json` as a guide (`ucin`, `customer_name`, `phone`,
   `location`, `email`).
7. `npm run build` and redeploy. Once `VITE_SUPABASE_URL` /
   `VITE_SUPABASE_ANON_KEY` are set, the app requires sign-in and every
   order change (stage moves, rep sign-offs, payments, notes) writes to
   Supabase and pushes live to every other signed-in rep via Realtime —
   no page refresh needed.

**What's real vs. what's still simplified:**
- Auth, roles, and the 2-rep/3-rep sign-off gates are enforced **both**
  client-side (for good UX) and server-side (via the trigger in the
  migration) — so they hold even against a direct API call.
- `updateOrderItems` replaces an order's items wholesale on every edit
  (delete + re-insert) rather than diffing — simple and safe at this data
  scale, but not something to build heavier logic on top of without
  revisiting.
- Item images are still UI-only — no file upload/storage wired up yet.
  Supabase Storage is the natural place for that next.
- There's no password-reset/self-service flow — reps are invited by an
  admin from the Supabase dashboard.

## Known gaps (not built out yet)

Customers page is read-only browsing; Payments, Reports, Ghana Portal,
Users, Teams, and Settings are placeholders.
