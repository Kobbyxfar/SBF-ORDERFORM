-- Adds tracking for whether an order was placed for a brand-new (manually
-- entered) customer vs an existing one — powers the "Accounts Created" stat
-- on each rep's My Activity dashboard.
-- Run this once in the Supabase SQL Editor, after 0001_init.sql.

alter table public.orders
  add column if not exists is_new_customer boolean not null default false;
