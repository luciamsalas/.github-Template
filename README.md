# Someday 🏕️

Turn "someday we should go camping" plans among friends into real events with a confirmed date.

Private friend groups propose events with 2–5 candidate dates, everyone votes their availability, and when the group has voted (or the deadline passes) the backend confirms the winning date, notifies everyone, and puts it on the shared calendar — exportable to your personal calendar.

**Stack**: Expo (React Native) + TypeScript + Expo Router · Supabase (Postgres/RLS, Auth, Realtime, Edge Functions) · TanStack Query · Expo Notifications · Jest.

See [CLAUDE.md](./CLAUDE.md) for the full project guide: conventions, folder structure, how to run the app, tests, and current phase status.

## Quick start

```bash
npm install
cp .env.example .env      # fill with your Supabase values
npx supabase start        # local backend (Docker)
npx supabase db reset     # apply migrations
npm start                 # Expo dev server
```
