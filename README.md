# Shola Pizza — Karachi

Pizza ordering website with customer panel (`/customer`) and admin panel (`/admin`).
Admin is reached only by changing the word in the URL — no admin link on the customer side.

**Publish karna hai? `PUBLISH-GUIDE.md` parho (Roman Urdu, step by step).**

## Stack
- React + TypeScript + Vite, React Router (real `/customer` and `/admin` routes)
- Vercel hosting (`vercel.json` rewrites included)
- Supabase database + auth (`supabase/schema.sql`, Row Level Security on every table)
- Without Supabase env vars, the customer panel still loads with the sample menu and
  `/admin` shows an honest setup notice instead of crashing

## Local run
```bash
npm install
cp .env.example .env   # apni Supabase values dalo
npm run dev
```

## Security
- No default/shared admin password. First Owner is created in Supabase Auth and
  inserted into `team_members` (see end of `supabase/schema.sql`)
- Mandatory TOTP two-step verification before admin pages open
- RLS: public can read menu and place orders; only active team members can
  read/update orders and menu; only Owner manages team and settings
