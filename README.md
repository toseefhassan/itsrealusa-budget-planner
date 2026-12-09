# ITSREALUSA Budget Planner

An ADHD-friendly personal budgeting web app built with React, TypeScript, Vite and Supabase.

## Features currently implemented

- Email/password account registration, sign-in and password-reset requests
- Email confirmation flow and one-time purchase activation-code redemption
- Supabase-backed personal profiles and budget data protected by row-level security
- Home and Today dashboards with available-cash calculations
- Monthly budget categories and envelope targets
- Transaction entry, editing, refunds and searchable transaction history
- Calendar events and completion tracking
- Savings funds with contribution and withdrawal activity
- Goals with progress tracking
- Debt accounts, payment recording and avalanche/snowball payoff estimates
- Yearly financial review
- JSON backup export and restore
- Paginated history and backup reads

## Local development

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and **publishable key** in `.env.local`.
4. Run `npm run dev`.

Never put a Supabase secret/service-role key in a browser environment variable.

## Supabase configuration

Set these Vercel environment variables for Production, Preview and Development:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (use the Supabase publishable key)

Configure the Supabase Auth Site URL and allowed redirect URLs to include the production app domain. Configure a production custom SMTP provider before launch so confirmation and password-reset emails are reliably delivered.

The production database uses row-level security on exposed public tables. Financial operations that update a balance and create a ledger entry use database RPCs so those changes are atomic. Activation-code redemption is intentionally implemented as a privileged database function and must remain restricted to authenticated callers.

## Important release checks

The app is deployed, but deployment success is not the same as launch readiness. Before accepting customer payments:

- Run browser end-to-end tests for registration, email confirmation, activation, sign-in, every planner workflow, backup restore and account deletion.
- Test backup restoration against disposable test-account data and verify all supported tables.
- Review Supabase security and performance advisors; resolve remaining findings, including missing foreign-key indexes and the activation-code function review.
- Enable leaked-password protection in Supabase Auth.
- Configure and test custom SMTP.
- Use a Vercel plan that permits commercial use; the Hobby plan is not intended for commercial workloads.
- Publish accurate privacy, data-retention, refund, support and service-continuity terms.

## Scope and limitations

This is an online, Supabase-connected planner. The interface requires an internet connection to verify account access and use the planner. Debt payoff estimates are illustrative and may differ from lender schedules; they assume fixed APR/minimums and do not model fees or new borrowing. Yearly Review is based on recorded planner entries and is not a bank reconciliation or tax statement.

Do not describe the product as fully tested or commercially launch-ready until the release checks above have been completed.
