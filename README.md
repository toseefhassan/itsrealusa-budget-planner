# ITSREALUSA Budget Planner

ADHD-friendly personal budget planner built with React, TypeScript, Vite and Supabase.

## Local setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and **publishable key** in `.env.local`.
4. Run `npm run dev`.

Never put a Supabase secret/service-role key in a browser environment variable.

## Supabase

The production database has profile, entitlement, budget, transaction, envelope, recurring event, savings, goals and debt tables. Row Level Security is enabled on every public table. Customer sign-in uses Supabase email/password authentication.

Set these Vercel environment variables for Production, Preview and Development:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (use the Supabase publishable key)

Then redeploy. Configure the Supabase Auth Site URL and allowed redirect URLs to include your deployed app domain.

## Current implementation status

- Email/password sign-up and sign-in UI
- Password reset email request
- Supabase session persistence
- Initial database schema with RLS

The planner dashboard still contains demo data. Transaction persistence, purchase-code redemption, customer entitlement enforcement, offline IndexedDB mode, backup/restore, and full feature pages are not complete. Do not sell this build as a finished connected budgeting product until those are implemented and tested.
